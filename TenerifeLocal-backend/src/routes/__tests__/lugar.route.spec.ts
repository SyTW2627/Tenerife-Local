import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { lugarRouter } from '../lugar.route';
import { Evento } from '../../models/evento.model';
import { Lugar } from '../../models/lugar.model';
import { Resena } from '../../models/resena.model';
import { Usuario } from '../../models/usuario.model';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const app = express();
app.use(express.json());
app.use('/api/lugares', lugarRouter);

let mongo: MongoMemoryServer;
let usuarioId: string;
let token: string;
let tokenAdmin: string;
const auth = (value: string) => ({ Authorization: `Bearer ${value}` });
const future = (day: number) => new Date(`2035-06-${String(day).padStart(2, '0')}T18:00:00.000Z`);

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
    Resena.deleteMany({})
  ]);
  const usuario = await Usuario.create({
    nombre: 'Usuaria',
    email: 'usuario@lugar.test',
    password: 'secreto',
    perfilViajero: { gustos: ['Cultura'] }
  });
  const admin = await Usuario.create({
    nombre: 'Admin',
    email: 'admin@lugar.test',
    password: 'secreto',
    rol: 'admin'
  });
  usuarioId = String(usuario._id);
  token = jwt.sign({ id: usuarioId, rol: 'user' }, JWT_SECRET);
  tokenAdmin = jwt.sign({ id: String(admin._id), rol: 'admin' }, JWT_SECRET);
});

async function crearLugar(datos: Record<string, unknown> = {}) {
  return Lugar.create({
    nombre: 'Lugar de prueba',
    descripcion: 'Descripción',
    etiquetaVisual: 'rojo',
    categorias: [],
    estado: 'aprobado',
    ...datos
  });
}

describe('GET /api/lugares', () => {
  it('busca sin distinguir tildes y filtra por gustos sin mostrar pendientes', async () => {
    await crearLugar({ nombre: 'Montaña Verde', categorias: ['Montaña'] });
    await crearLugar({ nombre: 'Playa del Sur', categorias: ['Playa'] });
    await crearLugar({ nombre: 'Montaña pendiente', estado: 'pendiente', categorias: ['Montaña'] });

    const busqueda = await request(app).get('/api/lugares').query({ texto: 'montana' });
    const gustos = await request(app).get('/api/lugares').query({ gustos: 'Playa' });

    expect(busqueda.status).toBe(200);
    expect(busqueda.body.map((lugar: { nombre: string }) => lugar.nombre)).toEqual(['Montaña Verde']);
    expect(gustos.body.map((lugar: { nombre: string }) => lugar.nombre)).toEqual(['Playa del Sur']);
  });

  it('incluye el promedio y el total de reseñas al ordenar por valoración', async () => {
    const primera = await crearLugar({ nombre: 'Primero' });
    const mejor = await crearLugar({ nombre: 'Mejor' });
    await Resena.create([
      { usuario: usuarioId, referenciaId: primera._id, tipoReferencia: 'Lugar', puntuacion: 2, comentario: 'Normal' },
      { usuario: usuarioId, referenciaId: mejor._id, tipoReferencia: 'Lugar', puntuacion: 5, comentario: 'Excelente' }
    ]);

    const res = await request(app).get('/api/lugares').query({ orden: 'valoracion' });

    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ nombre: 'Mejor', promedioValoracion: 5, cantidadResenas: 1 });
    expect(res.body[1]).toMatchObject({ nombre: 'Primero', promedioValoracion: 2, cantidadResenas: 1 });
  });
});

describe('GET /api/lugares/:id', () => {
  it('devuelve el detalle y distingue identificadores inválidos de inexistentes', async () => {
    const lugar = await crearLugar({ nombre: 'Mirador' });
    const detalle = await request(app).get(`/api/lugares/${lugar.id}`);
    const invalido = await request(app).get('/api/lugares/no-es-un-id');
    const inexistente = await request(app).get(`/api/lugares/${new mongoose.Types.ObjectId()}`);

    expect(detalle.status).toBe(200);
    expect(detalle.body.nombre).toBe('Mirador');
    expect(invalido.status).toBe(400);
    expect(inexistente.status).toBe(404);
  });
});

describe('POST /api/lugares', () => {
  const nuevoLugar = {
    nombre: 'Nuevo mirador',
    descripcion: 'Vistas al mar',
    etiquetaVisual: 'turquesa',
    categorias: ['Monumentos y Naturaleza']
  };

  it('requiere token y fuerza el estado pendiente para usuarios', async () => {
    const sinToken = await request(app).post('/api/lugares').send(nuevoLugar);
    const propuesta = await request(app).post('/api/lugares').set(auth(token)).send({
      ...nuevoLugar,
      estado: 'aprobado'
    });

    expect(sinToken.status).toBe(401);
    expect(propuesta.status).toBe(201);
    expect(propuesta.body.lugar).toMatchObject({ estado: 'pendiente', creadoPor: usuarioId });
  });

  it('permite al administrador publicar directamente y deduplica categorías', async () => {
    const res = await request(app).post('/api/lugares').set(auth(tokenAdmin)).send({
      ...nuevoLugar,
      categorias: ['Monumentos y Naturaleza', 'Monumentos y Naturaleza']
    });

    expect(res.status).toBe(201);
    expect(res.body.lugar.estado).toBe('aprobado');
    expect(res.body.lugar.categorias).toEqual(['Monumentos y Naturaleza']);
  });

  it('limpia texto y solo asigna campos permitidos por el servidor', async () => {
    const res = await request(app).post('/api/lugares').set(auth(token)).send({
      ...nuevoLugar,
      nombre: '  Nuevo\u0000 mirador  ',
      descripcion: '  Vistas al mar  ',
      estado: 'aprobado',
      creadoPor: new mongoose.Types.ObjectId().toString(),
      campoNoPermitido: 'valor inesperado',
      datosLogisticos: {
        horarioApertura: '  09:00  ',
        campoNoPermitido: 'valor inesperado'
      }
    });

    expect(res.status).toBe(201);
    expect(res.body.lugar).toMatchObject({
      nombre: 'Nuevo mirador',
      descripcion: 'Vistas al mar',
      estado: 'pendiente',
      creadoPor: usuarioId,
      datosLogisticos: { horarioApertura: '09:00' }
    });
    expect(res.body.lugar.campoNoPermitido).toBeUndefined();
    expect(res.body.lugar.datosLogisticos.campoNoPermitido).toBeUndefined();
  });

  it('rechaza categorías que no pertenecen a la taxonomía cerrada', async () => {
    const res = await request(app).post('/api/lugares').set(auth(token)).send({
      ...nuevoLugar,
      categorias: ['Naturaleza']
    });

    expect(res.status).toBe(400);
  });
});

describe('Moderación de lugares', () => {
  it('limita la lista de pendientes a administradores', async () => {
    await crearLugar({ estado: 'pendiente' });

    expect((await request(app).get('/api/lugares/pendientes')).status).toBe(401);
    expect((await request(app).get('/api/lugares/pendientes').set(auth(token))).status).toBe(403);
    const admin = await request(app).get('/api/lugares/pendientes').set(auth(tokenAdmin));

    expect(admin.status).toBe(200);
    expect(admin.body).toHaveLength(1);
    expect(admin.body[0].estado).toBe('pendiente');
  });

  it('valida y aplica cambios de estado solo con rol administrador', async () => {
    const lugar = await crearLugar({ estado: 'pendiente' });
    const prohibido = await request(app).patch(`/api/lugares/${lugar.id}/estado`)
      .set(auth(token)).send({ estado: 'aprobado' });
    const invalido = await request(app).patch(`/api/lugares/${lugar.id}/estado`)
      .set(auth(tokenAdmin)).send({ estado: 'pendiente' });
    const aprobado = await request(app).patch(`/api/lugares/${lugar.id}/estado`)
      .set(auth(tokenAdmin)).send({ estado: 'aprobado' });

    expect(prohibido.status).toBe(403);
    expect(invalido.status).toBe(400);
    expect(aprobado.status).toBe(200);
    expect(aprobado.body.lugar.estado).toBe('aprobado');
    expect((await Lugar.findById(lugar.id))?.estado).toBe('aprobado');
  });
});

describe('GET /api/lugares/:id/similares y /recomendados', () => {
  it('prioriza lugares afines y devuelve sus próximos eventos relacionados', async () => {
    const actual = await crearLugar({
      nombre: 'Centro actual',
      categorias: ['Cultura'],
      etiquetaVisual: 'rojo'
    });
    const afin = await crearLugar({
      nombre: 'Centro histórico',
      categorias: ['Cultura'],
      etiquetaVisual: 'rojo'
    });
    const otro = await crearLugar({ nombre: 'Playa', categorias: ['Playa'], etiquetaVisual: 'turquesa' });
    const evento = await Evento.create({
      titulo: 'Visita guiada',
      tipo: 'actividad cultural',
      fechaInicio: future(20),
      fechaFin: future(20),
      lugarReferencia: actual._id,
      estado: 'aprobado'
    });
    await Resena.create({
      usuario: usuarioId,
      referenciaId: afin._id,
      tipoReferencia: 'Lugar',
      puntuacion: 5,
      comentario: 'Muy interesante'
    });

    const similares = await request(app).get(`/api/lugares/${actual.id}/similares`);
    const sinToken = await request(app).get('/api/lugares/recomendados');
    const recomendados = await request(app).get('/api/lugares/recomendados').set(auth(token));

    expect(similares.status).toBe(200);
    expect(similares.body.similares.map((lugar: { _id: string }) => lugar._id)).toContain(String(afin._id));
    expect(similares.body.similares.map((lugar: { _id: string }) => lugar._id)).not.toContain(String(actual._id));
    expect(similares.body.eventosRelacionados.map((e: { _id: string }) => e._id)).toContain(String(evento._id));
    expect(sinToken.status).toBe(401);
    expect(recomendados.status).toBe(200);
    expect(recomendados.body[0]).toMatchObject({ nombre: 'Centro histórico', afinidad: 100 });
    expect(recomendados.body.map((lugar: { _id: string }) => lugar._id)).toContain(String(otro._id));
  });

  it('cruza presupuesto y accesibilidad del lugar con perfilViajero en /recomendados', async () => {
    const viajero = await Usuario.create({
      nombre: 'Accesible y Económico',
      email: 'presupuesto@lugar.test',
      password: 'secreto',
      perfilViajero: {
        gustos: ['Cultura'],
        presupuesto: 'bajo',
        nivelMovilidad: 'reducida'
      }
    });
    const tokenViajero = jwt.sign({ id: String(viajero._id), rol: 'user' }, JWT_SECRET);

    await crearLugar({
      nombre: 'Auditorio Caro',
      categorias: ['Cultura'],
      presupuesto: 'alto',
      accesibilidad: 'alta'
    });
    await crearLugar({
      nombre: 'Ruta Inaccesible',
      categorias: ['Cultura'],
      presupuesto: 'bajo',
      accesibilidad: 'baja'
    });
    await crearLugar({
      nombre: 'Plaza Accesible',
      categorias: ['Cultura'],
      presupuesto: 'bajo',
      accesibilidad: 'alta'
    });

    const res = await request(app).get('/api/lugares/recomendados').set(auth(tokenViajero));

    expect(res.status).toBe(200);
    expect(res.body[0].nombre).toBe('Plaza Accesible');
    expect(res.body[0].afinidad).toBeGreaterThan(res.body[1].afinidad);
    expect(res.body[res.body.length - 1].nombre).toBe('Ruta Inaccesible');
  });
});
