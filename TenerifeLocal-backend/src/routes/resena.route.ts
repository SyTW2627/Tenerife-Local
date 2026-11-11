import express from 'express';
import { Resena } from '../models/resena.model';

const resenaRouter = express.Router();

resenaRouter.get('/resumen/lugares', async (_req, res) => {
  try {
    const resumenes = await Resena.aggregate([
      { $match: { tipoReferencia: 'Lugar' } },
      {
        $group: {
          _id: '$referenciaId',
          promedio: { $avg: '$puntuacion' },
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          referenciaId: { $toString: '$_id' },
          promedio: 1,
          total: 1,
        },
      },
      { $sort: { promedio: -1, total: -1 } },
    ]);

    res.json(resumenes);
  } catch (error) {
    res.status(500).json({
      message: 'Error al obtener el resumen de reseñas',
      error: error instanceof Error ? error.message : 'Error desconocido',
    });
  }
});

// 1. OBTENER reseñas de un lugar o evento concreto (Público)
resenaRouter.get('/:tipo/:id', async (req, res) => {
  try {
    const { tipo, id } = req.params;
    // Buscamos las reseñas y "poblamos" los datos del usuario para mostrar su nombre
    const resenas = await Resena.find({ tipoReferencia: tipo, referenciaId: id })
                                .populate('usuario', 'nombre'); 
    res.json(resenas);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener las reseñas', error });
  }
});

// 2. CREAR una nueva reseña (Protegido por Autenticación)
// Aquí debes inyectar el middleware (ej. verifyToken)
resenaRouter.post('/', async (req, res) => {
  try {
    const { usuario, referenciaId, tipoReferencia, puntuacion, comentario } = req.body;

    // Validación básica
    if (!usuario || !referenciaId || !puntuacion || !comentario) {
      return res.status(400).json({ message: 'Faltan campos obligatorios' });
    }

    const nuevaResena = new Resena({
      usuario, // Más adelante, este ID vendrá directamente del token de autenticación (req.usuario.id)
      referenciaId,
      tipoReferencia,
      puntuacion,
      comentario
    });

    const resenaGuardada = await nuevaResena.save();
    res.status(201).json(resenaGuardada);
  } catch (error: any) {
    console.error('ERROR COMPLETO EN CONSOLA:', error);
    res.status(500).json({ message: 'Error al guardar la reseña', detalle: error.message });
  }
});

export default resenaRouter;