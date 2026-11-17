import { Router } from 'express';
import { Evento } from '../models/evento.model'; 
import { verificarToken, type AuthRequest } from '../middlewares/auth.middleware'; 

export const eventoRouter = Router();

// GET /api/eventos - Público: Juan usará esto para pintar los eventos en el frontend
eventoRouter.get('/', async (req, res) => {
    try {
        const eventos = await Evento.find().sort({ fechaInicio: 1 });
        res.status(200).json(eventos);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});

// POST /api/eventos - Protegido: Solo usuarios logueados pueden añadir eventos
eventoRouter.post('/', verificarToken, async (req: AuthRequest, res) => {
    try {
        const nuevoEvento = new Evento(req.body);
        const savedEvento = await nuevoEvento.save();
        res.status(201).json(savedEvento);
    } catch (error) {
        res.status(400).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});
