import { describe, it, expect } from 'vitest';
import {
  validarFechasRuta,
  normalizarFecha,
  listarDias,
  horaAMinutos,
  minutosAHora,
  calcularAfinidad,
  gustosRelevantes,
  ordenarLugares,
  franjaEventoEnDia,
  seleccionarEventosDia,
  generarItinerario,
  resolverGustos,
  duracionVisita,
  MAX_DIAS_RUTA,
  tiempoDesplazamiento,
  esRestaurante,
  type LugarCandidato,
  type EventoCandidato,
  type PerfilRuta,
  type ActividadPlan,
  type DiaPlan
} from '../ruta.service';

// ----------------------------------------------------------------- Fixtures

let contador = 0;
function lugar(parcial: Partial<LugarCandidato> = {}): LugarCandidato {
  contador++;
  return {
    id: `lugar${contador}`,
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
  return { id: `evento${contador}`, titulo: `Evento ${contador}`, ...parcial };
}

const perfil = (gustos: string[] = [], extra: Partial<PerfilRuta> = {}): PerfilRuta => ({ gustos, ...extra });

const aMin = (hora: string) => horaAMinutos(hora) as number;

function sinSolapes(actividades: ActividadPlan[]): boolean {
  for (let i = 1; i < actividades.length; i++) {
    if (aMin(actividades[i]!.horaInicio) < aMin(actividades[i - 1]!.horaFin)) return false;
  }
  return true;
}

// -------------------------------------------------------------------- Tests

describe('ruta.service - validación de fechas', () => {
  it('acepta un rango válido y lista todos los días', () => {
    const r = validarFechasRuta('2026-12-07', '2026-12-09');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.dias).toEqual(['2026-12-07', '2026-12-08', '2026-12-09']);
  });

  it('acepta un viaje de un solo día', () => {
    const r = validarFechasRuta('2026-12-07', '2026-12-07');
    expect(r.ok && r.dias.length).toBe(1);
  });

  it('rechaza fechas ausentes, mal formadas o inexistentes', () => {
    expect(validarFechasRuta(undefined, '2026-12-07').ok).toBe(false);
    expect(validarFechasRuta('mañana', '2026-12-07').ok).toBe(false);
    expect(validarFechasRuta('2026-02-30', '2026-03-01').ok).toBe(false);
    expect(validarFechasRuta(12345, '2026-03-01').ok).toBe(false);
  });

  it('rechaza fechaFin anterior a fechaInicio', () => {
    const r = validarFechasRuta('2026-12-09', '2026-12-07');
    expect(r.ok).toBe(false);
  });

  it(`rechaza rutas de más de ${MAX_DIAS_RUTA} días`, () => {
    expect(validarFechasRuta('2026-12-01', '2026-12-14').ok).toBe(true);
    expect(validarFechasRuta('2026-12-01', '2026-12-15').ok).toBe(false);
  });

  it('normaliza ISO completos a día local de Canarias', () => {
    expect(normalizarFecha('2026-07-10T23:30:00Z')).toBe('2026-07-11'); // UTC+1 en verano
    expect(normalizarFecha(new Date('2026-12-07T10:00:00Z'))).toBe('2026-12-07');
  });

  it('listarDias cruza cambios de mes', () => {
    expect(listarDias('2026-11-30', '2026-12-01')).toEqual(['2026-11-30', '2026-12-01']);
  });
});

describe('ruta.service - utilidades de horas', () => {
  it('interpreta varios formatos de hora', () => {
    expect(horaAMinutos('09:00')).toBe(540);
    expect(horaAMinutos('9:30')).toBe(570);
    expect(horaAMinutos('18.00')).toBe(1080);
    expect(horaAMinutos('10h')).toBe(600);
    expect(horaAMinutos('abc')).toBeNull();
    expect(horaAMinutos(undefined)).toBeNull();
  });

  it('formatea minutos como HH:mm', () => {
    expect(minutosAHora(600)).toBe('10:00');
    expect(minutosAHora(16 * 60 + 30)).toBe('16:30');
  });

  it('usa 90 min por defecto y acota visitas muy largas', () => {
    expect(duracionVisita(lugar())).toBe(90);
    expect(duracionVisita(lugar({ datosLogisticos: { tiempoEstimadoVisita: 120 } }))).toBe(120);
    expect(duracionVisita(lugar({ datosLogisticos: { tiempoEstimadoVisita: 360 } }))).toBe(180);
  });
});

describe('ruta.service - gustos del perfil', () => {
  it('relaciona respuestas de la encuesta con categorías de lugares (sin tildes ni mayúsculas)', () => {
    expect(calcularAfinidad(['Mar', 'Relax'], ['Playa'])).toBe(1);
    expect(calcularAfinidad(['Familia'], ['Con Hijos'])).toBe(1);
    expect(calcularAfinidad(['montaña'], ['Montaña'])).toBe(1);
    expect(calcularAfinidad(['Cultura'], ['Playa', 'Cultura'])).toBe(0.5);
    expect(calcularAfinidad(['Ocio'], ['Cultura'])).toBe(0);
    expect(calcularAfinidad(['Cultura'], [])).toBe(0);
  });

  // Valores exactos que guarda CuestionarioGustos.vue en perfilViajero.gustos
  it.each<[string, string[], boolean]>([
    ['Playa', ['Mar'], true],
    ['Montaña', ['Senderismo'], true],
    ['Ocio Temático', ['Diversión'], true],
    ['Ocio Temático', ['evento local'], true],
    ['Monumentos y Naturaleza', ['Naturaleza'], true],
    ['Monumentos y Naturaleza', ['Historia'], true],
    ['Pareja', ['Relax'], true],
    ['Con Hijos', ['Familia'], true],
    ['Con Hijos', ['festividad'], true],
    ['Deportes', ['Senderismo'], true],
    ['Relax', ['Mar'], true],
    ['Cultura', ['actividad cultural'], true],
    ['Cultura', ['Museos'], true],
    ['Gastronomía', ['Restaurantes'], true],
    ['Playa', ['Montaña'], false],
    ['Cultura', ['Ocio'], false]
  ])(
    'el gusto de la encuesta "%s" con categorías %j → coincide: %s',
    (gusto: string, categorias: string[], esperado: boolean) => {
      expect(calcularAfinidad(categorias, [gusto]) > 0).toBe(esperado);
    }
  );

  it('no da falsos positivos por subcadenas dentro de otra palabra', () => {
    expect(calcularAfinidad(['Romántico'], ['Playa'])).toBe(0); // "mar" no está al inicio de palabra
    expect(calcularAfinidad(['Negocios'], ['Ocio Temático'])).toBe(0);
  });

  it('"Soltero" y "Sin Hijos" no diluyen la afinidad del resto de gustos', () => {
    const gustosEncuesta = ['Playa', 'Monumentos y Naturaleza', 'Soltero', 'Sin Hijos', 'Relax'];
    expect(gustosRelevantes(gustosEncuesta)).toEqual(['Playa', 'Monumentos y Naturaleza', 'Relax']);
    expect(calcularAfinidad(['Mar', 'Relax', 'Naturaleza'], gustosEncuesta)).toBe(1);
    expect(calcularAfinidad(['Familia'], ['Soltero', 'Sin Hijos'])).toBe(0);
  });

  it('con solo gustos neutros ordena por valoración como si no tuviera gustos', () => {
    const malo = lugar({ categorias: ['Mar'], promedioValoracion: 1 });
    const bueno = lugar({ categorias: ['Cultura'], promedioValoracion: 5 });
    expect(ordenarLugares([malo, bueno], perfil(['Soltero', 'Sin Hijos']))[0]!.id).toBe(bueno.id);
  });

  it('prioriza los lugares que encajan con los gustos', () => {
    const playa = lugar({ nombre: 'Playa', categorias: ['Mar'] });
    const museo = lugar({ nombre: 'Museo', categorias: ['Historia'], promedioValoracion: 5 });
    const orden = ordenarLugares([museo, playa], perfil(['Playa']));
    expect(orden[0]!.id).toBe(playa.id);
  });

  it('sin gustos ordena por valoración media', () => {
    const malo = lugar({ promedioValoracion: 2 });
    const bueno = lugar({ promedioValoracion: 4.8 });
    expect(ordenarLugares([malo, bueno], perfil())[0]!.id).toBe(bueno.id);
  });

  it('intercala imprescindibles (rojo) y joyas locales (turquesa)', () => {
    const lugares = [
      lugar({ etiquetaVisual: 'rojo', categorias: ['Naturaleza'], promedioValoracion: 5 }),
      lugar({ etiquetaVisual: 'rojo', categorias: ['Naturaleza'], promedioValoracion: 4 }),
      lugar({ etiquetaVisual: 'turquesa', categorias: ['Naturaleza'], promedioValoracion: 3 }),
      lugar({ etiquetaVisual: 'turquesa', categorias: ['Naturaleza'], promedioValoracion: 2 })
    ];
    const etiquetas = ordenarLugares(lugares, perfil(['Montaña'])).map((l: LugarCandidato) => l.etiquetaVisual);
    expect(etiquetas).toEqual(['rojo', 'turquesa', 'rojo', 'turquesa']);
  });

  it('penaliza lugares exigentes con movilidad reducida', () => {
    const sendero = lugar({ categorias: ['Senderismo', 'Naturaleza'] });
    const mirador = lugar({ categorias: ['Naturaleza'] });
    const orden = ordenarLugares([sendero, mirador], perfil(['Monumentos y Naturaleza'], { nivelMovilidad: 'reducida' }));
    expect(orden[0]!.id).toBe(mirador.id);
  });

  it('los gustos del body sobreescriben los del perfil solo si se envían', () => {
    expect(resolverGustos(['Playa'], undefined)).toEqual(['Playa']);
    expect(resolverGustos(['Playa'], [])).toEqual(['Playa']);
    expect(resolverGustos(['Playa'], ['Cultura', ' ', 3])).toEqual(['Cultura']);
    expect(resolverGustos(undefined, undefined)).toEqual([]);
  });
});

describe('ruta.service - eventos', () => {
  it('ubica un evento en su franja horaria real del día', () => {
    const e = evento({ fechaInicio: new Date('2026-12-07T19:00:00Z'), fechaFin: new Date('2026-12-07T21:00:00Z') });
    expect(franjaEventoEnDia(e, '2026-12-07')).toEqual({ inicio: 19 * 60, fin: 21 * 60, enCurso: false });
    expect(franjaEventoEnDia(e, '2026-12-08')).toBeNull();
  });

  it('respeta la hora local de Canarias en verano (UTC+1)', () => {
    const e = evento({ fechaInicio: new Date('2026-07-10T18:00:00Z'), fechaFin: new Date('2026-07-10T20:00:00Z') });
    expect(franjaEventoEnDia(e, '2026-07-10')).toMatchObject({ inicio: 19 * 60, fin: 21 * 60 });
  });

  it('los eventos de varios días se reservan como bloque acotado dentro de su horario', () => {
    const feria = evento({ fechaInicio: new Date('2026-12-06T10:00:00Z'), fechaFin: new Date('2026-12-09T22:00:00Z') });
    const franja = franjaEventoEnDia(feria, '2026-12-07');
    expect(franja?.enCurso).toBe(true);
    expect(franja!.fin - franja!.inicio).toBe(120);
  });

  it('un evento sin duración recibe una franja por defecto', () => {
    const e = evento({ fechaInicio: new Date('2026-12-07T20:00:00Z'), fechaFin: new Date('2026-12-07T20:00:00Z') });
    expect(franjaEventoEnDia(e, '2026-12-07')).toMatchObject({ inicio: 20 * 60, fin: 22 * 60 });
  });

  it('no selecciona eventos que se solapan entre sí', () => {
    const a = evento({ fechaInicio: new Date('2026-12-07T18:00:00Z'), fechaFin: new Date('2026-12-07T20:00:00Z') });
    const b = evento({ fechaInicio: new Date('2026-12-07T19:00:00Z'), fechaFin: new Date('2026-12-07T21:00:00Z') });
    const c = evento({ fechaInicio: new Date('2026-12-07T21:00:00Z'), fechaFin: new Date('2026-12-07T22:00:00Z') });
    const bloques = seleccionarEventosDia([a, b, c], '2026-12-07', []);
    const ids = bloques.map((x: { actividad: ActividadPlan }) => x.actividad.referenciaId);
    expect(ids).toContain(a.id);
    expect(ids).toContain(c.id);
    expect(ids).not.toContain(b.id);
  });

  it('prefiere el evento que encaja con los gustos cuando hay conflicto', () => {
    const ocio = evento({ tipo: 'evento local', fechaInicio: new Date('2026-12-07T18:00:00Z'), fechaFin: new Date('2026-12-07T20:00:00Z') });
    const cultural = evento({ tipo: 'actividad cultural', fechaInicio: new Date('2026-12-07T19:00:00Z'), fechaFin: new Date('2026-12-07T21:00:00Z') });
    const bloques = seleccionarEventosDia([ocio, cultural], '2026-12-07', ['Cultura']);
    expect(bloques.map((x: { actividad: ActividadPlan }) => x.actividad.referenciaId)).toEqual([cultural.id]);
  });
});

describe('ruta.service - generarItinerario', () => {
  const dias: string[] = ['2026-12-07', '2026-12-08'];

  it('genera un día por fecha con horarios ordenados y sin solapes', () => {
    const lugares: LugarCandidato[] = Array.from({ length: 8 }, () => lugar({ categorias: ['Naturaleza'] }));
    const plan: DiaPlan[] = generarItinerario({ dias, lugares, eventos: [], perfil: perfil(['Montaña']) });

    expect(plan).toHaveLength(2);
    expect(plan.map((d: DiaPlan) => d.diaNumero)).toEqual([1, 2]);
    expect(plan[0]!.fecha.toISOString()).toBe('2026-12-07T12:00:00.000Z');
    for (const dia of plan) {
      expect(sinSolapes(dia.actividades)).toBe(true);
      const horas = dia.actividades.map((a: ActividadPlan) => a.horaInicio);
      expect([...horas].sort()).toEqual(horas);
    }
  });

  it('asigna las franjas mañana (~10:00), comida (~14:00) y tarde (~16:30)', () => {
    const lugares = Array.from({ length: 6 }, () => lugar());
    const [dia]: DiaPlan[] = generarItinerario({ dias: ['2026-12-07'], lugares, eventos: [], perfil: perfil() });
    const acts = dia!.actividades;

    expect(acts[0]).toMatchObject({ tipo: 'lugar', horaInicio: '10:00' });
    expect(acts.find((a: ActividadPlan) => a.tipo === 'comida')?.horaInicio).toBe('14:00');
    expect(
      acts.find((a: ActividadPlan) => a.tipo === 'lugar' && aMin(a.horaInicio) >= 16 * 60 + 30)?.horaInicio
    ).toBe('16:30');
  });

  it('sin restaurantes en la BD inserta una comida sugerida', () => {
    const [dia]: DiaPlan[] = generarItinerario({
      dias: ['2026-12-07'],
      lugares: [lugar()],
      eventos: [],
      perfil: perfil([], { presupuesto: 'bajo' })
    });
    const comida = dia!.actividades.find((a: ActividadPlan) => a.tipo === 'comida');
    expect(comida?.titulo).toBe('Almuerzo en zona local / Tiempo libre');
    expect(comida?.referenciaId).toBeUndefined();
    expect(comida?.descripcion).toMatch(/guachinche/i);
  });

  it('usa un restaurante de la BD para la comida si existe', () => {
    const restaurante = lugar({ nombre: 'Guachinche El Lagar', categorias: ['Gastronomía'] });
    const [dia]: DiaPlan[] = generarItinerario({
      dias: ['2026-12-07'],
      lugares: [restaurante, lugar()],
      eventos: [],
      perfil: perfil()
    });
    const comida = dia!.actividades.find((a: ActividadPlan) => a.tipo === 'comida');
    expect(comida).toMatchObject({ titulo: 'Guachinche El Lagar', referenciaId: restaurante.id });
    // El restaurante no se usa como visita normal
    expect(dia!.actividades.filter((a: ActividadPlan) => a.referenciaId === restaurante.id)).toHaveLength(1);
  });

  it('no repite el mismo lugar en días distintos', () => {
    const lugares = Array.from({ length: 10 }, () => lugar());
    lugares.push(lugar({ categorias: ['Restaurante'] }));
    const plan: DiaPlan[] = generarItinerario({
      dias: ['2026-12-07', '2026-12-08', '2026-12-09'],
      lugares,
      eventos: [],
      perfil: perfil()
    });
    const ids = plan
      .flatMap((d: DiaPlan) => d.actividades)
      .map((a: ActividadPlan) => a.referenciaId)
      .filter(Boolean);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('respeta horarios de apertura y cierre de los lugares', () => {
    const tarde = lugar({ datosLogisticos: { horarioApertura: '17:00', horarioCierre: '20:00' } });
    const [dia]: DiaPlan[] = generarItinerario({ dias: ['2026-12-07'], lugares: [tarde], eventos: [], perfil: perfil() });
    const act = dia!.actividades.find((a: ActividadPlan) => a.referenciaId === tarde.id)!;
    expect(aMin(act.horaInicio)).toBeGreaterThanOrEqual(17 * 60);
    expect(aMin(act.horaFin)).toBeLessThanOrEqual(20 * 60);
  });

  it('descarta lugares cuyo horario no cabe en ninguna franja', () => {
    const nocturno = lugar({ datosLogisticos: { horarioApertura: '22:00', horarioCierre: '23:30' } });
    const [dia]: DiaPlan[] = generarItinerario({ dias: ['2026-12-07'], lugares: [nocturno], eventos: [], perfil: perfil() });
    expect(dia!.actividades.some((a: ActividadPlan) => a.referenciaId === nocturno.id)).toBe(false);
  });

  it('encaja eventos en su hora real y los lugares se desplazan para no solaparse', () => {
    const concierto = evento({ titulo: 'Concierto', fechaInicio: new Date('2026-12-07T10:30:00Z'), fechaFin: new Date('2026-12-07T12:00:00Z') });
    const lugares = Array.from({ length: 6 }, () => lugar());
    const plan: DiaPlan[] = generarItinerario({ dias, lugares, eventos: [concierto], perfil: perfil() });

    const act = plan[0]!.actividades.find((a: ActividadPlan) => a.tipo === 'evento');
    expect(act).toMatchObject({ titulo: 'Concierto', horaInicio: '10:30', horaFin: '12:00', referenciaId: concierto.id });
    expect(sinSolapes(plan[0]!.actividades)).toBe(true);
    // El evento solo aparece el día en que se celebra
    expect(plan[1]!.actividades.some((a: ActividadPlan) => a.tipo === 'evento')).toBe(false);
  });

  it('un evento de varios días no se repite en cada día de la ruta', () => {
    const feria = evento({ fechaInicio: new Date('2026-12-06T10:00:00Z'), fechaFin: new Date('2026-12-10T22:00:00Z') });
    const plan: DiaPlan[] = generarItinerario({ dias, lugares: [], eventos: [feria], perfil: perfil() });
    const apariciones = plan
      .flatMap((d: DiaPlan) => d.actividades)
      .filter((a: ActividadPlan) => a.referenciaId === feria.id);
    expect(apariciones).toHaveLength(1);
  });

  it('desplaza la comida si un evento ocupa las 14:00', () => {
    const e = evento({ fechaInicio: new Date('2026-12-07T13:00:00Z'), fechaFin: new Date('2026-12-07T14:30:00Z') });
    const [dia]: DiaPlan[] = generarItinerario({ dias: ['2026-12-07'], lugares: [], eventos: [e], perfil: perfil() });
    const comida = dia!.actividades.find((a: ActividadPlan) => a.tipo === 'comida')!;
    expect(aMin(comida.horaInicio)).toBeGreaterThanOrEqual(14 * 60 + 30);
  });

  it('el número de lugares por día depende del nivel de movilidad', () => {
    const lugares = () => Array.from({ length: 10 }, () => lugar());
    const contar = (nivelMovilidad: 'reducida' | 'alta') =>
      generarItinerario({ dias: ['2026-12-07'], lugares: lugares(), eventos: [], perfil: perfil([], { nivelMovilidad }) })[0]!
        .actividades.filter((a: ActividadPlan) => a.tipo === 'lugar').length;
    expect(contar('reducida')).toBe(2);
    expect(contar('alta')).toBeGreaterThan(2);
  });

  it('funciona sin lugares ni eventos (solo la comida sugerida)', () => {
    const plan: DiaPlan[] = generarItinerario({ dias, lugares: [], eventos: [], perfil: perfil() });
    expect(plan.every((d: DiaPlan) => d.actividades.length === 1 && d.actividades[0]!.tipo === 'comida')).toBe(true);
  });
});

describe('ruta.service - agrupación por zonas y respeto de horarios (SCRUM-118)', () => {
  it('asigna 1 zona principal por día y rota zonas entre días consecutivos', () => {
    const lugares: LugarCandidato[] = [
      lugar({ nombre: 'Anaga 1', zona: 'Anaga', categorias: ['Montaña'] }),
      lugar({ nombre: 'Anaga 2', zona: 'Anaga', categorias: ['Montaña'] }),
      lugar({ nombre: 'Anaga 3', zona: 'Anaga', categorias: ['Cultura'] }),
      lugar({ nombre: 'Tasca Anaga', zona: 'Anaga', categorias: ['Gastronomía'] }),
      lugar({ nombre: 'Sur 1', zona: 'Sur', categorias: ['Playa'] }),
      lugar({ nombre: 'Sur 2', zona: 'Sur', categorias: ['Playa'] }),
      lugar({ nombre: 'Sur 3', zona: 'Sur', categorias: ['Relax'] }),
      lugar({ nombre: 'Restaurante Sur', zona: 'Sur', categorias: ['Gastronomía'] })
    ];

    const plan: DiaPlan[] = generarItinerario({
      dias: ['2026-12-07', '2026-12-08'],
      lugares,
      eventos: [],
      perfil: perfil(['Montaña', 'Playa'])
    });

    expect(plan[0]!.zona).toBeDefined();
    expect(plan[1]!.zona).toBeDefined();
    expect(plan[0]!.zona).not.toBe(plan[1]!.zona);

    const mapaZonas = new Map(lugares.map((l: LugarCandidato): [string, LugarCandidato['zona']] => [l.id, l.zona]));
    for (const dia of plan) {
      const zonasParadas = dia.actividades
        .map((a: ActividadPlan) => (a.referenciaId ? mapaZonas.get(a.referenciaId) : undefined))
        .filter(Boolean);
      expect(new Set(zonasParadas)).toEqual(new Set([dia.zona]));
    }
  });

  it('ancla la zona del día a la del evento afín y no lo coloca a las 08:00 si es de día completo', () => {
    const eventoAnaga = evento({
      titulo: 'Radar Keroxen',
      tipo: 'actividad cultural',
      fechaInicio: new Date('2026-12-08T00:00:00Z'),
      fechaFin: new Date('2026-12-08T23:59:59Z'),
      lugar: {
        nombre: 'Teatro Leal (La Laguna)',
        zona: 'Anaga',
        categorias: ['Cultura'],
        datosLogisticos: { horarioApertura: '11:00', horarioCierre: '22:30' }
      }
    });

    const lugares = [
      lugar({ nombre: 'P.N. del Teide', zona: 'Teide', categorias: ['Montaña', 'Cultura'], promedioValoracion: 5 }),
      lugar({ nombre: 'Observatorio del Teide', zona: 'Teide', categorias: ['Montaña', 'Cultura'], promedioValoracion: 5 }),
      lugar({ nombre: 'Casco de La Laguna', zona: 'Anaga', categorias: ['Cultura'] }),
      lugar({ nombre: 'Parque Rural de Anaga', zona: 'Anaga', categorias: ['Montaña'] }),
      lugar({ nombre: 'Tasca El Obispado', zona: 'Anaga', categorias: ['Gastronomía'] })
    ];

    const [dia]: DiaPlan[] = generarItinerario({
      dias: ['2026-12-08'],
      lugares,
      eventos: [eventoAnaga],
      perfil: perfil(['Montaña', 'Cultura'])
    });

    expect(dia!.zona).toBe('Anaga');
    const actEvento = dia!.actividades.find((a: ActividadPlan) => a.tipo === 'evento')!;
    expect(aMin(actEvento.horaInicio)).toBeGreaterThanOrEqual(11 * 60);
    expect(aMin(actEvento.horaFin)).toBeLessThanOrEqual(22 * 60 + 30);
    // No salta al Teide el día del evento en La Laguna
    expect(dia!.actividades.some((a: ActividadPlan) => a.titulo === 'P.N. del Teide')).toBe(false);
  });

  it('no ancla la zona a un evento con 0% de afinidad si hay lugares que sí encajan con los gustos', () => {
    const eventoCultural = evento({
      titulo: 'Concierto de cámara',
      tipo: 'actividad cultural',
      fechaInicio: new Date('2026-12-08T18:00:00Z'),
      fechaFin: new Date('2026-12-08T20:00:00Z'),
      lugar: { nombre: 'Teatro Leal (La Laguna)', zona: 'Anaga', categorias: ['Cultura'] }
    });

    const lugares = [
      lugar({ nombre: 'P.N. del Teide', zona: 'Teide', categorias: ['Montaña'], promedioValoracion: 5 }),
      lugar({ nombre: 'Vilaflor de Chasna', zona: 'Teide', categorias: ['Montaña'], promedioValoracion: 4.5 }),
      lugar({ nombre: 'Casco de La Laguna', zona: 'Anaga', categorias: ['Cultura'] })
    ];

    const [dia]: DiaPlan[] = generarItinerario({
      dias: ['2026-12-08'],
      lugares,
      eventos: [eventoCultural],
      perfil: perfil(['Montaña'])
    });

    expect(dia!.zona).toBe('Teide');
    expect(dia!.actividades.some((a: ActividadPlan) => a.titulo === 'P.N. del Teide')).toBe(true);
    expect(dia!.actividades.some((a: ActividadPlan) => a.tipo === 'evento')).toBe(false);
  });

  it('aplica márgenes realistas entre zonas distintas cuando completa desde una zona vecina', () => {
    expect(tiempoDesplazamiento('Anaga', 'Anaga')).toBe(30);
    expect(tiempoDesplazamiento('Anaga', 'Teide')).toBe(75);
    expect(tiempoDesplazamiento('Teide', 'Sur')).toBe(60);

    const teide = lugar({
      nombre: 'P.N. del Teide',
      zona: 'Teide',
      categorias: ['Montaña'],
      datosLogisticos: { horarioApertura: '08:00', horarioCierre: '19:00', tiempoEstimadoVisita: 180 }
    });
    const norte = lugar({
      nombre: 'La Orotava',
      zona: 'Norte',
      categorias: ['Cultura'],
      datosLogisticos: { horarioApertura: '09:00', horarioCierre: '20:30', tiempoEstimadoVisita: 90 }
    });

    const [dia]: DiaPlan[] = generarItinerario({
      dias: ['2026-12-07'],
      lugares: [teide, norte],
      eventos: [],
      perfil: perfil(['Montaña'])
    });

    expect(dia!.zona).toBe('Teide');
    const actTeide = dia!.actividades.find((a: ActividadPlan) => a.referenciaId === teide.id)!;
    const actNorte = dia!.actividades.find((a: ActividadPlan) => a.referenciaId === norte.id)!;
    // Entre cualquier parada en Teide (incluida comida en zona Teide) y Norte hay >= 60 min
    const comida = dia!.actividades.find((a: ActividadPlan) => a.tipo === 'comida')!;
    expect(aMin(actNorte.horaInicio) - aMin(comida.horaFin)).toBeGreaterThanOrEqual(60);
    expect(aMin(actTeide.horaFin)).toBeLessThanOrEqual(19 * 60);
  });

  it('no trata un casco histórico con categoría Gastronomía secundaria como restaurante', () => {
    const arona = lugar({
      nombre: 'Casco Histórico de Arona',
      zona: 'Sur',
      categorias: ['Cultura', 'Monumentos y Naturaleza', 'Gastronomía']
    });
    const elCine = lugar({
      nombre: 'Restaurante El Cine',
      zona: 'Sur',
      categorias: ['Gastronomía', 'Playa']
    });

    expect(esRestaurante(arona)).toBe(false);
    expect(esRestaurante(elCine)).toBe(true);
  });
});

describe('ruta.service - presupuesto y accesibilidad (SCRUM-120)', () => {
  it('penaliza lugares que superan el presupuesto del viajero', () => {
    const economico = lugar({
      nombre: 'Guachinche',
      categorias: ['Gastronomía'],
      presupuesto: 'bajo',
      promedioValoracion: 4
    });
    const caro = lugar({
      nombre: 'Bodega Premium',
      categorias: ['Gastronomía'],
      presupuesto: 'alto',
      promedioValoracion: 5
    });

    const ordenBajo = ordenarLugares([caro, economico], perfil(['Gastronomía'], { presupuesto: 'bajo' }));
    const ordenAlto = ordenarLugares([caro, economico], perfil(['Gastronomía'], { presupuesto: 'alto' }));

    expect(ordenBajo[0]!.id).toBe(economico.id);
    expect(ordenAlto[0]!.id).toBe(caro.id);
  });

  it('excluye lugares con accesibilidad baja del itinerario cuando el usuario tiene movilidad reducida', () => {
    const barranco = lugar({
      nombre: 'Barranco del Infierno',
      zona: 'Sur',
      categorias: ['Montaña'],
      accesibilidad: 'baja',
      promedioValoracion: 5
    });
    const paseo = lugar({
      nombre: 'Paseo de Los Cristianos',
      zona: 'Sur',
      categorias: ['Playa'],
      accesibilidad: 'alta',
      promedioValoracion: 4
    });

    const [dia]: DiaPlan[] = generarItinerario({
      dias: ['2026-12-07'],
      lugares: [barranco, paseo],
      eventos: [],
      perfil: perfil(['Montaña'], { nivelMovilidad: 'reducida' })
    });

    const titulos = dia!.actividades.map((a: ActividadPlan) => a.titulo);
    expect(titulos).toContain('Paseo de Los Cristianos');
    expect(titulos).not.toContain('Barranco del Infierno');
  });
});