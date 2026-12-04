import { describe, expect, it } from 'vitest';
import {
  aFecha,
  calcularAfinidad,
  calcularRelevancia,
  categoriasEvento,
  construirRegexBusqueda,
  contarCoincidencias,
  diversificarPorTipo,
  estadoTemporal,
  eventosSimilares,
  factorProximidad,
  intervaloEvento,
  normalizarTipo,
  recomendarEventos,
  valoracionNormalizada,
  VALORACION_NEUTRA,
  type EventoCandidato
} from '../evento.service';
import type { PerfilViajeroNormalizado } from '../../constants/taxonomia';

const AHORA = new Date('2026-12-04T12:00:00.000Z');
const enDias = (dias: number) => new Date(AHORA.getTime() + dias * 86_400_000).toISOString();

let secuencia = 0;
function evento(datos: Partial<EventoCandidato> = {}): EventoCandidato {
  secuencia += 1;
  return {
    _id: `ev-${secuencia}`,
    titulo: `Evento ${secuencia}`,
    tipo: 'actividad cultural',
    fechaInicio: enDias(2),
    fechaFin: enDias(2),
    lugarInfo: null,
    cantidadResenas: 0,
    promedioValoracion: 0,
    ...datos
  };
}

const perfil = (datos: Partial<PerfilViajeroNormalizado> = {}): PerfilViajeroNormalizado => ({
  gustos: [],
  ...datos
});

describe('fechas y vigencia', () => {
  it('acepta Date, ISO y descarta valores inválidos o vacíos', () => {
    expect(aFecha(new Date('2026-01-01'))?.toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(aFecha('2026-01-01T10:00:00Z')).toBeInstanceOf(Date);
    expect(aFecha('no es fecha')).toBeNull();
    expect(aFecha(null)).toBeNull();
    expect(aFecha(undefined)).toBeNull();
    expect(aFecha('')).toBeNull();
  });

  it('usa fechaInicio como fin si falta fechaFin o es anterior al inicio', () => {
    expect(intervaloEvento({ fechaInicio: enDias(1), fechaFin: null })?.fin.toISOString()).toBe(enDias(1));
    expect(intervaloEvento({ fechaInicio: enDias(3), fechaFin: enDias(1) })?.fin.toISOString()).toBe(enDias(3));
    expect(intervaloEvento({ fechaInicio: null, fechaFin: enDias(1) })?.inicio.toISOString()).toBe(enDias(1));
    expect(intervaloEvento({ fechaInicio: 'x', fechaFin: undefined })).toBeNull();
  });

  it('clasifica en curso, próximo, pasado o sin fechas', () => {
    expect(estadoTemporal({ fechaInicio: enDias(-1), fechaFin: enDias(1) }, AHORA)).toBe('en-curso');
    expect(estadoTemporal({ fechaInicio: enDias(1), fechaFin: enDias(2) }, AHORA)).toBe('proximo');
    expect(estadoTemporal({ fechaInicio: enDias(-3), fechaFin: enDias(-2) }, AHORA)).toBe('pasado');
    expect(estadoTemporal({ fechaInicio: undefined, fechaFin: undefined }, AHORA)).toBeNull();
  });

  it('la proximidad es máxima en curso o en los próximos días y decrece hasta el horizonte', () => {
    expect(factorProximidad({ fechaInicio: enDias(-1), fechaFin: enDias(1) }, AHORA)).toBe(1);
    expect(factorProximidad({ fechaInicio: enDias(2), fechaFin: enDias(2) }, AHORA)).toBe(1);
    const dentroDeUnMes = factorProximidad({ fechaInicio: enDias(30), fechaFin: enDias(30) }, AHORA);
    expect(dentroDeUnMes).toBeGreaterThan(0);
    expect(dentroDeUnMes).toBeLessThan(1);
    expect(factorProximidad({ fechaInicio: enDias(90), fechaFin: enDias(90) }, AHORA)).toBe(0);
    expect(factorProximidad({ fechaInicio: enDias(-5), fechaFin: enDias(-4) }, AHORA)).toBe(0);
    expect(factorProximidad({ fechaInicio: null, fechaFin: null }, AHORA)).toBe(0);
  });
});

describe('categorías y valoración', () => {
  it('combina las categorías del tipo con las del lugar, sin duplicados ni valores inválidos', () => {
    expect(
      categoriasEvento({
        tipo: 'festividad',
        lugarInfo: { categorias: ['Playa', 'Cultura', 'Inventada', 42] }
      })
    ).toEqual(['Cultura', 'Ocio Temático', 'Playa']);
    expect(categoriasEvento({ tipo: 'desconocido', lugarInfo: null })).toEqual([]);
    expect(categoriasEvento({ tipo: undefined, lugarInfo: { categorias: 'Playa' } })).toEqual([]);
  });

  it('cuenta coincidencias con los gustos tolerando gustos ausentes', () => {
    expect(contarCoincidencias({ tipo: 'gastronomía', lugarInfo: { categorias: ['Playa'] } }, ['Playa', 'Gastronomía'])).toBe(2);
    expect(contarCoincidencias({ tipo: 'gastronomía' })).toBe(0);
  });

  it('normaliza la valoración y usa un valor neutro sin reseñas', () => {
    expect(valoracionNormalizada({ promedioValoracion: 5, cantidadResenas: 3 })).toBe(1);
    expect(valoracionNormalizada({ promedioValoracion: 2.5, cantidadResenas: 2 })).toBe(0.5);
    expect(valoracionNormalizada({ promedioValoracion: 0, cantidadResenas: 0 })).toBe(VALORACION_NEUTRA);
    expect(valoracionNormalizada({ promedioValoracion: null, cantidadResenas: undefined })).toBe(VALORACION_NEUTRA);
    expect(valoracionNormalizada({ promedioValoracion: 9, cantidadResenas: 1 })).toBe(1);
  });
});

describe('calcularAfinidad', () => {
  it('da 100 a un evento afín con valoración máxima', () => {
    const afin = evento({ promedioValoracion: 5, cantidadResenas: 1 });
    expect(calcularAfinidad(afin, perfil({ gustos: ['Cultura'] }))).toBe(100);
  });

  it('usa el tipo del evento aunque no tenga lugar asociado', () => {
    const sinLugar = evento({ tipo: 'evento deportivo', lugarInfo: null });
    expect(calcularAfinidad(sinLugar, perfil({ gustos: ['Deportes'] }))).toBe(88);
    expect(calcularAfinidad(sinLugar, perfil({ gustos: ['Playa'] }))).toBe(18);
  });

  it('no castiga a perfiles con muchos gustos: satura con dos coincidencias', () => {
    const fiesta = evento({ tipo: 'festividad' });
    const muchosGustos = perfil({ gustos: ['Cultura', 'Ocio Temático', 'Playa', 'Relax', 'Montaña'] });
    expect(calcularAfinidad(fiesta, muchosGustos)).toBe(88);
  });

  it('sin gustos solo cuenta la valoración', () => {
    expect(calcularAfinidad(evento(), perfil())).toBe(60);
    expect(calcularAfinidad(evento({ promedioValoracion: 4, cantidadResenas: 2 }), perfil())).toBe(80);
  });

  it('aplica presupuesto y movilidad del lugar e ignora valores no válidos', () => {
    const caro = evento({ lugarInfo: { presupuesto: 'alto', accesibilidad: 'baja', categorias: [] } });
    const gustos = { gustos: ['Cultura'] as PerfilViajeroNormalizado['gustos'] };
    const base = calcularAfinidad(caro, perfil(gustos));
    expect(calcularAfinidad(caro, perfil({ ...gustos, presupuesto: 'bajo' }))).toBe(Math.round(0.88 * 0.45 * 100));
    expect(calcularAfinidad(caro, perfil({ ...gustos, nivelMovilidad: 'reducida' }))).toBe(Math.round(0.88 * 0.15 * 100));
    const raro = evento({ lugarInfo: { presupuesto: 'carísimo', accesibilidad: 'regular' } });
    expect(calcularAfinidad(raro, perfil({ ...gustos, presupuesto: 'bajo', nivelMovilidad: 'reducida' }))).toBe(base);
  });
});

describe('recomendarEventos', () => {
  it('descarta eventos pasados y sin fechas válidas', () => {
    const pasado = evento({ titulo: 'Pasado', fechaInicio: enDias(-3), fechaFin: enDias(-2) });
    const sinFechas = evento({ titulo: 'Sin fechas', fechaInicio: 'x', fechaFin: null });
    const proximo = evento({ titulo: 'Próximo' });
    const resultado = recomendarEventos([pasado, sinFechas, proximo], perfil(), AHORA);
    expect(resultado.map((e) => e.titulo)).toEqual(['Próximo']);
  });

  it('incluye eventos en curso de varios días', () => {
    const enCurso = evento({ titulo: 'Feria', fechaInicio: enDias(-2), fechaFin: enDias(3) });
    expect(recomendarEventos([enCurso], perfil(), AHORA)[0]).toMatchObject({ titulo: 'Feria', afinidad: 60 });
  });

  it('prioriza la afinidad y, a igual afinidad, el evento más cercano', () => {
    const lejano = evento({ titulo: 'Lejano', fechaInicio: enDias(50), fechaFin: enDias(50) });
    const cercano = evento({ titulo: 'Cercano', fechaInicio: enDias(1), fechaFin: enDias(1) });
    const ajeno = evento({ titulo: 'Ajeno', tipo: 'evento deportivo', fechaInicio: enDias(1), fechaFin: enDias(1) });
    const resultado = recomendarEventos([lejano, ajeno, cercano], perfil({ gustos: ['Cultura'] }), AHORA);
    expect(resultado.map((e) => e.titulo)).toEqual(['Cercano', 'Lejano', 'Ajeno']);
  });

  it('una afinidad claramente mayor gana a la proximidad', () => {
    const afinLejano = evento({ titulo: 'Afín lejano', fechaInicio: enDias(40), fechaFin: enDias(40) });
    const ajenoHoy = evento({ titulo: 'Ajeno hoy', tipo: 'gastronomía', fechaInicio: enDias(0.1), fechaFin: enDias(0.2) });
    const resultado = recomendarEventos([ajenoHoy, afinLejano], perfil({ gustos: ['Cultura'] }), AHORA);
    expect(resultado[0]?.titulo).toBe('Afín lejano');
  });

  it('limita a 4 y diversifica: no más de dos del mismo tipo si hay alternativas', () => {
    const culturales = [1, 2, 3, 4].map((n) => evento({ titulo: `Cultural ${n}`, fechaInicio: enDias(n), fechaFin: enDias(n) }));
    const deporte = evento({ titulo: 'Deporte', tipo: 'evento deportivo', fechaInicio: enDias(5), fechaFin: enDias(5) });
    const resultado = recomendarEventos([...culturales, deporte], perfil({ gustos: ['Cultura'] }), AHORA);
    expect(resultado).toHaveLength(4);
    expect(resultado.map((e) => e.titulo)).toEqual(['Cultural 1', 'Cultural 2', 'Deporte', 'Cultural 3']);
  });

  it('desempata por valoración, fecha y título de forma estable', () => {
    const b = evento({ titulo: 'B', fechaInicio: enDias(1), fechaFin: enDias(1) });
    const a = evento({ titulo: 'A', fechaInicio: enDias(1), fechaFin: enDias(1) });
    expect(recomendarEventos([b, a], perfil(), AHORA).map((e) => e.titulo)).toEqual(['A', 'B']);
  });

  it('devuelve una lista vacía sin candidatos', () => {
    expect(recomendarEventos([], perfil({ gustos: ['Cultura'] }), AHORA)).toEqual([]);
  });
});

describe('diversificarPorTipo', () => {
  it('completa en orden cuando no hay variedad suficiente', () => {
    const iguales = [1, 2, 3].map((n) => ({ tipo: 'festividad', n }));
    expect(diversificarPorTipo(iguales, 3, 2).map((e) => e.n)).toEqual([1, 2, 3]);
  });
});

describe('similares', () => {
  const lugarNorte = { _id: 'lugar-1', nombre: 'Teatro', zona: 'Norte', categorias: ['Cultura'] };
  const otroNorte = { _id: 'lugar-2', nombre: 'Plaza', zona: 'Norte', categorias: ['Relax'] };
  const lugarSur = { _id: 'lugar-3', nombre: 'Playa', zona: 'Sur', categorias: ['Playa'] };

  it('suma tipo, lugar, categorías y cercanía en fechas', () => {
    const base = evento({ lugarInfo: lugarNorte, fechaInicio: enDias(5), fechaFin: enDias(5) });
    const gemelo = evento({ lugarInfo: lugarNorte, fechaInicio: enDias(7), fechaFin: enDias(7) });
    // tipo (3) + lugar (2) + 1 categoría compartida (0,5) + ≤7 días (1)
    expect(calcularRelevancia(base, gemelo)).toBe(6.5);
  });

  it('reconoce el mismo lugar aunque la referencia llegue como string u objeto', () => {
    const base = evento({ tipo: 'gastronomía', lugarReferencia: 'lugar-9', fechaInicio: enDias(1), fechaFin: enDias(1) });
    const candidato = evento({ tipo: 'evento deportivo', lugarReferencia: { _id: 'lugar-9', nombre: 'X' }, fechaInicio: enDias(60), fechaFin: enDias(60) });
    expect(calcularRelevancia(base, candidato)).toBe(2);
  });

  it('puntúa la misma zona solo si es otro lugar y tolera lugares ausentes', () => {
    const base = evento({ tipo: 'gastronomía', lugarInfo: lugarNorte, fechaInicio: enDias(1), fechaFin: enDias(1) });
    const mismaZona = evento({ tipo: 'evento deportivo', lugarInfo: otroNorte, fechaInicio: enDias(60), fechaFin: enDias(60) });
    const sinLugar = evento({ tipo: 'evento deportivo', lugarInfo: null, lugarReferencia: null, fechaInicio: enDias(60), fechaFin: enDias(60) });
    expect(calcularRelevancia(base, mismaZona)).toBe(1);
    expect(calcularRelevancia(base, sinLugar)).toBe(0);
    expect(calcularRelevancia(evento({ tipo: undefined, lugarInfo: null }), evento({ tipo: undefined }))).toBe(1);
  });

  it('excluye el propio evento y los pasados, y ordena por relevancia', () => {
    const base = evento({ _id: 'base', lugarInfo: lugarNorte, fechaInicio: enDias(5), fechaFin: enDias(5) });
    const mismo = { ...base };
    const pasado = evento({ titulo: 'Pasado', lugarInfo: lugarNorte, fechaInicio: enDias(-5), fechaFin: enDias(-4) });
    const parecido = evento({ titulo: 'Parecido', lugarInfo: lugarNorte, fechaInicio: enDias(6), fechaFin: enDias(6) });
    const distinto = evento({ titulo: 'Distinto', tipo: 'gastronomía', lugarInfo: lugarSur, fechaInicio: enDias(2), fechaFin: enDias(2) });
    const mismaZona = evento({ titulo: 'Misma zona', tipo: 'evento local', lugarInfo: otroNorte, fechaInicio: enDias(40), fechaFin: enDias(40) });

    const resultado = eventosSimilares(base, [mismo, pasado, distinto, mismaZona, parecido], AHORA);
    expect(resultado.map((e) => e.titulo)).toEqual(['Parecido', 'Misma zona', 'Distinto']);
    expect(resultado[0]?.relevancia).toBeGreaterThan(resultado[1]!.relevancia);
  });
});

describe('búsqueda y filtros', () => {
  it('ignora tildes y mayúsculas en ambos sentidos', () => {
    const regex = construirRegexBusqueda('musica canaria');
    expect(regex?.test('Premios de la Música Canaria')).toBe(true);
    expect(construirRegexBusqueda('MÚSICA')?.test('musica')).toBe(true);
    expect(construirRegexBusqueda('ano')?.test('Año Nuevo')).toBe(true);
  });

  it('"americas" encuentra "Américas" en el evento y en su lugar', () => {
    const regex = construirRegexBusqueda('americas');
    expect(regex?.test('Spring Surfest Las Américas Pro 2026')).toBe(true);
    expect(regex?.test('Playa de Las Américas (La Izquierda)')).toBe(true);
    expect(construirRegexBusqueda('Américas')?.test('Las Americas')).toBe(true);
  });

  it('funciona con texto Unicode descompuesto (NFD) en la búsqueda o en los datos', () => {
    const nfd = 'Las Américas'.normalize('NFD');
    expect(construirRegexBusqueda('americas')?.test(nfd)).toBe(true);
    expect(construirRegexBusqueda('Américas'.normalize('NFD'))?.test('Las Américas')).toBe(true);
    expect(construirRegexBusqueda('Américas'.normalize('NFD'))?.test(nfd)).toBe(true);
  });

  it('trata los metacaracteres como texto literal', () => {
    const regex = construirRegexBusqueda('[Norte] (2026)');
    expect(regex?.test('Festival [Norte] (2026)')).toBe(true);
    expect(regex?.test('Festival N')).toBe(false);
    expect(construirRegexBusqueda('.*')?.test('cualquier cosa')).toBe(false);
  });

  it('devuelve null para texto vacío o no textual', () => {
    expect(construirRegexBusqueda('   ')).toBeNull();
    expect(construirRegexBusqueda(undefined)).toBeNull();
    expect(construirRegexBusqueda(['a'])).toBeNull();
  });

  it('normaliza el tipo recibido por query', () => {
    expect(normalizarTipo('  Festividad ')).toBe('festividad');
    expect(normalizarTipo('')).toBeNull();
    expect(normalizarTipo(['festividad'])).toBeNull();
  });
});
