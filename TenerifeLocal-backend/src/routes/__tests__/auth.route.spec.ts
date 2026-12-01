import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import jwt from 'jsonwebtoken';
import { authRouter } from '../auth.route';
import { Usuario } from '../../models/usuario.model';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Usuario.deleteMany({});
});

describe('POST /api/auth/signup', () => {
  it('registra al usuario y guarda la contraseña cifrada', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      nombre: 'Ana',
      email: 'ana@test.com',
      password: 'clave-segura',
      perfilViajero: { gustos: ['Cultura'], presupuesto: 'medio', nivelMovilidad: 'estandar' }
    });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Usuario registrado con éxito');

    const usuario = await Usuario.findOne({ email: 'ana@test.com' });
    expect(usuario?.password).not.toBe('clave-segura');
    await expect(usuario?.compararPassword('clave-segura')).resolves.toBe(true);
    expect(usuario?.perfilViajero?.gustos).toEqual(['Cultura']);
  });

  it('rechaza un correo ya registrado', async () => {
    await Usuario.create({ nombre: 'Ana', email: 'ana@test.com', password: 'clave-segura' });

    const res = await request(app).post('/api/auth/signup').send({
      nombre: 'Otra Ana',
      email: 'ana@test.com',
      password: 'otra-clave'
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('El correo ya está registrado');
    expect(await Usuario.countDocuments({ email: 'ana@test.com' })).toBe(1);
  });
});

describe('POST /api/auth/signin', () => {
  beforeEach(async () => {
    await Usuario.create({
      nombre: 'Ana',
      email: 'ana@test.com',
      password: 'clave-segura',
      perfilViajero: { gustos: ['Cultura'] }
    });
  });

  it('rechaza un usuario inexistente o una contraseña incorrecta', async () => {
    const desconocido = await request(app).post('/api/auth/signin').send({
      email: 'nadie@test.com',
      password: 'clave-segura'
    });
    const incorrecta = await request(app).post('/api/auth/signin').send({
      email: 'ana@test.com',
      password: 'incorrecta'
    });

    expect(desconocido.status).toBe(400);
    expect(incorrecta.status).toBe(400);
    expect(desconocido.body.message).toBe('Usuario o contraseña incorrectos');
    expect(incorrecta.body.message).toBe(desconocido.body.message);
  });

  it('devuelve un token verificable y los datos públicos del usuario', async () => {
    const res = await request(app).post('/api/auth/signin').send({
      email: 'ana@test.com',
      password: 'clave-segura'
    });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Autenticado con éxito');
    expect(res.body.usuario).toMatchObject({
      nombre: 'Ana',
      email: 'ana@test.com',
      rol: 'user',
      perfilViajero: { gustos: ['Cultura'] }
    });
    expect(res.body.usuario.password).toBeUndefined();
    expect(jwt.verify(res.body.token, JWT_SECRET)).toMatchObject({
      id: res.body.usuario.id,
      rol: 'user'
    });
  });
});

describe('PUT /api/auth/perfil/:id', () => {
  it('actualiza los gustos y preferencias del usuario', async () => {
    const usuario = await Usuario.create({
      nombre: 'Ana',
      email: 'ana@test.com',
      password: 'clave-segura'
    });

    const res = await request(app).put(`/api/auth/perfil/${usuario.id}`).send({
      gustos: ['Playa', 'Naturaleza'],
      presupuesto: 'alto',
      nivelMovilidad: 'reducida'
    });

    expect(res.status).toBe(200);
    expect(res.body.perfilViajero).toMatchObject({
      gustos: ['Playa', 'Naturaleza'],
      presupuesto: 'alto',
      nivelMovilidad: 'reducida'
    });
    const actualizado = await Usuario.findById(usuario.id);
    expect(actualizado?.perfilViajero?.gustos).toEqual(['Playa', 'Naturaleza']);
  });

  it('responde 404 cuando el usuario no existe', async () => {
    const res = await request(app).put(`/api/auth/perfil/${new mongoose.Types.ObjectId()}`).send({
      gustos: ['Cultura']
    });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Usuario no encontrado');
  });
});
