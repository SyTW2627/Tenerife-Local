import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// Interfaz para extender el objeto Request y que TypeScript reconozca `usuario`
export interface AuthRequest extends Request {
    usuario?: {
        id: string;
        rol: string;
    };
}

// 1. Middleware para verificar que el usuario está autenticado
export const verificarToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Formato: "Bearer TOKEN"

    if (!token) {
        return res.status(401).json({ message: 'Acceso denegado. Token no proporcionado.' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as { id: string; rol: string };
        req.usuario = decoded; // Guardamos los datos del usuario en la petición
        next();
    } catch (error) {
        return res.status(403).json({ message: 'Token inválido o expirado.' });
    }
};

// 2. Middleware opcional para verificar si es Administrador
export const soloAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.usuario && req.usuario.rol === 'admin') {
        next();
    } else {
        return res.status(403).json({ message: 'Acceso prohibido. Se requiere rol de administrador.' });
    }
};
