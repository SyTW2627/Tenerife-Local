import { afterEach, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { uploadRouter, UPLOADS_DIR, eliminarImagenesSubidas } from '../upload.route';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const token = jwt.sign({ id: 'usuario-upload', rol: 'user' }, JWT_SECRET);
const app = express();
app.use('/api/uploads', uploadRouter);

let urlsSubidas: string[] = [];

const auth = (value = token) => ({ Authorization: `Bearer ${value}` });

function cargarImagen(buffer: Buffer, nombre = 'foto.png', contentType = 'image/png') {
  return request(app)
    .post('/api/uploads')
    .set(auth())
    .attach('imagenes', buffer, { filename: nombre, contentType });
}

async function imagen(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: '#308080' },
  })
    .png()
    .toBuffer();
}

afterEach(async () => {
  await eliminarImagenesSubidas(urlsSubidas);
  urlsSubidas = [];
});

describe('POST /api/uploads', () => {
  it('requiere autenticación', async () => {
    const sinToken = await request(app).post('/api/uploads');
    const tokenInvalido = await request(app).post('/api/uploads').set(auth('no-es-un-jwt'));

    expect(sinToken.status).toBe(401);
    expect(sinToken.body.message).toContain('Token no proporcionado');
    expect(tokenInvalido.status).toBe(403);
    expect(tokenInvalido.body.message).toContain('Token inválido');
  });

  it('rechaza peticiones sin imágenes y formatos no admitidos', async () => {
    const vacia = await request(app).post('/api/uploads').set(auth());
    const formato = await cargarImagen(Buffer.from('texto'), 'nota.txt', 'text/plain');

    expect(vacia.status).toBe(400);
    expect(vacia.body.message).toBe('No se ha recibido ninguna imagen.');
    expect(formato.status).toBe(400);
    expect(formato.body.message).toContain('Formato no admitido');
  });

  it('rechaza archivos corruptos y resoluciones por debajo del mínimo', async () => {
    const corrupta = await cargarImagen(Buffer.from('no es una imagen'), 'rota.png');
    const pequena = await cargarImagen(await imagen(300, 200), 'pequena.png');

    expect(corrupta.status).toBe(400);
    expect(corrupta.body.message).toContain('no es una imagen válida o está dañado');
    expect(pequena.status).toBe(400);
    expect(pequena.body.message).toContain('es demasiado pequeña (300×200 px)');
  });

  it('limita el tamaño por archivo y el número de imágenes', async () => {
    const demasiadoGrande = await cargarImagen(Buffer.alloc(8 * 1024 * 1024 + 1), 'grande.png');
    let exceso = request(app).post('/api/uploads').set(auth());
    const archivoValido = await imagen(600, 400);
    for (let i = 0; i < 6; i++) {
      exceso = exceso.attach('imagenes', archivoValido, {
        filename: `foto-${i}.png`,
        contentType: 'image/png',
      });
    }
    const demasiadas = await exceso;

    expect(demasiadoGrande.status).toBe(400);
    expect(demasiadoGrande.body.message).toContain('máximo permitido de 8 MB');
    expect(demasiadas.status).toBe(400);
    expect(demasiadas.body.message).toContain('un máximo de 5 imágenes');
  });

  it('redimensiona, convierte y devuelve las URLs y dimensiones de las imágenes', async () => {
    const res = await cargarImagen(await imagen(1600, 1000), 'teide.png');
    urlsSubidas = res.body.urls ?? [];

    expect(res.status).toBe(201);
    expect(res.body.urls).toHaveLength(1);
    expect(res.body.urls[0]).toMatch(/^\/api\/uploads\/.+\.jpg$/);
    expect(res.body.imagenes[0]).toMatchObject({
      url: res.body.urls[0],
      width: 1280,
      height: 800,
      orientacion: 'horizontal',
    });

    const nombre = path.basename(res.body.urls[0] as string);
    const destino = path.join(UPLOADS_DIR, nombre);
    await expect(access(destino)).resolves.toBeUndefined();
    await expect(sharp(await readFile(destino)).metadata()).resolves.toMatchObject({
      format: 'jpeg',
      width: 1280,
      height: 800,
    });

    await eliminarImagenesSubidas([...urlsSubidas, 'https://example.com/externa.jpg']);
    urlsSubidas = [];
    await expect(access(destino)).rejects.toMatchObject({ code: 'ENOENT' });
  })
});
