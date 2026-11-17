import { Router } from 'express';
import { Usuario } from '../models/usuario.model';
import jwt from 'jsonwebtoken';

export const authRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// SIGN UP: Registrar nuevo usuario
authRouter.post('/signup', async (req, res) => {
    try {
        // Extraemos el objeto perfilViajero completo
        const { nombre, email, password, perfilViajero } = req.body;
        
        const usuarioExistente = await Usuario.findOne({ email });
        if (usuarioExistente) {
            return res.status(400).json({ message: 'El correo ya está registrado' });
        }

        // Asignamos el perfilViajero directamente
        const nuevoUsuario = new Usuario({
            nombre,
            email,
            password,
            perfilViajero: perfilViajero || { gustos: [] }
        });
        
        await nuevoUsuario.save(); 
        
        res.status(201).json({ message: 'Usuario registrado con éxito' });
    } catch (error) {
        const mensajeError = error instanceof Error ? error.message : 'Error desconocido';
        res.status(500).json({ message: 'Error en el registro', error: mensajeError });
    }
});

// SIGN IN: Iniciar sesión y devolver Token JWT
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
            token: token,
            usuario: { 
                id: usuario._id, 
                nombre: usuario.nombre, 
                email: usuario.email, 
                rol: usuario.rol,
                perfilViajero: usuario.perfilViajero 
            }
        });
    } catch (error) {
        const mensajeError = error instanceof Error ? error.message : 'Error desconocido';
        res.status(500).json({ message: 'Error en el servidor', error: mensajeError });
    }
});

// UPDATE: Modificar gustos del usuario desde su perfil
authRouter.put('/perfil/:id', async (req, res) => {
    try {
        // Ahora recibimos los 3 campos del perfil
        const { gustos, presupuesto, nivelMovilidad } = req.body;
        
        const usuarioActualizado = await Usuario.findByIdAndUpdate(
            req.params.id,
            { 
                $set: { 
                    "perfilViajero.gustos": gustos,
                    "perfilViajero.presupuesto": presupuesto,
                    "perfilViajero.nivelMovilidad": nivelMovilidad
                } 
            },
            { new: true } 
        );

        if (!usuarioActualizado) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        res.status(200).json({ 
            id: usuarioActualizado._id, 
            nombre: usuarioActualizado.nombre, 
            email: usuarioActualizado.email, 
            rol: usuarioActualizado.rol,
            perfilViajero: usuarioActualizado.perfilViajero 
        });
    } catch (error) {
        const mensajeError = error instanceof Error ? error.message : 'Error desconocido';
        res.status(500).json({ message: 'Error al actualizar gustos', error: mensajeError });
    }
});