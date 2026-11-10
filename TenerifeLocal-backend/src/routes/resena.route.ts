import express from 'express';
import { Resena } from '../models/resena.model';

const resenaRouter = express.Router();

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