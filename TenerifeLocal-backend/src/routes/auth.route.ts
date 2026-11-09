import { Router } from 'express';
import { Usuario } from '../models/usuario.model';
import jwt from 'jsonwebtoken';

export const authRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// SIGN UP: Registrar nuevo usuario
authRouter.post('/signup', async (req, res) => {
    try {
        const { email } = req.body;
        
        // Comprobar si el usuario ya existe
        const usuarioExistente = await Usuario.findOne({ email });
        if (usuarioExistente) {
            return res.status(400).json({ message: 'El correo ya está registrado' });
        }

        // Creamos el usuario directamente con todo lo que viene en el body (nombre, email, password, perfilViajero)
        const nuevoUsuario = new Usuario(req.body);
        await nuevoUsuario.save(); // Aquí se dispara el encriptado de la contraseña (bcrypt)
        
        res.status(201).json({ message: 'Usuario registrado con éxito' });
    } catch (error) {
        // Mostramos el mensaje real del error en lugar de un objeto vacío {}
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
