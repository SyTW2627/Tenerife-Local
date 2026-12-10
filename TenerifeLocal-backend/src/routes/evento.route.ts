import { Router } from 'express';
import mongoose from 'mongoose';
import { Evento } from '../models/evento.model';
import { Lugar } from '../models/lugar.model';
import { Resena } from '../models/resena.model';
import { Usuario } from '../models/usuario.model';
import { verificarToken, soloAdmin, type AuthRequest } from '../middlewares/auth.middleware';
import { normalizarPerfilLectura } from '../constants/taxonomia';
import { eliminarImagenesSubidas } from './upload.route';
import {
    construirRegexBusqueda,
    contarCoincidencias,
    eventosSimilares,
    normalizarTipo,
    recomendarEventos,
    type EventoCandidato
} from '../services/evento.service';

export const eventoRouter = Router();

const FILTRO_PUBLICADO = {
    $or: [
        { estado: 'aprobado' },
        { estado: { $exists: false } }
    ]
};

/** Eventos que no han terminado (si falta fechaFin, se usa fechaInicio). */
function filtroVigentes(ahora: Date) {
    return {
        $or: [
            { fechaFin: { $gte: ahora } },
            { fechaFin: { $in: [null] }, fechaInicio: { $gte: ahora } }
        ]
    };
}

function filtroPasados(ahora: Date) {
    return {
        $or: [
            { fechaFin: { $lt: ahora } },
            { fechaFin: { $in: [null] }, fechaInicio: { $lt: ahora } }
        ]
    };
}

/**
 * Une cada evento con su lugar y el resumen de sus reseñas. lugarReferencia se
 * convierte a ObjectId antes del $lookup para que los datos guardados como
 * string (strict: false / importaciones manuales) también se resuelvan.
 */
function etapasEnriquecimiento(): any[] {
    return [
        {
            $addFields: {
                _lugarRefId: {
                    $convert: { input: '$lugarReferencia', to: 'objectId', onError: null, onNull: null }
                }
            }
        },
        {
            $lookup: {
                from: Lugar.collection.name,
                localField: '_lugarRefId',
                foreignField: '_id',
                as: 'lugar_data'
            }
        },
        {
            $lookup: {
                from: Resena.collection.name,
                localField: '_id',
                foreignField: 'referenciaId',
                as: 'resenas_data'
            }
        },
        {
            $addFields: {
                lugarInfo: { $arrayElemAt: ['$lugar_data', 0] },
                cantidadResenas: { $size: '$resenas_data' },
                promedioValoracion: { $ifNull: [{ $avg: '$resenas_data.puntuacion' }, 0] }
            }
        },
        { $project: { lugar_data: 0, resenas_data: 0, _lugarRefId: 0 } }
    ];
}

/** Proyección pública del lugar: { _id, nombre } o null (contrato con el frontend). */
function lugarPublico(lugarInfo: EventoCandidato['lugarInfo']) {
    return lugarInfo && lugarInfo._id ? { _id: lugarInfo._id, nombre: lugarInfo.nombre } : null;
}

function aRespuesta<T extends EventoCandidato>(evento: T) {
    const { lugarInfo, ...resto } = evento;
    return { ...resto, lugarReferencia: lugarPublico(lugarInfo) };
}

// GET /api/eventos - Público: Lista eventos aprobados con búsqueda, filtros y ordenación
eventoRouter.get('/', async (req, res) => {
    try {
        const { texto, tipo, periodo, orden } = req.query;
        const ahora = new Date();

        const condiciones: Record<string, unknown>[] = [FILTRO_PUBLICADO];

        const tipoNormalizado = normalizarTipo(tipo);
        if (tipoNormalizado) condiciones.push({ tipo: tipoNormalizado });

        if (periodo === 'proximos') condiciones.push(filtroVigentes(ahora));
        else if (periodo === 'pasados') condiciones.push(filtroPasados(ahora));

        const pipeline: any[] = [
            { $match: { $and: condiciones } },
            ...etapasEnriquecimiento()
        ];

        // Búsqueda literal, sin distinguir mayúsculas ni tildes, en título, descripción, tipo y lugar
        const regex = construirRegexBusqueda(texto);
        if (regex) {
            pipeline.push({
                $match: {
                    $or: [
                        { titulo: regex },
                        { descripcion: regex },
                        { tipo: regex },
                        { 'lugarInfo.nombre': regex }
                    ]
                }
            });
        }

        // Claves de orden: primero los vigentes (en curso y próximos, del más cercano
        // al más lejano) y después los pasados (del más reciente al más antiguo).
        pipeline.push(
            {
                $addFields: {
                    _finEfectivo: { $ifNull: ['$fechaFin', '$fechaInicio'] }
                }
            },
            {
                $addFields: {
                    _pasado: { $cond: [{ $lt: ['$_finEfectivo', ahora] }, 1, 0] },
                    _ordenFecha: {
                        $ifNull: [
                            {
                                $cond: [
                                    { $lt: ['$_finEfectivo', ahora] },
                                    { $multiply: [-1, { $convert: { input: '$_finEfectivo', to: 'long', onError: null, onNull: null } }] },
                                    { $convert: { input: '$fechaInicio', to: 'long', onError: null, onNull: null } }
                                ]
                            },
                            Number.MAX_SAFE_INTEGER
                        ]
                    },
                    lugarReferencia: {
                        $cond: [
                            { $ifNull: ['$lugarInfo._id', false] },
                            { _id: '$lugarInfo._id', nombre: '$lugarInfo.nombre' },
                            null
                        ]
                    }
                }
            }
        );

        let sortStage: Record<string, 1 | -1>;
        if (orden === 'valoracion') {
            sortStage = { promedioValoracion: -1, cantidadResenas: -1, _pasado: 1, _ordenFecha: 1, _id: 1 };
        } else if (orden === 'resenas') {
            sortStage = { cantidadResenas: -1, promedioValoracion: -1, _pasado: 1, _ordenFecha: 1, _id: 1 };
        } else if (periodo === 'pasados') {
            sortStage = { _finEfectivo: -1, _id: 1 };
        } else {
            sortStage = { _pasado: 1, _ordenFecha: 1, _id: 1 };
        }

        pipeline.push(
            { $sort: sortStage },
            { $project: { lugarInfo: 0, _finEfectivo: 0, _pasado: 0, _ordenFecha: 0 } }
        );

        const eventos = await Evento.aggregate(pipeline);
        res.status(200).json(eventos);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : 'Error desconocido' });
    }
});

// GET /api/eventos/pendientes - Solo Admin: Lista los eventos pendientes de moderación
eventoRouter.get('/pendientes', verificarToken, soloAdmin, async (_req: AuthRequest, res) => {
    try {
        const pendientes = await Evento.find({ estado: 'pendiente' })
            .populate('creadoPor', 'nombre email')
            .populate('lugarReferencia', 'nombre')
            .sort({ createdAt: -1 });

        res.status(200).json(pendientes);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : 'Error al obtener eventos pendientes' });
    }
});


// GET /api/eventos/recomendados - Protegido: Top 4 eventos vigentes según gustos, presupuesto, movilidad, valoración y proximidad
eventoRouter.get('/recomendados', verificarToken, async (req: AuthRequest, res) => {
    try {
        const usuario = await Usuario.findById(req.usuario?.id);
        const perfil = normalizarPerfilLectura(usuario?.perfilViajero);
        const ahora = new Date();

        const candidatos = await Evento.aggregate<EventoCandidato>([
            { $match: { $and: [FILTRO_PUBLICADO, filtroVigentes(ahora)] } },
            ...etapasEnriquecimiento()
        ]);

        // `coincidencias` se mantiene por compatibilidad con la respuesta anterior
        const recomendados = recomendarEventos(candidatos, perfil, ahora, 4).map((evento) => ({
            ...aRespuesta(evento),
            coincidencias: contarCoincidencias(evento, perfil.gustos)
        }));

        res.status(200).json(recomendados);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : 'Error al obtener eventos recomendados' });
    }
});

// GET /api/eventos/:id/similares - Público: 3 eventos vigentes similares por tipo, lugar, zona, categorías y fechas
eventoRouter.get('/:id/similares', async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'El identificador del evento no es válido' });
        }

        const eventoId = new mongoose.Types.ObjectId(id);
        const [actual] = await Evento.aggregate<EventoCandidato>([
            { $match: { _id: eventoId } },
            ...etapasEnriquecimiento()
        ]);
        if (!actual) {
            return res.status(404).json({ message: 'No se encontró el evento solicitado' });
        }

        const ahora = new Date();
        const candidatos = await Evento.aggregate<EventoCandidato>([
            { $match: { $and: [{ _id: { $ne: eventoId } }, FILTRO_PUBLICADO, filtroVigentes(ahora)] } },
            ...etapasEnriquecimiento()
        ]);

        const similares = eventosSimilares(actual, candidatos, ahora, 3).map(aRespuesta);
        res.status(200).json(similares);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : 'Error al obtener eventos similares' });
    }
});

// GET /api/eventos/:id - Público: Detalle de un evento aprobado con info del lugar
eventoRouter.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'El identificador del evento no es válido' });
        }

        const evento = await Evento.findOne({
            _id: id,
            $or: [
                { estado: 'aprobado' },
                { estado: { $exists: false } }
            ]
        }).populate('lugarReferencia', 'nombre direccion categorias etiquetaVisual');

        if (!evento) {
            return res.status(404).json({ message: 'No se encontró el evento solicitado' });
        }

        res.status(200).json(evento);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : 'Error al obtener el evento' });
    }
});

// POST /api/eventos - Protegido: Usuarios logueados proponen un evento
eventoRouter.post('/', verificarToken, async (req: AuthRequest, res) => {
    try {
        const estadoInicial = req.usuario?.rol === 'admin' ? 'aprobado' : 'pendiente';

        const nuevoEvento = new Evento({
            ...req.body,
            estado: estadoInicial,
            creadoPor: req.usuario?.id
        });

        const savedEvento = await nuevoEvento.save();
        res.status(201).json({
            message: estadoInicial === 'aprobado'
                ? 'Evento publicado con éxito.'
                : 'Evento enviado. Quedará visible en cuanto un administrador lo verifique.',
            evento: savedEvento
        });
    } catch (error) {
        res.status(400).json({ message: error instanceof Error ? error.message : 'Error desconocido' });
    }
});

// PATCH /api/eventos/:id/estado - Solo Admin: Aprobar o rechazar un evento
eventoRouter.patch('/:id/estado', verificarToken, soloAdmin, async (req: AuthRequest, res) => {
    try {
        const { estado } = req.body;

        if (estado !== 'aprobado' && estado !== 'rechazado') {
            return res.status(400).json({ message: "Estado no válido. Debe ser 'aprobado' o 'rechazado'." });
        }

        const eventoActualizado = await Evento.findByIdAndUpdate(
            req.params.id,
            { $set: { estado } },
            { new: true }
        );

        if (!eventoActualizado) {
            return res.status(404).json({ message: 'Evento no encontrado' });
        }

        if (estado === 'rechazado') {
            await eliminarImagenesSubidas(eventoActualizado.imagenes);
        }

        res.status(200).json({
            message: `Evento ${estado} correctamente.`,
            evento: eventoActualizado
        });
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : 'Error al actualizar el estado' });
    }
});