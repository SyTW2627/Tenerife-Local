import { Router, type NextFunction, type Response } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { verificarToken, type AuthRequest } from '../middlewares/auth.middleware';

export const uploadRouter = Router();

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const PREFIJO_PUBLICO = '/api/uploads/';
const TAMANO_MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const MIMES_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAMANO_MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    if (MIMES_PERMITIDOS.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato no admitido. Usa una imagen JPG, PNG o WebP.'));
    }
  },
});

function manejarSubidaMulter(req: AuthRequest, res: Response, next: NextFunction) {
  upload.single('imagen')(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'La imagen supera el máximo permitido de 8 MB.' });
    }
    const mensaje = err instanceof Error ? err.message : 'No se pudo procesar el archivo.';
    return res.status(400).json({ message: mensaje });
  });
}

// POST /api/uploads - Protegido: valida, adapta a <= 1280px y guarda como JPG optimizado
uploadRouter.post('/', verificarToken, manejarSubidaMulter, async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No se ha recibido ninguna imagen.' });
    }

    // 1. Corregimos la orientación EXIF del móvil antes de medir ancho y alto reales
    let bufferOrientado: Buffer;
    let meta: { width?: number; height?: number };
    try {
      bufferOrientado = await sharp(req.file.buffer).rotate().toBuffer();
      meta = await sharp(bufferOrientado).metadata();
    } catch {
      return res.status(400).json({
        message: 'El archivo no es una imagen válida o está dañado.',
      });
    }

    const ancho = meta.width ?? 0;
    const alto = meta.height ?? 0;
    const ladoLargo = Math.max(ancho, alto);
    const ladoCorto = Math.min(ancho, alto);

    if (ladoLargo < 600 || ladoCorto < 400) {
      return res.status(400).json({
        message: `La imagen es demasiado pequeña (${ancho}×${alto} px). Sube una foto de al menos 600 px en su lado más largo.`,
      });
    }

    await fs.mkdir(UPLOADS_DIR, { recursive: true });

    const nombreArchivo = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
    const rutaDestino = path.join(UPLOADS_DIR, nombreArchivo);

    // 2. Redimensiona a máx. 1280px sin agrandar las pequeñas; fondo blanco si venía PNG transparente
    const resultado = await sharp(bufferOrientado)
      .resize({
        width: 1280,
        height: 1280,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(rutaDestino);

    return res.status(201).json({
      url: `${PREFIJO_PUBLICO}${nombreArchivo}`,
      width: resultado.width,
      height: resultado.height,
      orientacion: resultado.height > resultado.width ? 'vertical' : 'horizontal',
    });
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Error al guardar la imagen.',
    });
  }
});

/** Borra del disco las imágenes subidas por usuarios si una propuesta se rechaza */
export async function eliminarImagenesSubidas(imagenes?: string[]): Promise<void> {
  if (!Array.isArray(imagenes) || imagenes.length === 0) return;

  await Promise.all(
    imagenes
      .filter((url) => typeof url === 'string' && url.startsWith(PREFIJO_PUBLICO))
      .map(async (url) => {
        const nombreSeguro = path.basename(url);
        const ruta = path.join(UPLOADS_DIR, nombreSeguro);
        try {
          await fs.unlink(ruta);
        } catch {
          // Si ya no existe en disco, lo ignoramos
        }
      }),
  );
}