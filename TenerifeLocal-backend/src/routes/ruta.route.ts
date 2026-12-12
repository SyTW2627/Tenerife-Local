import { Router } from 'express';
import mongoose from 'mongoose';
import { Ruta } from '../models/ruta.model';
import { verificarToken, type AuthRequest } from '../middlewares/auth.middleware';
import {
  validarFechasRuta,
  resolverGustos,
  tituloPorDefecto,
  generarItinerario,
  obtenerPerfilUsuario,
  obtenerLugaresCandidatos,
  obtenerEventosEnRango,
  diaADate,
  reloj
} from '../services/ruta.service';
import { FUENTE_TRAFICO, previsionTraficoDia } from '../services/trafico.service';

export const rutaRouter = Router();

// POST /api/rutas/generar - Protegido: genera (y por defecto guarda) un itinerario multi-día
rutaRouter.post('/generar', verificarToken, async (req: AuthRequest, res) => {
  try {
    const { fechaInicio, fechaFin, titulo, gustos, guardar } = req.body ?? {};

    // Se bloquean fechas pasadas (hora de Canarias) y empezar hoy cuando ya es tarde
    const ahora = reloj.ahora();
    const validacion = validarFechasRuta(fechaInicio, fechaFin, { ahora });
    if (!validacion.ok) {
      return res.status(400).json({ message: validacion.error });
    }
    if (gustos !== undefined && !Array.isArray(gustos)) {
      return res.status(400).json({ message: 'El campo gustos debe ser un array de textos.' });
    }

    // Gustos guardados en la encuesta de registro (nunca se modifican desde aquí)
    const perfil = await obtenerPerfilUsuario(req.usuario!.id);
    if (!perfil) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    const perfilAplicado = { ...perfil, gustos: resolverGustos(perfil.gustos, gustos) };

    const [lugares, eventos] = await Promise.all([
      obtenerLugaresCandidatos(),
      obtenerEventosEnRango(validacion.inicio, validacion.fin)
    ]);

    const dias = generarItinerario({ dias: validacion.dias, lugares, eventos, perfil: perfilAplicado, ahora });

    const ruta = new Ruta({
      usuario: req.usuario!.id,
      titulo: typeof titulo === 'string' && titulo.trim() !== ''
        ? titulo.trim()
        : tituloPorDefecto(validacion.inicio, validacion.fin),
      fechaInicio: diaADate(validacion.inicio),
      fechaFin: diaADate(validacion.fin),
      gustosAplicados: perfilAplicado.gustos,
      dias
    });

    if (guardar === false) {
      // Vista previa: se devuelve el itinerario sin persistirlo
      const { _id, ...previa } = ruta.toObject();
      return res.status(200).json(previa);
    }

    const guardada = await ruta.save();
    res.status(201).json(guardada);
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : 'Error al generar la ruta' });
  }
});

// GET /api/rutas/trafico?fechaInicio&fechaFin - Protegido: previsión estimada de tráfico
// por día para mostrarla al crear una ruta (se declara antes de /:id)
rutaRouter.get('/trafico', verificarToken, (req: AuthRequest, res) => {
  const validacion = validarFechasRuta(req.query.fechaInicio, req.query.fechaFin, { ahora: reloj.ahora() });
  if (!validacion.ok) {
    return res.status(400).json({ message: validacion.error });
  }
  res.status(200).json({
    fuente: FUENTE_TRAFICO,
    dias: validacion.dias.map(dia => previsionTraficoDia(dia))
  });
});

// GET /api/rutas - Protegido: rutas guardadas del usuario, más recientes primero
rutaRouter.get('/', verificarToken, async (req: AuthRequest, res) => {
  try {
    const rutas = await Ruta.find({ usuario: req.usuario!.id }).sort({ createdAt: -1 });
    res.status(200).json(rutas);
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : 'Error al obtener las rutas' });
  }
});

// GET /api/rutas/:id - Protegido: detalle de una ruta del usuario
rutaRouter.get('/:id', verificarToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id as string)) {
      return res.status(400).json({ message: 'El identificador de la ruta no es válido' });
    }

    const ruta = await Ruta.findById(id);
    if (!ruta) {
      return res.status(404).json({ message: 'Ruta no encontrada' });
    }
    if (String(ruta.usuario) !== req.usuario!.id) {
      return res.status(403).json({ message: 'No tienes permiso para ver esta ruta' });
    }

    res.status(200).json(ruta);
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : 'Error al obtener la ruta' });
  }
});

// DELETE /api/rutas/:id - Protegido: el usuario borra una de sus rutas
rutaRouter.delete('/:id', verificarToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id as string)) {
      return res.status(400).json({ message: 'El identificador de la ruta no es válido' });
    }

    const ruta = await Ruta.findById(id);
    if (!ruta) {
      return res.status(404).json({ message: 'Ruta no encontrada' });
    }
    if (String(ruta.usuario) !== req.usuario!.id) {
      return res.status(403).json({ message: 'No tienes permiso para borrar esta ruta' });
    }

    await ruta.deleteOne();
    res.status(200).json({ message: 'Ruta eliminada correctamente', id });
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : 'Error al eliminar la ruta' });
  }
});
