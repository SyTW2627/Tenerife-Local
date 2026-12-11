import mongoose from "mongoose";
import { Router } from "express";
import { Lugar } from "../models/lugar.model";
import { Usuario } from "../models/usuario.model";
import { Evento } from "../models/evento.model";
import { verificarToken, soloAdmin, type AuthRequest } from "../middlewares/auth.middleware";
import { eliminarImagenesSubidas } from './upload.route';
import {
  ZONAS_TENERIFE,
  OPCIONES_PRESUPUESTO,
  OPCIONES_ACCESIBILIDAD,
  filtrarCategoriasValidas,
  normalizarPerfilLectura,
  exprFactorPresupuesto,
  exprFactorAccesibilidad
} from "../constants/taxonomia";

export const lugarRouter = Router();

function sanitizarTexto(valor: unknown): unknown {
    if (typeof valor !== 'string') return valor;

    return valor
        .normalize('NFC')
        .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
        .trim();
}

// Convierte "montana" o "volcánico" en una expresión regular insensible a tildes y ñ
function crearRegexSinTildes(texto: string): string {
    const limpio = texto
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    return limpio
        .replace(/a/gi, "[aáàäâ]")
        .replace(/e/gi, "[eéèëê]")
        .replace(/i/gi, "[iíìïî]")
        .replace(/o/gi, "[oóòöô]")
        .replace(/u/gi, "[uúùüû]")
        .replace(/n/gi, "[nñ]");
}

// GET / - Público: Solo devuelve lugares aprobados (o antiguos sin campo estado)
lugarRouter.get("/", async (req, res) => {
    try {
        const { texto, gustos, orden, zona, presupuesto, accesibilidad } = req.query;

        // Usamos $and para combinar el filtro de estado con el$or de búsqueda por texto
        const condiciones: any[] = [
            {
                $or: [
                    { estado: "aprobado" },
                    { estado: { $exists: false } }
                ]
            }
        ];

        // 1. Filtro de texto insensible a tildes y mayúsculas
        if (texto && typeof texto === 'string' && texto.trim() !== '') {
            const patron = crearRegexSinTildes(texto);
            condiciones.push({
                $or: [
                    { nombre: { $regex: patron,$options: 'i' } },
                    { descripcion: { $regex: patron,$options: 'i' } },
                    { categorias: { $regex: patron,$options: 'i' } }
                ]
            });
        }

        // 2. Filtro de gustos
        if (gustos && typeof gustos === 'string') {
            const gustosArray = filtrarCategoriasValidas(
                gustos.split(',').map((g) => g.trim()),
            );
            if (gustosArray.length > 0) {
                condiciones.push({ categorias: { $in: gustosArray } });
            }
        }

        // 3. Filtros por zona, presupuesto y accesibilidad
        if (typeof zona === 'string' && (ZONAS_TENERIFE as readonly string[]).includes(zona.trim())) {
            condiciones.push({ zona: zona.trim() });
        }

        if (
            typeof presupuesto === 'string' &&
            (OPCIONES_PRESUPUESTO as readonly string[]).includes(presupuesto.trim())
        ) {
            condiciones.push({ presupuesto: presupuesto.trim() });
        }

        if (
            typeof accesibilidad === 'string' &&
            (OPCIONES_ACCESIBILIDAD as readonly string[]).includes(accesibilidad.trim())
        ) {
            condiciones.push({ accesibilidad: accesibilidad.trim() });
        }

        const filtro = { $and: condiciones };

        // 3. Pipeline de agregación (Unimos Lugares con sus Reseñas)
        const pipeline: any[] = [{ $match: filtro }];

        pipeline.push({
            $lookup: {
                from: "resenas",
                localField: "_id",
                foreignField: "referenciaId",
                as: "resenas_data"
            }
        });

        pipeline.push({
            $addFields: {
                cantidadResenas: { $size: "$resenas_data" },
                promedioValoracion: { $ifNull: [{ $avg: "$resenas_data.puntuacion" }, 0] }
            }
        });

        pipeline.push({
            $project: { resenas_data: 0 }
        });

        if (orden === 'valoracion') {
            pipeline.push({ $sort: { promedioValoracion: -1 } });
        } else if (orden === 'resenas') {
            pipeline.push({ $sort: { cantidadResenas: -1 } });
        }

        const lugares = await Lugar.aggregate(pipeline);
        res.status(200).json(lugares);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});

// GET /pendientes - Solo Admin: Lista los lugares pendientes de moderación (cambio)
lugarRouter.get("/pendientes", verificarToken, soloAdmin, async (_req: AuthRequest, res) => {
    try {
        const pendientes = await Lugar.find({ estado: "pendiente" })
            .populate("creadoPor", "nombre email")
            .sort({ createdAt: -1 });

        res.status(200).json(pendientes);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error al obtener lugares pendientes" });
    }
});

// GET /recomendados - Protegido: Top 4 lugares recomendados según gustos (70%) + valoración (30%)
lugarRouter.get("/recomendados", verificarToken, async (req: AuthRequest, res) => {
    try {
        const usuario = await Usuario.findById(req.usuario?.id);
        const perfil = normalizarPerfilLectura(usuario?.perfilViajero);
        const gustosUsuario = perfil.gustos;

        const pipeline: any[] = [
            {
                $match: {
                    $or: [
                        { estado: "aprobado" },
                        { estado: { $exists: false } }
                    ]
                }
            },
            {
                $lookup: {
                    from: "resenas",
                    localField: "_id",
                    foreignField: "referenciaId",
                    as: "resenas_data"
                }
            },
            {
                $addFields: {
                    cantidadResenas: { $size: "$resenas_data" },
                    promedioValoracion: { $ifNull: [{ $avg: "$resenas_data.puntuacion" }, 0] },
                    coincidencias: {
                        $size: {
                            $setIntersection: [{ $ifNull: ["$categorias", []] }, gustosUsuario]
                        }
                    }
                }
            },
            {
                $addFields: {
                    scoreBase: gustosUsuario.length > 0
                        ? {
                            $add: [
                                { $multiply: [{ $divide: ["$coincidencias", gustosUsuario.length] }, 0.7] },
                                { $multiply: [{ $divide: ["$promedioValoracion", 5] }, 0.3] }
                            ]
                        }
                        : { $divide: ["$promedioValoracion", 5] },
                    factorPresupuesto: exprFactorPresupuesto("$presupuesto", perfil.presupuesto),
                    factorAccesibilidad: exprFactorAccesibilidad("$accesibilidad", perfil.nivelMovilidad)
                }
            },
            {
                $addFields: {
                score: { $multiply: ["$scoreBase", "$factorPresupuesto", "$factorAccesibilidad"] }
                }
            },
            {
                $addFields: {
                    afinidad: { $round: [{ $multiply: ["$score", 100] }, 0] }
                }
            },
            { $project: { resenas_data: 0, scoreBase: 0, factorPresupuesto: 0, factorAccesibilidad: 0, score: 0 } },
            { $sort: { afinidad: -1, promedioValoracion: -1, cantidadResenas: -1 } },
            { $limit: 4 }
        ];

        const recomendados = await Lugar.aggregate(pipeline);
        res.status(200).json(recomendados);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error al obtener recomendaciones" });
    }
});

// GET /:id - Público: Devuelve el detalle de un lugar
lugarRouter.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "El identificador del lugar no es válido" });
        }

        const lugar = await Lugar.findById(id);
        if (!lugar) {
            return res.status(404).json({ message: "No se encontró el lugar solicitado" });
        }

        res.status(200).json(lugar);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});

// GET /:id/similares - Público: 3 lugares similares por categorías + próximos eventos en ese lugar
lugarRouter.get("/:id/similares", async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "El identificador del lugar no es válido" });
        }

        const lugarActual = await Lugar.findById(id);
        if (!lugarActual) {
            return res.status(404).json({ message: "No se encontró el lugar solicitado" });
        }

        const categoriasBase = lugarActual.categorias || [];

        const similares = await Lugar.aggregate([
            {
                $match: {
                    _id: { $ne: lugarActual._id },
                    $or: [
                        { estado: "aprobado" },
                        { estado: { $exists: false } }
                    ]
                }
            },
            {
                $lookup: {
                    from: "resenas",
                    localField: "_id",
                    foreignField: "referenciaId",
                    as: "resenas_data"
                }
            },
            {
                $addFields: {
                    cantidadResenas: { $size: "$resenas_data" },
                    promedioValoracion: { $ifNull: [{ $avg: "$resenas_data.puntuacion" }, 0] },
                    coincidencias: {
                        $size: {
                            $setIntersection: [{ $ifNull: ["$categorias", []] }, categoriasBase]
                        }
                    },
                    mismaEtiqueta: {
                        $cond: [{ $eq: ["$etiquetaVisual", lugarActual.etiquetaVisual] }, 1, 0]
                    }
                }
            },
            { $project: { resenas_data: 0 } },
            { $sort: { coincidencias: -1, mismaEtiqueta: -1, promedioValoracion: -1 } },
            { $limit: 3 }
        ]);

        // Próximos eventos aprobados asociados a este lugar
        const eventosRelacionados = await Evento.find({
            lugarReferencia: lugarActual._id,
            fechaFin: { $gte: new Date() },
            $or: [
                { estado: "aprobado" },
                { estado: { $exists: false } }
            ]
        })
            .sort({ fechaInicio: 1 })
            .limit(3);

        res.status(200).json({ similares, eventosRelacionados });
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error al obtener similares" });
    }
});

// POST / - Protegido: Usuarios logueados proponen un lugar (pendiente salvo si es admin)
lugarRouter.post("/", verificarToken, async (req: AuthRequest, res) => {
    try {
        const estadoInicial = req.usuario?.rol === 'admin' ? 'aprobado' : 'pendiente';

        const categorias = Array.isArray(req.body.categorias)
            ? Array.from(new Set(req.body.categorias))
            : [];
        const datosLogisticos = req.body.datosLogisticos;
        const datosLogisticosLimpios =
            datosLogisticos && typeof datosLogisticos === 'object' && !Array.isArray(datosLogisticos)
                ? {
                    horarioApertura: sanitizarTexto(datosLogisticos.horarioApertura),
                    horarioCierre: sanitizarTexto(datosLogisticos.horarioCierre),
                    tiempoEstimadoVisita: datosLogisticos.tiempoEstimadoVisita
                }
                : datosLogisticos;
        const imagenes = Array.isArray(req.body.imagenes)
            ? req.body.imagenes.map(sanitizarTexto)
            : req.body.imagenes;

        const nuevoLugar = new Lugar({
            nombre: sanitizarTexto(req.body.nombre),
            descripcion: sanitizarTexto(req.body.descripcion),
            etiquetaVisual: req.body.etiquetaVisual,
            categorias,
            direccion: sanitizarTexto(req.body.direccion),
            imagenes,
            sitioWeb: sanitizarTexto(req.body.sitioWeb),
            zona: req.body.zona,
            presupuesto: req.body.presupuesto,
            accesibilidad: req.body.accesibilidad,
            datosLogisticos: datosLogisticosLimpios,
            estado: estadoInicial,
            creadoPor: req.usuario?.id
        });

        const savedLugar = await nuevoLugar.save();
        res.status(201).json({
            message: estadoInicial === 'aprobado'
                ? 'Lugar publicado con éxito.'
                : 'Lugar enviado. Quedará visible en cuanto un administrador lo verifique.',
            lugar: savedLugar
        });
    } catch (error) {
        res.status(400).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});

// PATCH /:id/estado - Solo Admin: Aprobar o rechazar un lugar
lugarRouter.patch("/:id/estado", verificarToken, soloAdmin, async (req: AuthRequest, res) => {
    try {
        const { estado } = req.body;

        if (estado !== 'aprobado' && estado !== 'rechazado') {
            return res.status(400).json({ message: "Estado no válido. Debe ser 'aprobado' o 'rechazado'." });
        }

        const lugarActualizado = await Lugar.findByIdAndUpdate(
            req.params.id,
            { $set: { estado } },
            { new: true }
        );

        if (!lugarActualizado) {
            return res.status(404).json({ message: "Lugar no encontrado" });
        }

        if (estado === 'rechazado') {
            await eliminarImagenesSubidas(lugarActualizado.imagenes);
        }

        res.status(200).json({
            message: `Lugar ${estado} correctamente.`,
            lugar: lugarActualizado
        });
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error al actualizar el estado" });
    }
});