import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import resenaRouter from '../resena.route';
import { Lugar } from '../../models/lugar.model';
import { Resena } from '../../models/resena.model';
import { Usuario } from '../../models/usuario.model';

const app = express();
app.use(express.json());
app.use('/api/resenas', resenaRouter);

let mongo: MongoMemoryServer;
let usuarioId: string;
let lugarId: string;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([Usuario.deleteMany({}), Lugar.deleteMany({}), Resena.deleteMany({})]);
  const usuario = await Usuario.create({
    nombre: 'Reseñadora',
    email: 'resena@test.com',
    password: 'secreto'
  });
  const lugar = await Lugar.create({
    nombre: 'Lugar reseñado',
    descripcion: 'Descripción',
    etiquetaVisual: 'rojo'
  });
  usuarioId = String(usuario._id);
  lugarId = String(lugar._id);
});

describe('POST /api/resenas', () => {
  it('rechaza la creación si faltan campos obligatorios', async () => {
    const res = await request(app).post('/api/resenas').send({
      usuario: usuarioId,
      referenciaId: lugarId,
      tipoReferencia: 'Lugar',
      puntuacion: 5
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Faltan campos obligatorios');
    expect(await Resena.countDocuments()).toBe(0);
  });

  it('guarda y devuelve una reseña válida', async () => {
    const res = await request(app).post('/api/resenas').send({
      usuario: usuarioId,
      referenciaId: lugarId,
      tipoReferencia: 'Lugar',
      puntuacion: 4,
      comentario: 'Una visita estupenda'
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      usuario: { _id: usuarioId, nombre: 'Reseñadora' },
      referenciaId: lugarId,
      tipoReferencia: 'Lugar',
      puntuacion: 4,
      comentario: 'Una visita estupenda'
    });
    expect(await Resena.countDocuments()).toBe(1);
  });
});

describe('GET /api/resenas/:tipo/:id', () => {
  it('filtra por tipo y referencia y popula el nombre del usuario', async () => {
    await Resena.create({
      usuario: usuarioId,
      referenciaId: lugarId,
      tipoReferencia: 'Lugar',
      puntuacion: 4,
      comentario: 'Buena visita'
    });
    await Resena.create({
      usuario: usuarioId,
      referenciaId: new mongoose.Types.ObjectId(),
      tipoReferencia: 'Lugar',
      puntuacion: 2,
      comentario: 'Otra visita'
    });

    const res = await request(app).get(`/api/resenas/Lugar/${lugarId}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      tipoReferencia: 'Lugar',
      referenciaId: lugarId,
      usuario: { nombre: 'Reseñadora' }
    });
  });
});

describe('GET /api/resenas/resumen/lugares', () => {
  it('calcula el promedio y total por lugar y no incluye reseñas de eventos', async () => {
    const otroLugar = await Lugar.create({
      nombre: 'Otro lugar',
      descripcion: 'Descripción',
      etiquetaVisual: 'turquesa'
    });
    await Resena.create([
      { usuario: usuarioId, referenciaId: lugarId, tipoReferencia: 'Lugar', puntuacion: 5, comentario: 'Excelente' },
      { usuario: usuarioId, referenciaId: lugarId, tipoReferencia: 'Lugar', puntuacion: 3, comentario: 'Bien' },
      { usuario: usuarioId, referenciaId: otroLugar._id, tipoReferencia: 'Lugar', puntuacion: 4, comentario: 'Bueno' },
      { usuario: usuarioId, referenciaId: lugarId, tipoReferencia: 'Evento', puntuacion: 1, comentario: 'Evento' }
    ]);

    const res = await request(app).get('/api/resenas/resumen/lugares');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { referenciaId: lugarId, promedio: 4, total: 2 },
      { referenciaId: String(otroLugar._id), promedio: 4, total: 1 }
    ]);
  });
});
