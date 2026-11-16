import { Router } from 'express';
import { Usuario } from '../models/usuario.model';
import jwt from 'jsonwebtoken';

export const authRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// SIGN UP: Registrar nuevo usuario
authRouter.post('/signup', async (req, res) => {
    try {
        // 1. Extraemos también los "gustos" que nos manda el frontend
        const { nombre, email, password, gustos } = req.body;
        
        // Comprobar si el usuario ya existe
        const usuarioExistente = await Usuario.findOne({ email });
        if (usuarioExistente) {
            return res.status(400).json({ message: 'El correo ya está registrado' });
        }

        // 2. Creamos el usuario asegurando que los gustos entren dentro de perfilViajero
        const nuevoUsuario = new Usuario({
            nombre,
            email,
            password,
            perfilViajero: {
                gustos: gustos || [] // Si no manda nada, guardamos un array vacío
            }
        });
        
        await nuevoUsuario.save(); // Aquí se dispara el encriptado de la contraseña (bcrypt)
        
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
        
        // 1. Buscar al usuario
        const usuario = await Usuario.findOne({ email });
        if (!usuario) {
            return res.status(400).json({ message: 'Usuario o contraseña incorrectos' });
        }

        // 2. Verificar contraseña
        const passwordCorrecta = await (usuario as any).compararPassword(password);
        if (!passwordCorrecta) {
            return res.status(400).json({ message: 'Usuario o contraseña incorrectos' });
        }

        // 3. Generar el Token JWT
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
        const { gustos } = req.body;
        
        // Buscamos al usuario por ID y usamos $set para actualizar solo sus gustos
        const usuarioActualizado = await Usuario.findByIdAndUpdate(
            req.params.id,
            { $set: { "perfilViajero.gustos": gustos } },
            { new: true } // Esto hace que nos devuelva el documento ya modificado
        );

        if (!usuarioActualizado) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        // Devolvemos el usuario limpio para que Pinia (el store) actualice su estado visual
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