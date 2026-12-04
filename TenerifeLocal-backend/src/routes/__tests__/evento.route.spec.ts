import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { eventoRouter } from '../evento.route';
import { Evento } from '../../models/evento.model';
import { Lugar } from '../../models/lugar.model';
import { Resena } from '../../models/resena.model';
import { Usuario } from '../../models/usuario.model';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const app = express();
app.use(express.json());
app.use('/api/eventos', eventoRouter);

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
    email: 'usuario@evento.test',
    password: 'secreto',
    perfilViajero: { gustos: ['Cultura'] }
  });
  const admin = await Usuario.create({
    nombre: 'Admin',
    email: 'admin@evento.test',
    password: 'secreto',
    rol: 'admin'
  });
  usuarioId = String(usuario._id);
  token = jwt.sign({ id: usuarioId, rol: 'user' }, JWT_SECRET);
  tokenAdmin = jwt.sign({ id: String(admin._id), rol: 'admin' }, JWT_SECRET);
});

async function crearEvento(datos: Record<string, unknown> = {}) {
  return Evento.create({
    titulo: 'Evento de prueba',
    tipo: 'actividad cultural',
    fechaInicio: future(10),
    fechaFin: future(10),
    estado: 'aprobado',
    ...datos
  });
}

describe('GET /api/eventos', () => {
  it('filtra por texto literal y tipo, y no muestra eventos pendientes', async () => {
    await crearEvento({ titulo: 'Festival [Norte]' });
    await crearEvento({ titulo: 'Festival Sur', tipo: 'festividad' });
    await crearEvento({ titulo: 'Festival [Norte] pendiente', estado: 'pendiente' });

    const res = await request(app)
      .get('/api/eventos')
      .query({ texto: '[Norte]', tipo: 'actividad cultural' });

    expect(res.status).toBe(200);
    expect(res.body.map((evento: { titulo: string }) => evento.titulo)).toEqual(['Festival [Norte]']);
  });

  it('ordena por valoración y devuelve el resumen de reseñas', async () => {
    const baja = await crearEvento({ titulo: 'Valoración baja', fechaInicio: future(11), fechaFin: future(11) });
    const alta = await crearEvento({ titulo: 'Valoración alta', fechaInicio: future(12), fechaFin: future(12) });
    await Resena.create([
      { usuario: usuarioId, referenciaId: baja._id, tipoReferencia: 'Evento', puntuacion: 2, comentario: 'Aceptable' },
      { usuario: usuarioId, referenciaId: alta._id, tipoReferencia: 'Evento', puntuacion: 5, comentario: 'Excelente' }
    ]);

    const res = await request(app).get('/api/eventos').query({ orden: 'valoracion' });

    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ titulo: 'Valoración alta', promedioValoracion: 5, cantidadResenas: 1 });
    expect(res.body[1]).toMatchObject({ titulo: 'Valoración baja', promedioValoracion: 2, cantidadResenas: 1 });
  });
});

describe('GET /api/eventos/:id', () => {
  it('devuelve el detalle aprobado con el lugar y oculta los pendientes', async () => {
    const lugar = await Lugar.create({
      nombre: 'Auditorio',
      descripcion: 'Sala de conciertos',
      etiquetaVisual: 'rojo',
      categorias: ['Cultura']
    });
    const aprobado = await crearEvento({ titulo: 'Concierto', lugarReferencia: lugar._id });
    const pendiente = await crearEvento({ estado: 'pendiente' });

    const detalle = await request(app).get(`/api/eventos/${aprobado.id}`);
    const oculto = await request(app).get(`/api/eventos/${pendiente.id}`);
    const invalido = await request(app).get('/api/eventos/no-es-un-id');

    expect(detalle.status).toBe(200);
    expect(detalle.body.lugarReferencia).toMatchObject({ nombre: 'Auditorio' });
    expect(oculto.status).toBe(404);
    expect(invalido.status).toBe(400);
  });
});

describe('POST /api/eventos', () => {
  const nuevoEvento = {
    titulo: 'Festival local',
    tipo: 'festividad',
    fechaInicio: future(20),
    fechaFin: future(20)
  };

  it('requiere autenticación y deja la propuesta de un usuario pendiente', async () => {
    const sinToken = await request(app).post('/api/eventos').send(nuevoEvento);
    const propuesta = await request(app).post('/api/eventos').set(auth(token)).send({
      ...nuevoEvento,
      estado: 'aprobado'
    });

    expect(sinToken.status).toBe(401);
    expect(propuesta.status).toBe(201);
    expect(propuesta.body.evento).toMatchObject({ estado: 'pendiente', creadoPor: usuarioId });
    expect(propuesta.body.message).toContain('Quedará visible');
  });

  it('permite al administrador publicar directamente', async () => {
    const res = await request(app).post('/api/eventos').set(auth(tokenAdmin)).send(nuevoEvento);

    expect(res.status).toBe(201);
    expect(res.body.evento.estado).toBe('aprobado');
    expect(res.body.message).toBe('Evento publicado con éxito.');
  });
});

describe('Moderación de eventos', () => {
  it('restringe la lista de pendientes a administradores', async () => {
    await crearEvento({ estado: 'pendiente' });

    expect((await request(app).get('/api/eventos/pendientes')).status).toBe(401);
    expect((await request(app).get('/api/eventos/pendientes').set(auth(token))).status).toBe(403);
    const admin = await request(app).get('/api/eventos/pendientes').set(auth(tokenAdmin));

    expect(admin.status).toBe(200);
    expect(admin.body).toHaveLength(1);
    expect(admin.body[0].estado).toBe('pendiente');
  });

  it('valida el estado antes de aprobar un evento', async () => {
    const evento = await crearEvento({ estado: 'pendiente' });
    const prohibido = await request(app).patch(`/api/eventos/${evento.id}/estado`)
      .set(auth(token)).send({ estado: 'aprobado' });
    const invalido = await request(app).patch(`/api/eventos/${evento.id}/estado`)
      .set(auth(tokenAdmin)).send({ estado: 'pendiente' });
    const aprobado = await request(app).patch(`/api/eventos/${evento.id}/estado`)
      .set(auth(tokenAdmin)).send({ estado: 'aprobado' });

    expect(prohibido.status).toBe(403);
    expect(invalido.status).toBe(400);
    expect(aprobado.status).toBe(200);
    expect(aprobado.body.evento.estado).toBe('aprobado');
    expect((await Evento.findById(evento.id))?.estado).toBe('aprobado');
  });
});

describe('GET /api/eventos/:id/similares y /recomendados', () => {
  it('prioriza eventos similares y recomienda eventos afines al perfil', async () => {
    const lugar = await Lugar.create({
      nombre: 'Centro Cultural',
      descripcion: 'Espacio cultural',
      etiquetaVisual: 'rojo',
      categorias: ['Cultura']
    });
    const actual = await crearEvento({ titulo: 'Obra actual', fechaInicio: future(5), fechaFin: future(5), lugarReferencia: lugar._id });
    const afin = await crearEvento({ titulo: 'Obra cultural', lugarReferencia: lugar._id });
    const ajeno = await crearEvento({ titulo: 'Partido', tipo: 'evento deportivo' });
    await Resena.create({
      usuario: usuarioId,
      referenciaId: afin._id,
      tipoReferencia: 'Evento',
      puntuacion: 5,
      comentario: 'Muy bueno'
    });

    const similares = await request(app).get(`/api/eventos/${actual.id}/similares`);
    const sinToken = await request(app).get('/api/eventos/recomendados');
    const recomendados = await request(app).get('/api/eventos/recomendados').set(auth(token));

    expect(similares.status).toBe(200);
    expect(similares.body.map((evento: { _id: string }) => evento._id)).toContain(String(afin._id));
    expect(similares.body.map((evento: { _id: string }) => evento._id)).not.toContain(String(actual._id));
    expect(sinToken.status).toBe(401);
    expect(recomendados.status).toBe(200);
    expect(recomendados.body[0]).toMatchObject({ titulo: 'Obra cultural', afinidad: 100 });
    expect(recomendados.body.map((evento: { _id: string }) => evento._id)).toContain(String(ajeno._id));
  });
});

describe('SCRUM-106: algoritmo de eventos', () => {
  const relativo = (dias: number) => new Date(Date.now() + dias * 86_400_000);

  it('por defecto muestra primero los vigentes (del más cercano) y después los pasados (del más reciente)', async () => {
    await crearEvento({ titulo: 'Pasado antiguo', fechaInicio: relativo(-30), fechaFin: relativo(-29) });
    await crearEvento({ titulo: 'Próximo lejano', fechaInicio: relativo(20), fechaFin: relativo(20) });
    await crearEvento({ titulo: 'Pasado reciente', fechaInicio: relativo(-3), fechaFin: relativo(-2) });
    await crearEvento({ titulo: 'En curso', fechaInicio: relativo(-1), fechaFin: relativo(2) });
    await crearEvento({ titulo: 'Próximo cercano', fechaInicio: relativo(1), fechaFin: relativo(1) });

    const res = await request(app).get('/api/eventos');

    expect(res.status).toBe(200);
    expect(res.body.map((e: { titulo: string }) => e.titulo)).toEqual([
      'En curso',
      'Próximo cercano',
      'Próximo lejano',
      'Pasado reciente',
      'Pasado antiguo'
    ]);
    expect(res.body[0]).not.toHaveProperty('_pasado');
    expect(res.body[0]).not.toHaveProperty('_ordenFecha');
  });

  it('busca sin distinguir tildes en título, descripción y lugar', async () => {
    const lugar = await Lugar.create({ nombre: 'Auditorio Adán Martín', descripcion: 'x', etiquetaVisual: 'rojo' });
    await crearEvento({ titulo: 'Gala de la Música' });
    await crearEvento({ titulo: 'Concierto', descripcion: 'Recital de piano clásico' });
    await crearEvento({ titulo: 'Ópera', lugarReferencia: lugar._id });
    await crearEvento({ titulo: 'Otra cosa' });

    const musica = await request(app).get('/api/eventos').query({ texto: 'musica' });
    const clasico = await request(app).get('/api/eventos').query({ texto: 'CLASICO' });
    const adan = await request(app).get('/api/eventos').query({ texto: 'adan martin' });

    expect(musica.body.map((e: { titulo: string }) => e.titulo)).toEqual(['Gala de la Música']);
    expect(clasico.body.map((e: { titulo: string }) => e.titulo)).toEqual(['Concierto']);
    expect(adan.body[0]).toMatchObject({ titulo: 'Ópera', lugarReferencia: { nombre: 'Auditorio Adán Martín' } });
  });

  it('"americas" encuentra eventos por título o por el lugar "Las Américas"', async () => {
    const playa = await Lugar.create({ nombre: 'Playa de Las Américas (La Izquierda)', descripcion: 'x', etiquetaVisual: 'rojo' });
    await crearEvento({ titulo: 'Spring Surfest Las Américas Pro 2026', tipo: 'evento deportivo' });
    await crearEvento({ titulo: 'Campeonato de bodyboard', tipo: 'evento deportivo', lugarReferencia: playa._id });
    await Evento.collection.insertOne({
      titulo: 'Concierto en Las Américas'.normalize('NFD'),
      fechaInicio: future(12),
      fechaFin: future(12),
      estado: 'aprobado'
    });
    await crearEvento({ titulo: 'Otra cosa' });

    const res = await request(app).get('/api/eventos').query({ texto: 'americas' });

    expect(res.status).toBe(200);
    expect(res.body.map((e: { titulo: string }) => e.titulo.normalize('NFC')).sort()).toEqual([
      'Campeonato de bodyboard',
      'Concierto en Las Américas',
      'Spring Surfest Las Américas Pro 2026'
    ]);
  });

  it('resuelve lugarReferencia guardado como string y tolera referencias rotas', async () => {
    const lugar = await Lugar.create({ nombre: 'Plaza del Adelantado', descripcion: 'x', etiquetaVisual: 'turquesa' });
    await Evento.collection.insertOne({
      titulo: 'Referencia string',
      tipo: 'evento local',
      fechaInicio: future(10),
      fechaFin: future(10),
      estado: 'aprobado',
      lugarReferencia: String(lugar._id)
    });
    await Evento.collection.insertOne({
      titulo: 'Referencia rota',
      fechaInicio: future(11),
      fechaFin: future(11),
      estado: 'aprobado',
      lugarReferencia: 'no-es-un-id'
    });

    const res = await request(app).get('/api/eventos');

    expect(res.status).toBe(200);
    expect(res.body.find((e: { titulo: string }) => e.titulo === 'Referencia string').lugarReferencia)
      .toMatchObject({ nombre: 'Plaza del Adelantado' });
    expect(res.body.find((e: { titulo: string }) => e.titulo === 'Referencia rota').lugarReferencia).toBeNull();
  });

  it('periodo=proximos incluye los eventos en curso y excluye los terminados', async () => {
    await crearEvento({ titulo: 'Terminado', fechaInicio: relativo(-5), fechaFin: relativo(-4) });
    await crearEvento({ titulo: 'En curso', fechaInicio: relativo(-1), fechaFin: relativo(1) });

    const res = await request(app).get('/api/eventos').query({ periodo: 'proximos' });

    expect(res.body.map((e: { titulo: string }) => e.titulo)).toEqual(['En curso']);
  });

  it('recomienda por el tipo del evento aunque no tenga lugar y excluye los pasados', async () => {
    await crearEvento({ titulo: 'Teatro sin lugar', fechaInicio: relativo(2), fechaFin: relativo(2) });
    await crearEvento({ titulo: 'Partido', tipo: 'evento deportivo', fechaInicio: relativo(1), fechaFin: relativo(1) });
    await crearEvento({ titulo: 'Teatro pasado', fechaInicio: relativo(-3), fechaFin: relativo(-2) });

    const res = await request(app).get('/api/eventos/recomendados').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { titulo: string }) => e.titulo)).toEqual(['Teatro sin lugar', 'Partido']);
    expect(res.body[0]).toMatchObject({ afinidad: 88, coincidencias: 1, lugarReferencia: null });
    expect(res.body[0]).not.toHaveProperty('lugarInfo');
  });

  it('en similares prioriza la misma zona frente a eventos sin relación', async () => {
    const [teatro, plaza, playa] = await Lugar.create([
      { nombre: 'Teatro Leal', descripcion: 'x', etiquetaVisual: 'rojo', zona: 'Norte' },
      { nombre: 'Plaza de la Catedral', descripcion: 'x', etiquetaVisual: 'rojo', zona: 'Norte' },
      { nombre: 'Playa del Duque', descripcion: 'x', etiquetaVisual: 'rojo', zona: 'Sur' }
    ]);
    const actual = await crearEvento({ titulo: 'Base', tipo: 'gastronomía', lugarReferencia: teatro!._id, fechaInicio: future(1), fechaFin: future(1) });
    await crearEvento({ titulo: 'Sur', tipo: 'evento deportivo', lugarReferencia: playa!._id, fechaInicio: future(25), fechaFin: future(25) });
    await crearEvento({ titulo: 'Norte', tipo: 'evento deportivo', lugarReferencia: plaza!._id, fechaInicio: future(25), fechaFin: future(25) });

    const res = await request(app).get(`/api/eventos/${actual.id}/similares`);

    expect(res.status).toBe(200);
    expect(res.body.map((e: { titulo: string }) => e.titulo)).toEqual(['Norte', 'Sur']);
    expect(res.body[0]).toMatchObject({ lugarReferencia: { nombre: 'Plaza de la Catedral' } });
    expect(res.body[0].relevancia).toBeGreaterThan(res.body[1].relevancia);
  });
});
