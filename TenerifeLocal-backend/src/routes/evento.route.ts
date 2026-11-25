import { Router } from 'express';
import { Evento } from '../models/evento.model';
import { verificarToken, soloAdmin, type AuthRequest } from '../middlewares/auth.middleware';

export const eventoRouter = Router();

// GET /api/eventos - Público: Solo devuelve eventos aprobados (o antiguos sin campo estado)
eventoRouter.get('/', async (_req, res) => {
    try {
        const eventos = await Evento.find({
            $or: [
                { estado: 'aprobado' },
                { estado: { $exists: false } }
            ]
        })
            .populate('lugarReferencia', 'nombre')
            .sort({ fechaInicio: 1 });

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

        res.status(200).json({
            message: `Evento ${estado} correctamente.`,
            evento: eventoActualizado
        });
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : 'Error al actualizar el estado' });
    }
});