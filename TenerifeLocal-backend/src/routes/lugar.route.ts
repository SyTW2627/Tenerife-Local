import { Router } from "express";
import mongoose from "mongoose";
import { Lugar } from "../models/lugar.model";
import { verificarToken, soloAdmin, type AuthRequest } from "../middlewares/auth.middleware";

export const lugarRouter = Router();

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
        const { texto, gustos, orden } = req.query;

        // Usamos $and para combinar el filtro de estado con el $or de búsqueda por texto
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
                    { nombre: { $regex: patron, $options: 'i' } },
                    { descripcion: { $regex: patron, $options: 'i' } },
                    { categorias: { $regex: patron, $options: 'i' } }
                ]
            });
        }

        // 2. Filtro de gustos
        if (gustos && typeof gustos === 'string') {
            const gustosArray = gustos.split(',');
            condiciones.push({ categorias: { $in: gustosArray } });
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

// POST / - Protegido: Solo usuarios autenticados con token JWT pueden crear un lugar nuevo
lugarRouter.post("/", verificarToken, async (req: AuthRequest, res) => {
    try {
        const estadoInicial = req.usuario?.rol === 'admin' ? 'aprobado' : 'pendiente';

        const nuevoLugar = new Lugar({
            ...req.body,
            estado: estadoInicial, // Forzado en servidor por seguridad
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

        res.status(200).json({
            message: `Lugar ${estado} correctamente.`,
            lugar: lugarActualizado
        });
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error al actualizar el estado" });
    }
});