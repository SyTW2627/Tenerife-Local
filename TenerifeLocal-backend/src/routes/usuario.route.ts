import { Router } from 'express';
import mongoose from 'mongoose';
import { Resena } from '../models/resena.model';
import { Lugar } from '../models/lugar.model';
import { Evento } from '../models/evento.model';
import { verificarToken, type AuthRequest } from '../middlewares/auth.middleware';

export const usuarioRouter = Router();

interface ResenaLean {
  _id: mongoose.Types.ObjectId;
  tipoReferencia: 'Lugar' | 'Evento';
  referenciaId: mongoose.Types.ObjectId;
  puntuacion: number;
  comentario: string;
  createdAt?: Date;
}

interface LugarRefLean {
  _id: mongoose.Types.ObjectId;
  nombre: string;
}

interface EventoRefLean {
  _id: mongoose.Types.ObjectId;
  titulo: string;
}

// GET /api/usuarios/me/resenas - Reseñas escritas por el usuario autenticado con el nombre del lugar/evento
usuarioRouter.get('/me/resenas', verificarToken, async (req: AuthRequest, res) => {
  try {
    const usuarioId = req.usuario?.id;
    if (!usuarioId || !mongoose.Types.ObjectId.isValid(usuarioId)) {
      return res.status(401).json({ message: 'Sesión no válida.' });
    }

    const resenas = (await Resena.find({ usuario: usuarioId })
      .sort({ createdAt: -1 })
      .lean()
      .exec()) as unknown as ResenaLean[];

    if (resenas.length === 0) {
      return res.status(200).json([]);
    }

    // Recopilamos los IDs únicos de lugares y eventos para resolverlos en solo 2 consultas en paralelo
    const lugarIds = Array.from(
      new Set(
        resenas
          .filter((r) => r.tipoReferencia === 'Lugar')
          .map((r) => String(r.referenciaId)),
      ),
    );
    const eventoIds = Array.from(
      new Set(
        resenas
          .filter((r) => r.tipoReferencia === 'Evento')
          .map((r) => String(r.referenciaId)),
      ),
    );

    const [lugaresRaw, eventosRaw] = await Promise.all([
      lugarIds.length > 0
        ? Lugar.find({ _id: { $in: lugarIds } }).select('_id nombre').lean().exec()
        : Promise.resolve([]),
      eventoIds.length > 0
        ? Evento.find({ _id: { $in: eventoIds } }).select('_id titulo').lean().exec()
        : Promise.resolve([]),
    ]);

    const lugares = lugaresRaw as unknown as LugarRefLean[];
    const eventos = eventosRaw as unknown as EventoRefLean[];

    const mapaLugares = new Map<string, LugarRefLean>(
      lugares.map((l): [string, LugarRefLean] => [String(l._id), l]),
    );
    const mapaEventos = new Map<string, EventoRefLean>(
      eventos.map((e): [string, EventoRefLean] => [String(e._id), e]),
    );

    const respuesta = resenas.map((r) => {
      const refId = String(r.referenciaId);
      const referencia =
        r.tipoReferencia === 'Lugar'
          ? mapaLugares.get(refId)
          : mapaEventos.get(refId);

      return {
        _id: r._id,
        tipoReferencia: r.tipoReferencia,
        referenciaId: r.referenciaId,
        referencia: referencia ?? undefined,
        puntuacion: r.puntuacion,
        comentario: r.comentario,
        createdAt: r.createdAt,
      };
    });

    res.status(200).json(respuesta);
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : 'Error al obtener tus reseñas',
    });
  }
});

// GET /api/usuarios/me/propuestas - Lugares y eventos propuestos por el usuario (todos los estados)
usuarioRouter.get('/me/propuestas', verificarToken, async (req: AuthRequest, res) => {
  try {
    const usuarioId = req.usuario?.id;
    if (!usuarioId || !mongoose.Types.ObjectId.isValid(usuarioId)) {
      return res.status(401).json({ message: 'Sesión no válida.' });
    }

    const [lugares, eventos] = await Promise.all([
      Lugar.find({ creadoPor: usuarioId })
        .select('_id nombre estado createdAt zona categorias')
        .sort({ createdAt: -1 })
        .lean()
        .exec(),
      Evento.find({ creadoPor: usuarioId })
        .select('_id titulo estado createdAt fechaInicio tipo')
        .sort({ createdAt: -1 })
        .lean()
        .exec(),
    ]);

    res.status(200).json({ lugares, eventos });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : 'Error al obtener tus propuestas',
    });
  }
});