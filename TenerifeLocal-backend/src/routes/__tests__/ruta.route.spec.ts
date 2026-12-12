import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { rutaRouter } from '../ruta.route';
import { reloj } from '../../services/ruta.service';
import { Usuario } from '../../models/usuario.model';
import { Lugar } from '../../models/lugar.model';
import { Evento } from '../../models/evento.model';
import { Ruta } from '../../models/ruta.model';

// Mismo secreto que usa auth.middleware.ts
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

const app = express();
app.use(express.json());
app.use('/api/rutas', rutaRouter);

let mongo: MongoMemoryServer;
let usuarioId: string;
let token: string;
let tokenOtro: string;

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

// Se fija "hoy" (jueves 4 de diciembre de 2026, 12:00 en Canarias) para que las fechas de
// los tests no caduquen al bloquear las fechas pasadas (SCRUM-119)
const AHORA_TESTS = new Date('2026-12-04T12:00:00.000Z');
const relojOriginal = reloj.ahora;

beforeAll(async () => {
  reloj.ahora = () => AHORA_TESTS;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  reloj.ahora = relojOriginal;
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  // Reloj fijo antes del 2026-12-07 para que los tests no caduquen al pasar los días
  vi.spyOn(reloj, 'ahora').mockReturnValue(new Date('2026-12-04T12:00:00Z'));

  await Promise.all([Usuario.deleteMany({}), Lugar.deleteMany({}), Evento.deleteMany({}), Ruta.deleteMany({})]);

  const usuario = await Usuario.create({
    nombre: 'Viajera',
    email: 'viajera@test.com',
    password: 'secreto123',
    perfilViajero: { gustos: ['Playa', 'Cultura'], presupuesto: 'medio', nivelMovilidad: 'estandar' }
  });
  const otro = await Usuario.create({ nombre: 'Otro', email: 'otro@test.com', password: 'secreto123' });
  usuarioId = String(usuario._id);
  token = jwt.sign({ id: usuarioId, rol: 'user' }, JWT_SECRET);
  tokenOtro = jwt.sign({ id: String(otro._id), rol: 'user' }, JWT_SECRET);

  const auditorio = await Lugar.create({
    nombre: 'Auditorio de Tenerife', descripcion: 'Icono arquitectónico', etiquetaVisual: 'rojo',
    categorias: ['Cultura'], estado: 'aprobado'
  });
  await Lugar.create([
    { nombre: 'Playa de Benijo', descripcion: 'Playa salvaje', etiquetaVisual: 'turquesa', categorias: ['Playa', 'Monumentos y Naturaleza'], estado: 'aprobado' },
    { nombre: 'Playa de las Teresitas', descripcion: 'Arena dorada', etiquetaVisual: 'rojo', categorias: ['Playa', 'Relax'], estado: 'aprobado', datosLogisticos: { tiempoEstimadoVisita: 120 } },
    { nombre: 'La Laguna', descripcion: 'Casco histórico', etiquetaVisual: 'rojo', categorias: ['Cultura', 'Monumentos y Naturaleza'] }, // sin estado: válido
    { nombre: 'Museo de la Naturaleza', descripcion: 'Museo', etiquetaVisual: 'turquesa', categorias: ['Cultura'], estado: 'aprobado', datosLogisticos: { horarioApertura: '10:00', horarioCierre: '18:00' } },
    { nombre: 'Guachinche Casa Pepe', descripcion: 'Comida casera', etiquetaVisual: 'turquesa', categorias: ['Gastronomía'], estado: 'aprobado' },
    { nombre: 'Lugar pendiente', descripcion: 'No moderado', etiquetaVisual: 'rojo', categorias: ['Playa'], estado: 'pendiente' }
  ]);
  await Evento.create([
    { titulo: 'Concierto en el Auditorio', tipo: 'actividad cultural', fechaInicio: new Date('2026-12-07T20:00:00Z'), fechaFin: new Date('2026-12-07T22:00:00Z'), lugarReferencia: auditorio._id, estado: 'aprobado' },
    { titulo: 'Evento pendiente', tipo: 'evento local', fechaInicio: new Date('2026-12-08T20:00:00Z'), fechaFin: new Date('2026-12-08T22:00:00Z'), estado: 'pendiente' },
    { titulo: 'Fuera de fechas', tipo: 'festividad', fechaInicio: new Date('2027-01-05T18:00:00Z'), fechaFin: new Date('2027-01-05T21:00:00Z'), estado: 'aprobado' }
  ]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const generar = (body: object, t = token) =>
  request(app).post('/api/rutas/generar').set(auth(t)).send(body);

describe('POST /api/rutas/generar', () => {
  it('devuelve 401 sin token', async () => {
    const res = await request(app).post('/api/rutas/generar').send({ fechaInicio: '2026-12-07', fechaFin: '2026-12-08' });
    expect(res.status).toBe(401);
  });

  it('valida las fechas (400)', async () => {
    expect((await generar({})).status).toBe(400);
    expect((await generar({ fechaInicio: 'xx', fechaFin: '2026-12-08' })).status).toBe(400);
    expect((await generar({ fechaInicio: '2026-12-08', fechaFin: '2026-12-07' })).status).toBe(400);
    expect((await generar({ fechaInicio: '2026-12-01', fechaFin: '2026-12-20' })).status).toBe(400);
    expect((await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-08', gustos: 'Playa' })).status).toBe(400);
  });

  it('rechaza gustos si no se envían como array', async () => {
    const res = await generar({
      fechaInicio: '2026-12-07',
      fechaFin: '2026-12-07',
      gustos: { categoria: 'Playa' }
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('El campo gustos debe ser un array de textos.');
    expect(await Ruta.countDocuments()).toBe(0);
  });

  it('genera y guarda la ruta (201) usando los gustos del perfil', async () => {
    const res = await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-08', titulo: 'Puente de diciembre' });

    expect(res.status).toBe(201);
    expect(res.body._id).toBeDefined();
    expect(res.body.usuario).toBe(usuarioId);
    expect(res.body.titulo).toBe('Puente de diciembre');
    expect(res.body.gustosAplicados).toEqual(['Playa', 'Cultura']);
    expect(res.body.dias).toHaveLength(2);
    expect(res.body.dias[0]).toMatchObject({ diaNumero: 1, fecha: '2026-12-07T12:00:00.000Z' });

    const actividades = res.body.dias.flatMap((d: any) => d.actividades);
    const titulos = actividades.map((a: any) => a.titulo);

    // Evento aprobado del día, en su hora real
    expect(actividades.find((a: any) => a.tipo === 'evento')).toMatchObject({
      titulo: 'Concierto en el Auditorio', horaInicio: '20:00', horaFin: '22:00', ubicacion: 'Auditorio de Tenerife'
    });
    // Se ignoran lugares/eventos no aprobados y eventos fuera de fechas
    expect(titulos).not.toContain('Lugar pendiente');
    expect(titulos).not.toContain('Evento pendiente');
    expect(titulos).not.toContain('Fuera de fechas');
    // Comida en el restaurante de la BD
    expect(actividades.filter((a: any) => a.tipo === 'comida').map((a: any) => a.titulo)).toContain('Guachinche Casa Pepe');
    // Sin lugares repetidos
    const refs = actividades.map((a: any) => a.referenciaId).filter(Boolean);
    expect(new Set(refs).size).toBe(refs.length);

    expect(await Ruta.countDocuments({ usuario: usuarioId })).toBe(1);
  });

  it('normaliza el título proporcionado y usa títulos predeterminados para títulos vacíos', async () => {
    const tituloNormalizado = await generar({
      fechaInicio: '2026-12-07',
      fechaFin: '2026-12-07',
      titulo: '  Escapada  '
    });
    const tituloUnDia = await generar({
      fechaInicio: '2026-12-07',
      fechaFin: '2026-12-07',
      titulo: '   '
    });
    const tituloVariosDias = await generar({
      fechaInicio: '2026-12-07',
      fechaFin: '2026-12-08'
    });

    expect(tituloNormalizado.body.titulo).toBe('Escapada');
    expect(tituloUnDia.body.titulo).toBe('Ruta por Tenerife (2026-12-07)');
    expect(tituloVariosDias.body.titulo).toBe('Ruta por Tenerife (2026-12-07 → 2026-12-08)');
  });

  it('no modifica los gustos guardados del usuario al sobreescribirlos en el body', async () => {
    const res = await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-07', gustos: ['Gastronomía'] });
    expect(res.status).toBe(201);
    expect(res.body.gustosAplicados).toEqual(['Gastronomía']);

    const usuario = await Usuario.findById(usuarioId).lean();
    expect(usuario?.perfilViajero?.gustos).toEqual(['Playa', 'Cultura']);
  });

  it('con guardar: false devuelve una vista previa (200) sin persistirla', async () => {
    const res = await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-07', guardar: false });
    expect(res.status).toBe(200);
    expect(res.body._id).toBeUndefined();
    expect(res.body.dias).toHaveLength(1);
    expect(await Ruta.countDocuments()).toBe(0);
  });

  it('devuelve 404 si el usuario del token ya no existe', async () => {
    const fantasma = jwt.sign({ id: new mongoose.Types.ObjectId().toString(), rol: 'user' }, JWT_SECRET);
    const res = await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-07' }, fantasma);
    expect(res.status).toBe(404);
  });
});

describe('GET /api/rutas y GET /api/rutas/:id', () => {
  it('devuelve 401 sin token', async () => {
    expect((await request(app).get('/api/rutas')).status).toBe(401);
  });

  it('devuelve una lista vacía si el usuario todavía no tiene rutas', async () => {
    const res = await request(app).get('/api/rutas').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('lista solo las rutas del usuario, más recientes primero', async () => {
    await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-07', titulo: 'Primera' });
    await generar({ fechaInicio: '2026-12-10', fechaFin: '2026-12-11', titulo: 'Segunda' });
    await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-07', titulo: 'De otro' }, tokenOtro);

    const res = await request(app).get('/api/rutas').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.map((r: any) => r.titulo)).toEqual(['Segunda', 'Primera']);
  });

  it('devuelve el detalle propio (200), 403 si es de otro, 404 si no existe y 400 si el id no es válido', async () => {
    const creada = await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-07' });
    const id = creada.body._id;

    const propia = await request(app).get(`/api/rutas/${id}`).set(auth(token));
    expect(propia.status).toBe(200);
    expect(propia.body._id).toBe(id);

    expect((await request(app).get(`/api/rutas/${id}`).set(auth(tokenOtro))).status).toBe(403);
    expect((await request(app).get(`/api/rutas/${new mongoose.Types.ObjectId()}`).set(auth(token))).status).toBe(404);
    expect((await request(app).get('/api/rutas/no-es-un-id').set(auth(token))).status).toBe(400);
  });
});

describe('DELETE /api/rutas/:id', () => {
  it('devuelve 401 sin token', async () => {
    expect((await request(app).delete(`/api/rutas/${new mongoose.Types.ObjectId()}`)).status).toBe(401);
  });

  it('devuelve 400 si el identificador que se quiere borrar no es válido', async () => {
    const res = await request(app).delete('/api/rutas/no-es-un-id').set(auth(token));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('El identificador de la ruta no es válido');
    expect(await Ruta.countDocuments()).toBe(0);
  });

  it('no permite borrar rutas de otro usuario (403)', async () => {
    const creada = await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-07' });
    const res = await request(app).delete(`/api/rutas/${creada.body._id}`).set(auth(tokenOtro));
    expect(res.status).toBe(403);
    expect(await Ruta.countDocuments()).toBe(1);
  });

  it('borra una ruta propia (200) y después responde 404', async () => {
    const creada = await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-07' });
    const id = creada.body._id;

    const res = await request(app).delete(`/api/rutas/${id}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ message: 'Ruta eliminada correctamente', id });
    expect(await Ruta.countDocuments()).toBe(0);

    expect((await request(app).delete(`/api/rutas/${id}`).set(auth(token))).status).toBe(404);
  });
});

describe('POST /api/rutas/generar · fechas pasadas y días vacíos (SCRUM-119)', () => {
  afterEach(() => {
    reloj.ahora = () => AHORA_TESTS;
  });

  it('rechaza fechas de inicio anteriores a hoy (hora de Canarias) con un mensaje claro', async () => {
    const res = await generar({ fechaInicio: '2026-12-03', fechaFin: '2026-12-05' });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('anterior a hoy (2026-12-04)');
    expect(await Ruta.countDocuments()).toBe(0);
  });

  it('permite empezar hoy y no programa nada antes de ahora + 30 min', async () => {
    const res = await generar({ fechaInicio: '2026-12-04', fechaFin: '2026-12-04' });
    expect(res.status).toBe(201);
    const inicios = res.body.dias[0].actividades.map((a: any) => a.horaInicio);
    expect(inicios.length).toBeGreaterThan(0);
    expect(inicios.every((h: string) => h >= '12:30')).toBe(true);
  });

  it('no permite empezar hoy cuando ya es demasiado tarde', async () => {
    reloj.ahora = () => new Date('2026-12-04T20:30:00.000Z');
    const hoy = await generar({ fechaInicio: '2026-12-04', fechaFin: '2026-12-05' });
    const manana = await generar({ fechaInicio: '2026-12-05', fechaFin: '2026-12-05' });
    expect(hoy.status).toBe(400);
    expect(hoy.body.message).toContain('a partir de mañana');
    expect(manana.status).toBe(201);
  });

  it('usa el día de Canarias y no el UTC del servidor (sin desfase en verano)', async () => {
    // 23:30 UTC del 10 de julio = 00:30 del 11 de julio en Canarias
    reloj.ahora = () => new Date('2027-07-10T23:30:00.000Z');
    expect((await generar({ fechaInicio: '2027-07-10', fechaFin: '2027-07-10' })).status).toBe(400);
    expect((await generar({ fechaInicio: '2027-07-11', fechaFin: '2027-07-11', guardar: false })).status).toBe(200);
  });

  it('ninguna jornada guardada queda vacía aunque haya más días que lugares', async () => {
    const res = await generar({ fechaInicio: '2026-12-07', fechaFin: '2026-12-13' });
    expect(res.status).toBe(201);
    expect(res.body.dias).toHaveLength(7);
    for (const dia of res.body.dias) expect(dia.actividades.length).toBeGreaterThan(0);
  });
});

describe('GET /api/rutas/trafico', () => {
  const trafico = (query: string, t: string | null = token) => {
    const req = request(app).get(`/api/rutas/trafico${query}`);
    return t ? req.set(auth(t)) : req;
  };

  it('devuelve 401 sin token', async () => {
    expect((await trafico('?fechaInicio=2026-12-07&fechaFin=2026-12-08', null)).status).toBe(401);
  });

  it('valida las fechas igual que la generación (400)', async () => {
    expect((await trafico('')).status).toBe(400);
    expect((await trafico('?fechaInicio=2026-12-03&fechaFin=2026-12-05')).body.message).toContain('anterior a hoy');
    expect((await trafico('?fechaInicio=2026-12-07&fechaFin=2027-01-30')).status).toBe(400);
  });

  it('devuelve la previsión estimada de cada día, marcada como estimación', async () => {
    const res = await trafico('?fechaInicio=2026-12-12&fechaFin=2026-12-14');
    expect(res.status).toBe(200);
    expect(res.body.fuente.tipo).toBe('estimacion');
    expect(res.body.dias.map((d: any) => [d.fecha, d.tipoDia])).toEqual([
      ['2026-12-12', 'sabado'],
      ['2026-12-13', 'festivo'],
      ['2026-12-14', 'laborable']
    ]);
    const lunes = res.body.dias[2];
    expect(lunes.nivel).toBe('denso');
    expect(lunes.franjas[0]).toMatchObject({ horaInicio: '07:00', nivel: expect.any(String), motivo: expect.any(String) });
  });

  it('no confunde /trafico con el id de una ruta', async () => {
    const res = await trafico('?fechaInicio=2026-12-07&fechaFin=2026-12-07');
    expect(res.status).toBe(200);
    expect(res.body.message).toBeUndefined();
  });
});

describe('POST /api/rutas/generar · tráfico estimado', () => {
  it('guarda el resumen de tráfico de cada día cuando se conoce la zona', async () => {
    await Lugar.create({
      nombre: 'Mirador de Chipeque', descripcion: 'Vistas', etiquetaVisual: 'turquesa',
      categorias: ['Montaña'], zona: 'Teide', estado: 'aprobado'
    });
    // Domingo: el Teide se carga a media mañana
    const res = await generar({ fechaInicio: '2026-12-13', fechaFin: '2026-12-13', gustos: ['Montaña'] });
    expect(res.status).toBe(201);
    const [dia] = res.body.dias;
    expect(dia.zona).toBe('Teide');
    expect(dia.trafico).toMatchObject({ nivel: 'denso', aviso: expect.stringMatching(/Teide/) });

    const guardada = await Ruta.findById(res.body._id).lean();
    expect(guardada!.dias[0]!.trafico?.nivel).toBe('denso');
  });
});
