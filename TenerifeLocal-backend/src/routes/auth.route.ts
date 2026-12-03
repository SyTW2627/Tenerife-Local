import { Router } from 'express';
import { Usuario } from '../models/usuario.model';
import jwt from 'jsonwebtoken';
import { normalizarEntradaPerfil, normalizarPerfilLectura } from '../constants/taxonomia';

export const authRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

authRouter.post('/signup', async (req, res) => {
  try {
    const { nombre, email, password, perfilViajero } = req.body;

    const usuarioExistente = await Usuario.findOne({ email });
    if (usuarioExistente) {
      return res.status(400).json({ message: 'El correo ya está registrado' });
    }

    const nuevoUsuario = new Usuario({
      nombre,
      email,
      password,
      perfilViajero: normalizarEntradaPerfil(perfilViajero)
    });

    await nuevoUsuario.save();

    res.status(201).json({ message: 'Usuario registrado con éxito' });
  } catch (error) {
    const esValidacion = error instanceof Error && error.name === 'ValidationError';
    const mensajeError = error instanceof Error ? error.message : 'Error desconocido';
    res.status(esValidacion ? 400 : 500).json({ message: 'Error en el registro', error: mensajeError });
  }
});

authRouter.post('/signin', async (req, res) => {
  try {
    const { email, password } = req.body;

    const usuario = await Usuario.findOne({ email });
    if (!usuario) {
      return res.status(400).json({ message: 'Usuario o contraseña incorrectos' });
    }

    const passwordCorrecta = await (usuario as any).compararPassword(password);
    if (!passwordCorrecta) {
      return res.status(400).json({ message: 'Usuario o contraseña incorrectos' });
    }

    const token = jwt.sign(
      { id: usuario._id, rol: usuario.rol },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: 'Autenticado con éxito',
      token,
      usuario: {
        id: usuario._id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        perfilViajero: normalizarPerfilLectura(usuario.perfilViajero)
      }
    });
  } catch (error) {
    const mensajeError = error instanceof Error ? error.message : 'Error desconocido';
    res.status(500).json({ message: 'Error en el servidor', error: mensajeError });
  }
});

authRouter.put('/perfil/:id', async (req, res) => {
  try {
    const perfilNormalizado = normalizarEntradaPerfil(req.body);

    const usuarioActualizado = await Usuario.findByIdAndUpdate(
      req.params.id,
      { $set: { perfilViajero: perfilNormalizado } },
      { new: true, runValidators: true }
    );

    if (!usuarioActualizado) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    res.status(200).json({
      id: usuarioActualizado._id,
      nombre: usuarioActualizado.nombre,
      email: usuarioActualizado.email,
      rol: usuarioActualizado.rol,
      perfilViajero: normalizarPerfilLectura(usuarioActualizado.perfilViajero)
    });
  } catch (error) {
    const esValidacion = error instanceof Error && error.name === 'ValidationError';
    const mensajeError = error instanceof Error ? error.message : 'Error desconocido';
    res.status(esValidacion ? 400 : 500).json({ message: 'Error al actualizar gustos', error: mensajeError });
  }
});