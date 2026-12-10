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
const MAX_IMAGENES = 5;
const TAMANO_MAX_BYTES = 8 * 1024 * 1024; // 8 MB por imagen
const MIMES_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TAMANO_MAX_BYTES,
    files: MAX_IMAGENES,
  },
  fileFilter: (_req, file, cb) => {
    if (MIMES_PERMITIDOS.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato no admitido. Usa solo imágenes JPG, PNG o WebP.'));
    }
  },
});

function manejarSubidaMulter(req: AuthRequest, res: Response, next: NextFunction) {
  upload.array('imagenes', MAX_IMAGENES)(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Alguna imagen supera el máximo permitido de 8 MB.' });
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ message: `Puedes subir un máximo de ${MAX_IMAGENES} imágenes.` });
      }
    }
    const mensaje = err instanceof Error ? err.message : 'No se pudieron procesar los archivos.';
    return res.status(400).json({ message: mensaje });
  });
}

// POST /api/uploads - Protegido: valida hasta 5 imágenes, adapta a <= 1280px y guarda como JPG
uploadRouter.post('/', verificarToken, manejarSubidaMulter, async (req: AuthRequest, res) => {
  try {
    const archivos = Array.isArray(req.files) ? req.files : [];
    if (archivos.length === 0) {
      return res.status(400).json({ message: 'No se ha recibido ninguna imagen.' });
    }

    // 1. Validamos y orientamos todas en memoria antes de escribir en disco
    const buffersValidados: Buffer[] = [];
    for (let i = 0; i < archivos.length; i++) {
      const archivo = archivos[i]!;
      let bufferOrientado: Buffer;
      let meta: { width?: number; height?: number };

      try {
        bufferOrientado = await sharp(archivo.buffer).rotate().toBuffer();
        meta = await sharp(bufferOrientado).metadata();
      } catch {
        return res.status(400).json({
          message: `El archivo "${archivo.originalname}" no es una imagen válida o está dañado.`,
        });
      }

      const ancho = meta.width ?? 0;
      const alto = meta.height ?? 0;
      const ladoLargo = Math.max(ancho, alto);
      const ladoCorto = Math.min(ancho, alto);

      if (ladoLargo < 600 || ladoCorto < 400) {
        return res.status(400).json({
          message: `La imagen "${archivo.originalname}" es demasiado pequeña (${ancho}×${alto} px). Mínimo 600 px en su lado más largo.`,
        });
      }

      buffersValidados.push(bufferOrientado);
    }

    await fs.mkdir(UPLOADS_DIR, { recursive: true });

    // 2. Guardamos todas en paralelo (máx. 1280px sin agrandar las pequeñas)
    const imagenesGuardadas = await Promise.all(
      buffersValidados.map(async (buffer) => {
        const nombreArchivo = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
        const rutaDestino = path.join(UPLOADS_DIR, nombreArchivo);

        const resultado = await sharp(buffer)
          .resize({
            width: 1280,
            height: 1280,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .flatten({ background: '#ffffff' })
          .jpeg({ quality: 82, mozjpeg: true })
          .toFile(rutaDestino);

        return {
          url: `${PREFIJO_PUBLICO}${nombreArchivo}`,
          width: resultado.width,
          height: resultado.height,
          orientacion: resultado.height > resultado.width ? 'vertical' : 'horizontal',
        };
      }),
    );

    return res.status(201).json({
      urls: imagenesGuardadas.map((img) => img.url),
      imagenes: imagenesGuardadas,
    });
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Error al guardar las imágenes.',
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