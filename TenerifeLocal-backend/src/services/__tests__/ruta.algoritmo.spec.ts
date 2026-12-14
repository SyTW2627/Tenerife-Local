import { describe, it, expect } from 'vitest';
import {
  validarFechasRuta,
  hoyLocal,
  generarItinerario,
  seleccionarEventosDia,
  sanearLugares,
  sanearEventos,
  diasVacios,
  esParadaReal,
  categoriaPrincipal,
  horaAMinutos,
  ULTIMA_HORA_INICIO_HOY,
  MAX_DESVIO_COMIDA_KM,
  desvioComidaKm,
  minutosTrayecto,
  valoracionNormalizada,
  inicioMananaConTrafico,
  resumirTraficoDia,
  type LugarCandidato,
  type EventoCandidato,
  type PerfilRuta,
  type DiaPlan,
  type ActividadPlan
} from '../ruta.service';

/* Tests de SCRUM-119 (fechas pasadas y días vacíos) y SCRUM-102 (algoritmo de rutas). */

let contador = 0;
function lugar(parcial: Partial<LugarCandidato> = {}): LugarCandidato {
  contador++;
  return {
    id: `l${contador}`,
    nombre: `Lugar ${contador}`,
    etiquetaVisual: 'rojo',
    categorias: [],
    promedioValoracion: 0,
    cantidadResenas: 0,
    ...parcial
  };
}

function evento(parcial: Partial<EventoCandidato> & { fechaInicio: Date; fechaFin: Date }): EventoCandidato {
  contador++;
  return { id: `e${contador}`, titulo: `Evento ${contador}`, ...parcial };
}

const perfil = (gustos: string[] = [], extra: Partial<PerfilRuta> = {}): PerfilRuta => ({ gustos, ...extra });
const aMin = (hora: string) => horaAMinutos(hora) as number;
const reales = (dia: DiaPlan) => dia.actividades.filter(esParadaReal);
const lugaresDe = (dia: DiaPlan) => dia.actividades.filter((a: ActividadPlan) => a.tipo === 'lugar');

function sinSolapes(actividades: ActividadPlan[]): boolean {
  return actividades.every((a, i) => i === 0 || aMin(a.horaInicio) >= aMin(actividades[i - 1]!.horaFin));
}

// Jueves 4 de diciembre de 2026 a las 12:00 en Canarias (UTC+0 en invierno)
const MEDIODIA = new Date('2026-12-04T12:00:00.000Z');

// ------------------------------------------------------------------ SCRUM-119

describe('SCRUM-119 · validación de fechas pasadas', () => {
  it('rechaza una fecha de inicio anterior a hoy e indica qué día es hoy', () => {
    const r = validarFechasRuta('2026-12-03', '2026-12-05', { ahora: MEDIODIA });
    expect(r).toEqual({ ok: false, error: 'La fecha de inicio no puede ser anterior a hoy (2026-12-04).' });
  });

  it('permite empezar hoy si aún queda día, y rechaza hoy cuando ya es tarde', () => {
    expect(validarFechasRuta('2026-12-04', '2026-12-05', { ahora: MEDIODIA }).ok).toBe(true);
    const tarde = new Date(`2026-12-04T${String(ULTIMA_HORA_INICIO_HOY / 60).padStart(2, '0')}:00:00.000Z`);
    const r = validarFechasRuta('2026-12-04', '2026-12-05', { ahora: tarde });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('a partir de mañana');
    expect(validarFechasRuta('2026-12-05', '2026-12-05', { ahora: tarde }).ok).toBe(true);
  });

  it('usa el día de Canarias, sin desfases con UTC (verano UTC+1)', () => {
    // 23:30 UTC del 10 de julio = 00:30 del 11 de julio en Canarias
    const ahora = new Date('2027-07-10T23:30:00.000Z');
    expect(hoyLocal(ahora)).toBe('2027-07-11');
    expect(validarFechasRuta('2027-07-10', '2027-07-12', { ahora }).ok).toBe(false);
    expect(validarFechasRuta('2027-07-11', '2027-07-12', { ahora }).ok).toBe(true);
    // Un ISO completo se interpreta también en hora de Canarias
    expect(validarFechasRuta('2027-07-10T23:30:00Z', '2027-07-11', { ahora }).ok).toBe(true);
  });

  it('sin "ahora" solo valida formato y rango (compatibilidad con datos históricos)', () => {
    expect(validarFechasRuta('2020-01-01', '2020-01-02').ok).toBe(true);
  });

  it('rechaza rangos absurdos sin recorrerlos día a día', () => {
    const r = validarFechasRuta('2026-12-05', '9999-12-31', { ahora: MEDIODIA });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('no puede superar');
  });

  it('sigue rechazando fechas inexistentes o fin anterior al inicio', () => {
    expect(validarFechasRuta('2026-02-30', '2026-03-01', { ahora: MEDIODIA }).ok).toBe(false);
    expect(validarFechasRuta('2026-12-09', '2026-12-07', { ahora: MEDIODIA }).ok).toBe(false);
  });
});

describe('SCRUM-119 · rutas que empiezan hoy', () => {
  it('ninguna parada empieza antes de ahora + 30 min', () => {
    const lugares = Array.from({ length: 6 }, () => lugar());
    const [hoy, manana] = generarItinerario({
      dias: ['2026-12-04', '2026-12-05'],
      lugares,
      eventos: [],
      perfil: perfil(),
      ahora: new Date('2026-12-04T15:10:00.000Z')
    });
    expect(hoy!.actividades.length).toBeGreaterThan(0);
    expect(hoy!.actividades.every(a => aMin(a.horaInicio) >= 15 * 60 + 45)).toBe(true);
    expect(sinSolapes(hoy!.actividades)).toBe(true);
    // El día siguiente se planifica completo
    expect(manana!.actividades[0]!.horaInicio).toBe('10:00');
  });

  it('a última hora y sin lugares, propone tiempo libre en lugar de dejar el día vacío', () => {
    const [hoy] = generarItinerario({
      dias: ['2026-12-04'],
      lugares: [],
      eventos: [],
      perfil: perfil(),
      ahora: new Date('2026-12-04T19:40:00.000Z')
    });
    expect(hoy!.actividades).toHaveLength(1);
    expect(hoy!.actividades[0]).toMatchObject({ tipo: 'comida', titulo: 'Cena en zona local / Tiempo libre' });
    expect(aMin(hoy!.actividades[0]!.horaInicio)).toBeGreaterThanOrEqual(20 * 60 + 15);
  });

  it('descarta eventos puntuales ya empezados y acota los que siguen en curso', () => {
    const empezado = evento({ fechaInicio: new Date('2026-12-04T11:00:00Z'), fechaFin: new Date('2026-12-04T13:00:00Z') });
    const feria = evento({ fechaInicio: new Date('2026-12-01T10:00:00Z'), fechaFin: new Date('2026-12-06T22:00:00Z') });
    const bloques = seleccionarEventosDia([empezado, feria], '2026-12-04', [], new Set(), 2, 12 * 60 + 30);
    expect(bloques.map(b => b.actividad.referenciaId)).toEqual([feria.id]);
    expect(aMin(bloques[0]!.actividad.horaInicio)).toBeGreaterThanOrEqual(12 * 60 + 30);
  });
});

describe('SCRUM-119 · sin días vacíos', () => {
  it('reparte los lugares para que cada día tenga al menos una parada real', () => {
    const lugares = [lugar(), lugar(), lugar()];
    const plan = generarItinerario({ dias: ['2026-12-07', '2026-12-08', '2026-12-09'], lugares, eventos: [], perfil: perfil() });
    expect(plan.map(d => reales(d).length)).toEqual([1, 1, 1]);
  });

  it('con movilidad alta no agota los lugares el primer día', () => {
    const lugares = Array.from({ length: 4 }, () => lugar());
    const plan = generarItinerario({
      dias: ['2026-12-07', '2026-12-08'],
      lugares,
      eventos: [],
      perfil: perfil([], { nivelMovilidad: 'alta' })
    });
    expect(plan.map(d => lugaresDe(d).length)).toEqual([2, 2]);
  });

  it('si la zona del día se queda sin lugares, toma una parada de la zona más cercana', () => {
    // 2 días y 2 lugares en zonas no vecinas entre sí: Anaga y Oeste
    const anaga = lugar({ zona: 'Anaga', categorias: ['Montaña'] });
    const oeste = lugar({ zona: 'Oeste', categorias: ['Playa'] });
    const plan = generarItinerario({ dias: ['2026-12-07', '2026-12-08'], lugares: [anaga, oeste], eventos: [], perfil: perfil() });
    expect(plan.every(d => reales(d).length === 1)).toBe(true);
  });

  it('sin datos devuelve días con contenido sugerido y nunca vacíos', () => {
    const plan = generarItinerario({ dias: ['2026-12-07', '2026-12-08', '2026-12-09'], lugares: [], eventos: [], perfil: perfil() });
    expect(diasVacios(plan)).toEqual([]);
  });
});

// ------------------------------------------------------------------ SCRUM-102

describe('SCRUM-102 · variedad y coherencia', () => {
  it('con interés parecido, alterna categorías en lugar de repetir la misma', () => {
    // Las playas puntúan algo más (4★ frente a 3,5★): sin control de variedad serían las 3 paradas
    const valoradas = { promedioValoracion: 4, cantidadResenas: 3 };
    const lugares = [
      lugar({ nombre: 'Playa A', categorias: ['Playa'], ...valoradas }),
      lugar({ nombre: 'Playa B', categorias: ['Playa'], ...valoradas }),
      lugar({ nombre: 'Playa C', categorias: ['Playa'], ...valoradas }),
      lugar({ nombre: 'Museo', categorias: ['Cultura'], promedioValoracion: 3.5, cantidadResenas: 3 }),
      lugar({ nombre: 'Mirador', categorias: ['Montaña'], promedioValoracion: 3.5, cantidadResenas: 3 })
    ];
    const [dia] = generarItinerario({ dias: ['2026-12-07'], lugares, eventos: [], perfil: perfil() });
    const ids = new Set(lugaresDe(dia!).map(a => a.referenciaId));
    const categorias = lugares.filter(l => ids.has(l.id)).map(categoriaPrincipal);
    expect(new Set(categorias).size).toBe(categorias.length);
  });

  it('respeta los gustos fuertes aunque se repita la categoría', () => {
    const playas = [1, 2, 3].map(n => lugar({ nombre: `Playa ${n}`, categorias: ['Playa'], promedioValoracion: 5, cantidadResenas: 3 }));
    const museo = lugar({ nombre: 'Museo', categorias: ['Cultura'] });
    const [dia] = generarItinerario({ dias: ['2026-12-07'], lugares: [...playas, museo], eventos: [], perfil: perfil(['Playa']) });
    expect(lugaresDe(dia!).map(a => a.titulo)).toEqual(['Playa 1', 'Playa 2', 'Playa 3']);
  });

  it('prefiere un evento puntual a una feria de varios días que se puede ver otro día', () => {
    const feria = evento({ titulo: 'Feria', fechaInicio: new Date('2026-12-05T10:00:00Z'), fechaFin: new Date('2026-12-10T22:00:00Z') });
    const concierto = evento({ titulo: 'Concierto', fechaInicio: new Date('2026-12-07T17:30:00Z'), fechaFin: new Date('2026-12-07T19:30:00Z') });
    const bloques = seleccionarEventosDia([feria, concierto], '2026-12-07', [], new Set(), 1);
    expect(bloques.map(b => b.actividad.titulo)).toEqual(['Concierto']);
  });

  it('elige para el día siguiente la zona más cercana cuando el interés es parecido', () => {
    const evAnaga = evento({
      titulo: 'Fiesta en La Laguna',
      fechaInicio: new Date('2026-12-07T18:00:00Z'),
      fechaFin: new Date('2026-12-07T20:00:00Z'),
      lugar: { nombre: 'Plaza', zona: 'Anaga' }
    });
    const lugares = [
      lugar({ zona: 'Anaga' }),
      // Sur va antes en la lista: solo la cercanía a Anaga (45 min frente a 60) hace ganar a Norte
      lugar({ zona: 'Sur' }),
      lugar({ zona: 'Norte' })
    ];
    const plan = generarItinerario({ dias: ['2026-12-07', '2026-12-08'], lugares, eventos: [evAnaga], perfil: perfil() });
    expect(plan.map(d => d.zona)).toEqual(['Anaga', 'Norte']);
  });

  it('prefiere una zona con restaurante real cuando las demás puntúan igual', () => {
    const lugares = [
      lugar({ zona: 'Sur' }),
      lugar({ zona: 'Teide' }),
      lugar({ nombre: 'Restaurante del Teide', zona: 'Teide', categorias: ['Gastronomía'] })
    ];
    const [dia] = generarItinerario({ dias: ['2026-12-07'], lugares, eventos: [], perfil: perfil() });
    expect(dia!.zona).toBe('Teide');
    expect(dia!.actividades.find(a => a.tipo === 'comida')?.titulo).toBe('Restaurante del Teide');
  });

  it('mantiene horarios ordenados, sin solapes ni repeticiones en una ruta larga', () => {
    const zonas = ['Norte', 'Sur', 'Anaga', 'Teide', 'Oeste'] as const;
    const categorias = ['Playa', 'Cultura', 'Montaña', 'Relax'];
    const lugares = Array.from({ length: 30 }, (_, i) =>
      lugar({ zona: zonas[i % zonas.length]!, categorias: [categorias[i % categorias.length]!], promedioValoracion: (i % 5) + 1, cantidadResenas: 2 })
    );
    const dias = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12'];
    const plan = generarItinerario({ dias, lugares, eventos: [], perfil: perfil(['Playa', 'Cultura']) });

    const refs = plan.flatMap(d => d.actividades).map(a => a.referenciaId).filter(Boolean);
    expect(new Set(refs).size).toBe(refs.length);
    for (const dia of plan) {
      expect(sinSolapes(dia.actividades)).toBe(true);
      expect(reales(dia).length).toBeGreaterThan(0);
    }
    // Las 5 zonas se recorren antes de repetir ninguna
    expect(new Set(plan.slice(0, 5).map(d => d.zona)).size).toBe(5);
  });
});

describe('SCRUM-102 · datos incompletos', () => {
  it('descarta lugares sin id o nombre y normaliza categorías, zona y valoración', () => {
    const limpios = sanearLugares([
      null,
      'texto',
      { id: 'a', nombre: '   ' },
      { id: '', nombre: 'Sin id' },
      { id: 'b', nombre: ' Mirador ', categorias: ['Montaña', 3, null, ''], zona: 'Marte', promedioValoracion: Number.NaN },
      { id: 'b', nombre: 'Duplicado' },
      { id: 'c', nombre: 'Sin categorías', categorias: null }
    ]);
    expect(limpios.map(l => l.nombre)).toEqual(['Mirador', 'Sin categorías']);
    expect(limpios[0]).toMatchObject({ categorias: ['Montaña'], zona: undefined, promedioValoracion: undefined });
    expect(limpios[1]!.categorias).toEqual([]);
  });

  it('descarta eventos sin título o fecha válida y trata la falta de fechaFin como evento puntual', () => {
    const limpios = sanearEventos([
      { id: 'x', titulo: 'Sin fecha', fechaInicio: 'no-es-fecha' },
      { id: 'y', titulo: '', fechaInicio: new Date('2026-12-07T18:00:00Z') },
      { id: 'z', titulo: 'Puntual', fechaInicio: '2026-12-07T18:00:00Z', fechaFin: null, lugar: { zona: 'Atlántida', categorias: null } },
      { id: 'w', titulo: 'Fin al revés', fechaInicio: '2026-12-07T18:00:00Z', fechaFin: '2026-12-06T18:00:00Z' }
    ]);
    expect(limpios.map(e => e.titulo)).toEqual(['Puntual', 'Fin al revés']);
    expect(limpios[0]!.fechaFin.getTime()).toBe(limpios[0]!.fechaInicio.getTime());
    expect(limpios[0]!.lugar).toMatchObject({ zona: undefined, categorias: [] });
    expect(limpios[1]!.fechaFin.getTime()).toBe(limpios[1]!.fechaInicio.getTime());
  });

  it('genera un itinerario válido con datos incompletos y perfil sin gustos', () => {
    const lugares = [
      lugar({ nombre: 'Completo', zona: 'Norte', categorias: ['Cultura'] }),
      { id: 'roto', nombre: undefined, categorias: undefined } as unknown as LugarCandidato,
      lugar({ nombre: 'Sin zona ni horario', categorias: undefined as unknown as string[], datosLogisticos: { horarioApertura: 'mañana', horarioCierre: undefined } })
    ];
    const eventos = [
      { id: 'sin-fin', titulo: 'Charla', fechaInicio: new Date('2026-12-07T18:00:00Z'), fechaFin: undefined } as unknown as EventoCandidato
    ];
    const plan = generarItinerario({
      dias: ['2026-12-07', '2026-12-08'],
      lugares,
      eventos,
      perfil: { gustos: undefined } as unknown as PerfilRuta
    });
    expect(plan).toHaveLength(2);
    expect(diasVacios(plan)).toEqual([]);
    const titulos = plan.flatMap(d => d.actividades).map(a => a.titulo);
    expect(titulos).toContain('Charla');
    expect(titulos.every(t => typeof t === 'string' && t.length > 0)).toBe(true);
  });

  it('sin eventos en las fechas ni restaurantes sigue generando jornadas completas', () => {
    const lugares = Array.from({ length: 6 }, (_, i) => lugar({ zona: i < 3 ? 'Sur' : 'Norte' }));
    const fueraDeFechas = evento({ fechaInicio: new Date('2027-03-01T18:00:00Z'), fechaFin: new Date('2027-03-01T20:00:00Z') });
    const plan = generarItinerario({ dias: ['2026-12-07', '2026-12-08'], lugares, eventos: [fueraDeFechas], perfil: perfil(['Playa']) });
    expect(plan.flatMap(d => d.actividades).some(a => a.tipo === 'evento')).toBe(false);
    expect(plan.every(d => lugaresDe(d).length === 3 && d.actividades.some(a => a.tipo === 'comida'))).toBe(true);
  });
});

// ------------------------------------------------ Comida, trayectos y tráfico

describe('Comida sin desvíos largos', () => {
  // Lunes 7 de diciembre de 2026 (laborable)
  const LUNES = '2026-12-07';
  const malpais = () => lugar({ nombre: 'Malpaís de Güímar', zona: 'Sur', categorias: ['Montaña'] });

  it('mide el desvío respecto al trayecto que se haría igualmente', () => {
    const a = { lat: 28.3, lng: -16.37 };
    const b = { lat: 28.12, lng: -16.73 };
    expect(desvioComidaKm(null, a, b)).toBeNull();
    expect(desvioComidaKm(a, null, null)).toBeNull();
    expect(desvioComidaKm(a, a, null)).toBe(0);
    // Un restaurante en mitad del camino apenas supone desvío
    const enMedio = { lat: 28.21, lng: -16.55 };
    expect(desvioComidaKm(enMedio, a, b)!).toBeLessThan(1);
    expect(desvioComidaKm(b, a, null)!).toBeGreaterThan(MAX_DESVIO_COMIDA_KM);
  });

  it('prefiere un restaurante cercano aunque otro lejano tenga mejor valoración', () => {
    const lejano = lugar({ nombre: 'Restaurante El Cine', zona: 'Sur', categorias: ['Gastronomía'], promedioValoracion: 5, cantidadResenas: 80 });
    const cercano = lugar({ nombre: 'Tasca del Puertito', direccion: 'El Puertito de Güímar', zona: 'Sur', categorias: ['Gastronomía'] });
    const [dia] = generarItinerario({ dias: [LUNES], lugares: [malpais(), lejano, cercano], eventos: [], perfil: perfil(['Gastronomía']) });
    const comida = dia!.actividades.find(a => a.tipo === 'comida');
    expect(comida?.referenciaId).toBe(cercano.id);
  });

  it('si el único restaurante obliga a un gran desvío, sugiere comer en la zona', () => {
    const lejano = lugar({ nombre: 'Restaurante El Cine', zona: 'Sur', categorias: ['Gastronomía'], promedioValoracion: 5, cantidadResenas: 80 });
    const [dia] = generarItinerario({ dias: [LUNES], lugares: [malpais(), lejano], eventos: [], perfil: perfil() });
    const comida = dia!.actividades.find(a => a.tipo === 'comida');
    expect(comida?.referenciaId).toBeUndefined();
    expect(comida?.titulo).toBe('Almuerzo en zona local / Tiempo libre');
  });

  it('con la mañana vacía, orienta la comida hacia donde irá la tarde', () => {
    // El lugar abre por la tarde: la mañana queda vacía y la tarde será en Adeje
    const adeje = lugar({
      nombre: 'Casco Histórico de Adeje', zona: 'Sur', categorias: ['Cultura'],
      datosLogisticos: { horarioApertura: '16:00', horarioCierre: '20:00' }
    });
    const enGuimar = lugar({ nombre: 'Tasca del Puertito', direccion: 'El Puertito de Güímar', zona: 'Sur', categorias: ['Gastronomía'], promedioValoracion: 5, cantidadResenas: 50 });
    const enAdeje = lugar({ nombre: 'Restaurante La Caleta de Adeje', zona: 'Sur', categorias: ['Gastronomía'] });
    const [dia] = generarItinerario({ dias: [LUNES], lugares: [adeje, enGuimar, enAdeje], eventos: [], perfil: perfil() });
    expect(dia!.actividades.find(a => a.tipo === 'comida')?.referenciaId).toBe(enAdeje.id);
  });
});

describe('Tiempos de desplazamiento realistas', () => {
  const guimar = { zona: 'Sur' as const, coordenadas: { lat: 28.2992, lng: -16.373 } };
  const adeje = { zona: 'Sur' as const, coordenadas: { lat: 28.1225, lng: -16.7258 } };

  it('dentro de una misma zona tiene en cuenta la distancia real', () => {
    expect(minutosTrayecto(guimar, adeje, 30)).toBeGreaterThan(60);
    expect(minutosTrayecto(guimar, guimar, 30)).toBe(30);
    expect(minutosTrayecto(guimar, guimar, 0)).toBe(0);
    // Sin coordenadas ni zonas distintas solo se aplica el margen mínimo
    expect(minutosTrayecto({ zona: 'Sur' }, { zona: 'Sur' }, 30)).toBe(30);
    expect(minutosTrayecto({ zona: 'Anaga' }, { zona: 'Teide' }, 30)).toBe(75);
  });

  it('suma el tráfico estimado según el día y la hora de salida', () => {
    const libre = minutosTrayecto(guimar, adeje, 30, '2026-12-09', 11 * 60);
    const punta = minutosTrayecto(guimar, adeje, 30, '2026-12-09', 8 * 60);
    expect(punta).toBeGreaterThan(libre);
    expect(minutosTrayecto(guimar, adeje, 30, '2026-12-12', 8 * 60)).toBe(libre); // sábado sin punta
  });

  it('deja tiempo suficiente entre paradas lejanas de la misma zona', () => {
    const logistica = { horarioCierre: '14:00', tiempoEstimadoVisita: 60 };
    const lugares = [
      lugar({ nombre: 'Malpaís de Güímar', zona: 'Sur', categorias: ['Montaña'], promedioValoracion: 5, cantidadResenas: 10, datosLogisticos: logistica }),
      lugar({ nombre: 'Casco Histórico de Adeje', zona: 'Sur', categorias: ['Cultura'], datosLogisticos: logistica })
    ];
    const [dia] = generarItinerario({ dias: ['2026-12-09'], lugares, eventos: [], perfil: perfil([], { nivelMovilidad: 'alta' }) });
    const acts = dia!.actividades;
    const iGuimar = acts.findIndex(a => a.titulo === 'Malpaís de Güímar');
    expect(acts[iGuimar + 1]?.titulo).toBe('Casco Histórico de Adeje');
    // Antes se dejaban 30 min fijos por estar en la misma zona (≈ 40 km de distancia)
    expect(aMin(acts[iGuimar + 1]!.horaInicio) - aMin(acts[iGuimar]!.horaFin)).toBeGreaterThanOrEqual(
      minutosTrayecto(guimar, adeje, 30)
    );
  });
});

describe('Valoraciones con pocos datos', () => {
  it('trata los lugares sin reseñas como neutros en lugar de hundirlos', () => {
    expect(valoracionNormalizada({ promedioValoracion: 0, cantidadResenas: 0 })).toBe(0.6);
    expect(valoracionNormalizada({})).toBe(0.6);
    expect(valoracionNormalizada({ promedioValoracion: 1, cantidadResenas: 20 })).toBeLessThan(0.6);
  });

  it('una sola reseña de 5★ no supera a muchas reseñas de 4,8★', () => {
    expect(valoracionNormalizada({ promedioValoracion: 4.8, cantidadResenas: 50 })).toBeGreaterThan(
      valoracionNormalizada({ promedioValoracion: 5, cantidadResenas: 1 })
    );
  });

  it('acota valores fuera de rango', () => {
    expect(valoracionNormalizada({ promedioValoracion: 9, cantidadResenas: 1000 })).toBeLessThanOrEqual(1);
    expect(valoracionNormalizada({ promedioValoracion: -3, cantidadResenas: 5 })).toBeGreaterThanOrEqual(0);
  });
});

describe('Tráfico en la planificación', () => {
  it('deja el Teide para un día laborable si un domingo puntúa igual que otra zona', () => {
    const lugares = () => [
      lugar({ nombre: 'Mirador A', zona: 'Teide', categorias: ['Montaña'] }),
      lugar({ nombre: 'Mirador B', zona: 'Norte', categorias: ['Montaña'] })
    ];
    const [domingo] = generarItinerario({ dias: ['2026-12-13'], lugares: lugares(), eventos: [], perfil: perfil(['Montaña']) });
    const [martes] = generarItinerario({ dias: ['2026-12-15'], lugares: lugares(), eventos: [], perfil: perfil(['Montaña']) });
    expect(domingo!.zona).toBe('Norte');
    expect(martes!.zona).toBe('Teide');
  });

  it('con movilidad alta retrasa el arranque para esquivar una hora punta que acaba enseguida', () => {
    expect(inicioMananaConTrafico('2026-12-09', 'Norte', 9 * 60)).toBe(9 * 60 + 30);
    expect(inicioMananaConTrafico('2026-12-12', 'Norte', 9 * 60)).toBe(9 * 60); // sábado
    expect(inicioMananaConTrafico('2026-12-09', 'Norte', 10 * 60)).toBe(10 * 60); // ya pasó
    expect(inicioMananaConTrafico(undefined, 'Norte', 9 * 60)).toBe(9 * 60);
    expect(inicioMananaConTrafico('2026-12-09', undefined, 9 * 60)).toBe(9 * 60);

    const lugares = Array.from({ length: 4 }, (_, i) => lugar({ nombre: `Sitio ${i}`, zona: 'Norte' }));
    const [dia] = generarItinerario({ dias: ['2026-12-09'], lugares, eventos: [], perfil: perfil([], { nivelMovilidad: 'alta' }) });
    expect(aMin(dia!.actividades[0]!.horaInicio)).toBeGreaterThanOrEqual(9 * 60 + 30);
  });

  it('resume el tráfico de cada jornada y avisa cuando hay franjas cargadas', () => {
    expect(resumirTraficoDia('2026-12-09', [], 'Norte')).toBeUndefined();
    expect(resumirTraficoDia('2026-12-09', [{ inicio: 600, fin: 690 }])).toBeUndefined();
    expect(resumirTraficoDia('2026-12-09', [{ inicio: 11 * 60, fin: 12 * 60 }], 'Norte')).toEqual({ nivel: 'fluido' });
    const cargado = resumirTraficoDia('2026-12-09', [{ inicio: 15 * 60, fin: 17 * 60 + 30 }], 'Norte');
    expect(cargado?.nivel).toBe('denso');
    expect(cargado?.aviso).toMatch(/TF-5/);

    const [dia] = generarItinerario({
      dias: ['2026-12-13'],
      lugares: [lugar({ nombre: 'Mirador', zona: 'Teide', categorias: ['Montaña'] })],
      eventos: [],
      perfil: perfil(['Montaña'])
    });
    expect(dia!.trafico?.nivel).toBe('denso');
    expect(dia!.trafico?.aviso).toMatch(/Teide/);
  });
});

// ------------------------------------------- Coordenadas guardadas y sedes

describe('Coordenadas guardadas de los lugares', () => {
  const LUNES = '2026-12-07';

  it('prefiere las coordenadas guardadas al nombre y las propaga a cada parada', () => {
    // El nombre no permite situarlo, pero las coordenadas guardadas lo ponen junto al Malpaís
    const sinPista = lugar({ nombre: 'Bar del Muelle', zona: 'Sur', categorias: ['Gastronomía'], coordenadas: { lat: 28.2985, lng: -16.3735 } });
    const lejano = lugar({ nombre: 'Restaurante El Cine', zona: 'Sur', categorias: ['Gastronomía'], promedioValoracion: 5, cantidadResenas: 80 });
    const malpais = lugar({ nombre: 'Malpaís de Güímar', zona: 'Sur', categorias: ['Montaña'] });
    const [dia] = generarItinerario({ dias: [LUNES], lugares: [malpais, lejano, sinPista], eventos: [], perfil: perfil() });
    const comida = dia!.actividades.find(a => a.tipo === 'comida');
    expect(comida?.referenciaId).toBe(sinPista.id);
    expect(comida?.coordenadas).toEqual({ lat: 28.2985, lng: -16.3735 });
    expect(dia!.actividades.find(a => a.referenciaId === malpais.id)?.coordenadas).toBeDefined();
  });

  it('descarta coordenadas fuera de Tenerife y vuelve a deducirlas del nombre', () => {
    const [saneado] = sanearLugares([
      { id: 'x', nombre: 'Malpaís de Güímar', coordenadas: { lat: 28.1, lng: -15.43 } } // Gran Canaria
    ]);
    expect(saneado!.coordenadas).toBeUndefined();
    const [dia] = generarItinerario({ dias: [LUNES], lugares: [saneado!], eventos: [], perfil: perfil() });
    expect(dia!.actividades.find(a => a.referenciaId === 'x')?.coordenadas?.lng).toBeLessThan(-16);
  });
});

describe('Eventos en lugares del catálogo', () => {
  it('no programa la sede de un evento como visita aparte el mismo día', () => {
    const mercado = lugar({ id: 'mercado', nombre: 'Mercado del Agricultor de Tacoronte', zona: 'Norte', categorias: ['Gastronomía', 'Cultura'] });
    const otros = Array.from({ length: 4 }, () => lugar({ zona: 'Norte', categorias: ['Cultura'] }));
    const feria = evento({
      titulo: 'Feria en el Mercado', tipo: 'gastronomía',
      fechaInicio: new Date('2026-12-12T11:00:00Z'), fechaFin: new Date('2026-12-12T13:00:00Z'),
      lugar: { id: 'mercado', nombre: mercado.nombre, zona: 'Norte' }
    });
    const [dia] = generarItinerario({ dias: ['2026-12-12'], lugares: [mercado, ...otros], eventos: [feria], perfil: perfil(['Cultura', 'Gastronomía']) });
    expect(dia!.actividades.some(a => a.referenciaId === feria.id)).toBe(true);
    expect(dia!.actividades.some(a => a.referenciaId === 'mercado')).toBe(false);
  });

  it('si un evento a las 15:00 bloquea la comida habitual, adelanta una comida más breve', () => {
    const procesion = evento({
      titulo: 'Procesión', tipo: 'festividad',
      fechaInicio: new Date('2027-03-26T15:00:00Z'), fechaFin: new Date('2027-03-26T17:00:00Z'),
      lugar: { nombre: 'Catedral de La Laguna', zona: 'Anaga' }
    });
    const tasca = lugar({ nombre: 'Tasca El Obispado (La Laguna)', zona: 'Anaga', categorias: ['Gastronomía'] });
    const visitas = Array.from({ length: 3 }, (_, i) => lugar({ nombre: `Visita ${i}`, direccion: 'San Cristóbal de La Laguna', zona: 'Anaga', categorias: ['Cultura'] }));
    const [dia] = generarItinerario({ dias: ['2027-03-26'], lugares: [tasca, ...visitas], eventos: [procesion], perfil: perfil(['Cultura']) });
    const comida = dia!.actividades.find(a => a.tipo === 'comida');
    expect(comida).toBeDefined();
    expect(aMin(comida!.horaFin)).toBeLessThanOrEqual(aMin('15:00'));
    expect(sinSolapes(dia!.actividades)).toBe(true);
  });
});
