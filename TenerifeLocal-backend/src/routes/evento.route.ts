import { Router } from 'express';
import mongoose from 'mongoose';
import { Evento } from '../models/evento.model';
import { Usuario } from '../models/usuario.model';
import { verificarToken, soloAdmin, type AuthRequest } from '../middlewares/auth.middleware';
import { eliminarImagenesSubidas } from './upload.route';
import {
    normalizarPerfilLectura,
    exprFactorPresupuesto,
    exprFactorAccesibilidad
} from '../constants/taxonomia';

export const eventoRouter = Router();

// GET /api/eventos - Público: Lista eventos aprobados con búsqueda, filtros y ordenación
eventoRouter.get('/', async (req, res) => {
    try {
        const { texto, tipo, periodo, orden } = req.query;
        const ahora = new Date();

        const matchInicial: Record<string, unknown> = {
            $or: [
                { estado: 'aprobado' },
                { estado: { $exists: false } }
            ]
        };

        if (typeof tipo === 'string' && tipo.trim() !== '') {
            matchInicial.tipo = tipo.trim();
        }

        if (periodo === 'proximos') {
            matchInicial.fechaFin = { $gte: ahora };
        } else if (periodo === 'pasados') {
            matchInicial.fechaFin = { $lt: ahora };
        }

        const pipeline: any[] = [
            { $match: matchInicial },
            {
                $lookup: {
                    from: 'lugares',
                    localField: 'lugarReferencia',
                    foreignField: '_id',
                    as: 'lugar_data'
                }
            },
            {
                $lookup: {
                    from: 'resenas',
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
            }
        ];

        if (typeof texto === 'string' && texto.trim() !== '') {
            const textoEscapado = texto.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(textoEscapado, 'i');
            pipeline.push({
                $match: {
                    $or: [
                        { titulo: regex },
                        { 'lugarInfo.nombre': regex }
                    ]
                }
            });
        }

        pipeline.push(
            {
                $addFields: {
                    lugarReferencia: {
                        $cond: [
                            { $ifNull: ['$lugarInfo', false] },
                            { _id: '$lugarInfo._id', nombre: '$lugarInfo.nombre' },
                            null
                        ]
                    }
                }
            },
            { $project: { lugar_data: 0, lugarInfo: 0, resenas_data: 0 } }
        );

        let sortStage: Record<string, 1 | -1> = periodo === 'pasados'
            ? { fechaFin: -1 }
            : { fechaInicio: 1 };

        if (orden === 'valoracion') {
            sortStage = { promedioValoracion: -1, fechaInicio: 1 };
        } else if (orden === 'resenas') {
            sortStage = { cantidadResenas: -1, fechaInicio: 1 };
        }

        pipeline.push({ $sort: sortStage });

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

// GET /api/eventos/recomendados - Protegido: Top 4 próximos eventos según gustos, presupuesto, movilidad y valoración
eventoRouter.get('/recomendados', verificarToken, async (req: AuthRequest, res) => {
    try {
        const usuario = await Usuario.findById(req.usuario?.id);
        const perfil = normalizarPerfilLectura(usuario?.perfilViajero);
        const gustosUsuario = perfil.gustos;

        const pipeline: any[] = [
            {
                $match: {
                    fechaFin: { $gte: new Date() },
                    $or: [
                        { estado: 'aprobado' },
                        { estado: { $exists: false } }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'lugares',
                    localField: 'lugarReferencia',
                    foreignField: '_id',
                    as: 'lugar_data'
                }
            },
            {
                $lookup: {
                    from: 'resenas',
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
            {
                $addFields: {
                    coincidencias: {
                        $size: {
                            $setIntersection: [
                                { $ifNull: ['$lugarInfo.categorias', []] },
                                gustosUsuario
                            ]
                        }
                    }
                }
            },
            {
                $addFields: {
                    // 70% afinidad por categorías del lugar asociado + 30% valoración media
                    scoreBase: gustosUsuario.length > 0
                        ? {
                            $add: [
                                { $multiply: [{ $divide: ['$coincidencias', gustosUsuario.length] }, 0.7] },
                                { $multiply: [{ $divide: ['$promedioValoracion', 5] }, 0.3] }
                            ]
                        }
                        : { $divide: ['$promedioValoracion', 5] },
                    factorPresupuesto: exprFactorPresupuesto('$lugarInfo.presupuesto', perfil.presupuesto),
                    factorAccesibilidad: exprFactorAccesibilidad('$lugarInfo.accesibilidad', perfil.nivelMovilidad)
                }
            },
            {
                $addFields: {
                    score: { $multiply: ['$scoreBase', '$factorPresupuesto', '$factorAccesibilidad'] }
                }
            },
            {
                $addFields: {
                    afinidad: { $round: [{ $multiply: ['$score', 100] }, 0] },
                    lugarReferencia: {
                        $cond: [
                            { $ifNull: ['$lugarInfo', false] },
                            { _id: '$lugarInfo._id', nombre: '$lugarInfo.nombre' },
                            null
                        ]
                    }
                }
            },
            {
                $project: {
                    lugar_data: 0,
                    lugarInfo: 0,
                    resenas_data: 0,
                    scoreBase: 0,
                    factorPresupuesto: 0,
                    factorAccesibilidad: 0,
                    score: 0
                }
            },
            { $sort: { afinidad: -1, promedioValoracion: -1, fechaInicio: 1 } },
            { $limit: 4 }
        ];

        const recomendados = await Evento.aggregate(pipeline);
        res.status(200).json(recomendados);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : 'Error al obtener eventos recomendados' });
    }
});

// GET /api/eventos/:id/similares - Público: 3 próximos eventos similares por tipo y lugar
eventoRouter.get('/:id/similares', async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'El identificador del evento no es válido' });
        }

        const eventoActual = await Evento.findById(id);
        if (!eventoActual) {
            return res.status(404).json({ message: 'No se encontró el evento solicitado' });
        }

        const similares = await Evento.aggregate([
            {
                $match: {
                    _id: { $ne: eventoActual._id },
                    fechaFin: { $gte: new Date() },
                    $or: [
                        { estado: 'aprobado' },
                        { estado: { $exists: false } }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'lugares',
                    localField: 'lugarReferencia',
                    foreignField: '_id',
                    as: 'lugar_data'
                }
            },
            {
                $lookup: {
                    from: 'resenas',
                    localField: '_id',
                    foreignField: 'referenciaId',
                    as: 'resenas_data'
                }
            },
            {
                $addFields: {
                    lugarInfo: { $arrayElemAt: ['$lugar_data', 0] },
                    promedioValoracion: { $ifNull: [{ $avg: '$resenas_data.puntuacion' }, 0] },
                    mismoTipo: { $cond: [{ $eq: ['$tipo', eventoActual.tipo] }, 2, 0] },
                    mismoLugar: {
                        $cond: [
                            {
                                $and: [
                                    { $ne: [eventoActual.lugarReferencia ?? null, null] },
                                    { $eq: ['$lugarReferencia', eventoActual.lugarReferencia] }
                                ]
                            },
                            1,
                            0
                        ]
                    }
                }
            },
            {
                $addFields: {
                    relevancia: { $add: ['$mismoTipo', '$mismoLugar'] },
                    lugarReferencia: {
                        $cond: [
                            { $ifNull: ['$lugarInfo', false] },
                            { _id: '$lugarInfo._id', nombre: '$lugarInfo.nombre' },
                            null
                        ]
                    }
                }
            },
            { $project: { lugar_data: 0, lugarInfo: 0, resenas_data: 0 } },
            { $sort: { relevancia: -1, promedioValoracion: -1, fechaInicio: 1 } },
            { $limit: 3 }
        ]);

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