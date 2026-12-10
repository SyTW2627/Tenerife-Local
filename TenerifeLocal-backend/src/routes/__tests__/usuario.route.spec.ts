import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { usuarioRouter } from '../usuario.route';
import { Evento } from '../../models/evento.model';
import { Lugar } from '../../models/lugar.model';
import { Resena } from '../../models/resena.model';
import { Usuario } from '../../models/usuario.model';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const app = express();
app.use('/api/usuarios', usuarioRouter);

let mongo: MongoMemoryServer;
let usuarioId: string;
let token: string;

const auth = (value: string) => ({ Authorization: `Bearer ${value}` });

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([
    Usuario.deleteMany({}),
    Lugar.deleteMany({}),
    Evento.deleteMany({}),
    Resena.deleteMany({}),
  ]);
  const usuario = await Usuario.create({
    nombre: 'Ana',
    email: 'ana@test.com',
    password: 'secreto',
  });
  usuarioId = String(usuario._id);
  token = jwt.sign({ id: usuarioId, rol: 'user' }, JWT_SECRET);
});

describe('GET /api/usuarios/me/resenas', () => {
  it('requiere un token con un id de usuario válido', async () => {
    const sinToken = await request(app).get('/api/usuarios/me/resenas');
    const idInvalido = jwt.sign({ id: 'no-es-un-object-id', rol: 'user' }, JWT_SECRET);
    const conIdInvalido = await request(app)
      .get('/api/usuarios/me/resenas')
      .set(auth(idInvalido));

    expect(sinToken.status).toBe(401);
    expect(conIdInvalido.status).toBe(401);
    expect(conIdInvalido.body.message).toBe('Sesión no válida.');
  });

  it('devuelve una lista vacía si el usuario aún no ha escrito reseñas', async () => {
    const res = await request(app).get('/api/usuarios/me/resenas').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('incluye el nombre de lugares y eventos, conserva reseñas sin referencia y las ordena', async () => {
    const [lugar, evento] = await Promise.all([
      Lugar.create({
        nombre: 'Teide',
        descripcion: 'Volcán',
        etiquetaVisual: 'rojo',
      }),
      Evento.create({
        titulo: 'Fiesta local',
        fechaInicio: new Date('2026-12-10T10:00:00.000Z'),
        fechaFin: new Date('2026-12-10T12:00:00.000Z'),
      }),
    ]);
    const otraPersona = await Usuario.create({
      nombre: 'Luis',
      email: 'luis@test.com',
      password: 'secreto',
    });
    const fechaAntigua = new Date('2026-01-01T10:00:00.000Z');
    const fechaNueva = new Date('2026-02-01T10:00:00.000Z');
    const reseñas = await Resena.create([
      {
        usuario: usuarioId,
        referenciaId: lugar!._id,
        tipoReferencia: 'Lugar',
        puntuacion: 5,
        comentario: 'Una visita estupenda',
      },
      {
        usuario: usuarioId,
        referenciaId: evento!._id,
        tipoReferencia: 'Evento',
        puntuacion: 4,
        comentario: 'Muy divertido',
      },
      {
        usuario: usuarioId,
        referenciaId: new mongoose.Types.ObjectId(),
        tipoReferencia: 'Lugar',
        puntuacion: 2,
        comentario: 'Referencia eliminada',
      },
      {
        usuario: otraPersona._id,
        referenciaId: lugar!._id,
        tipoReferencia: 'Lugar',
        puntuacion: 1,
        comentario: 'De otra persona',
      },
    ]);
    await Promise.all([
      Resena.collection.updateOne(
        { _id: reseñas[0]!._id },
        { $set: { createdAt: fechaAntigua } },
      ),
      Resena.collection.updateOne(
        { _id: reseñas[1]!._id },
        { $set: { createdAt: fechaNueva } },
      ),
      Resena.collection.updateOne(
        { _id: reseñas[2]!._id },
        { $set: { createdAt: new Date('2026-01-15T10:00:00.000Z') } },
      ),
    ]);

    const res = await request(app).get('/api/usuarios/me/resenas').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body.map((r: { comentario: string }) => r.comentario)).toEqual([
      'Muy divertido',
      'Referencia eliminada',
      'Una visita estupenda',
    ]);
    expect(res.body[0]).toMatchObject({
      tipoReferencia: 'Evento',
      referencia: { _id: String(evento!._id), titulo: 'Fiesta local' },
    });
    expect(res.body[2]).toMatchObject({
      tipoReferencia: 'Lugar',
      referencia: { _id: String(lugar!._id), nombre: 'Teide' },
    });
    expect(res.body[1]).not.toHaveProperty('referencia');
    expect(res.body.map((r: { comentario: string }) => r.comentario)).not.toContain(
      'De otra persona',
    );
  });
});

describe('GET /api/usuarios/me/propuestas', () => {
  it('devuelve solo las propuestas del usuario, con su estado y ordenadas por fecha', async () => {
    const otraPersona = await Usuario.create({
      nombre: 'Luis',
      email: 'luis@test.com',
      password: 'secreto',
    });
    const [lugarReciente, lugarAntiguo] = await Promise.all([
      Lugar.create({
        nombre: 'Lugar reciente',
        descripcion: 'Descripción',
        etiquetaVisual: 'rojo',
        zona: 'Norte',
        estado: 'pendiente',
        creadoPor: usuarioId,
      }),
      Lugar.create({
        nombre: 'Lugar antiguo',
        descripcion: 'Descripción',
        etiquetaVisual: 'turquesa',
        estado: 'aprobado',
        creadoPor: usuarioId,
      }),
      Lugar.create({
        nombre: 'Propuesta ajena',
        descripcion: 'Descripción',
        etiquetaVisual: 'rojo',
        creadoPor: otraPersona._id,
      }),
    ]);
    await Promise.all([
      Lugar.collection.updateOne(
        { _id: lugarReciente!._id },
        { $set: { createdAt: new Date('2026-03-01T10:00:00.000Z') } },
      ),
      Lugar.collection.updateOne(
        { _id: lugarAntiguo!._id },
        { $set: { createdAt: new Date('2026-01-01T10:00:00.000Z') } },
      ),
    ]);
    await Evento.create([
      {
        titulo: 'Evento propio',
        fechaInicio: new Date('2026-12-10T10:00:00.000Z'),
        fechaFin: new Date('2026-12-10T12:00:00.000Z'),
        tipo: 'festividad',
        estado: 'rechazado',
        creadoPor: usuarioId,
      },
      {
        titulo: 'Evento ajeno',
        fechaInicio: new Date('2026-12-10T10:00:00.000Z'),
        fechaFin: new Date('2026-12-10T12:00:00.000Z'),
        creadoPor: otraPersona._id,
      },
    ]);

    const res = await request(app).get('/api/usuarios/me/propuestas').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.lugares.map((l: { nombre: string }) => l.nombre)).toEqual([
      'Lugar reciente',
      'Lugar antiguo',
    ]);
    expect(res.body.lugares[0]).toMatchObject({
      estado: 'pendiente',
      zona: 'Norte',
    });
    expect(res.body.eventos).toHaveLength(1);
    expect(res.body.eventos[0]).toMatchObject({
      titulo: 'Evento propio',
      estado: 'rechazado',
      tipo: 'festividad',
    });
  });

  it('responde 401 si el token contiene un id que no es un ObjectId', async () => {
    const res = await request(app)
      .get('/api/usuarios/me/propuestas')
      .set(auth(jwt.sign({ id: 'usuario-invalido', rol: 'user' }, JWT_SECRET)));

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Sesión no válida.');
  });
});
