import type { TipoEvento } from '../models/evento.model';
import {
  esAccesibilidadValida,
  factorAccesibilidad,
  factorPresupuesto,
  filtrarCategoriasValidas,
  OPCIONES_PRESUPUESTO,
  esZonaValida,
  type CategoriaTaxonomia,
  type PerfilViajeroNormalizado,
  type Presupuesto
} from '../constants/taxonomia';

/* =========================================================================
 * Algoritmo de eventos (SCRUM-106).
 * Lógica pura (sin Mongo ni Express) para poder probarla con fechas fijas:
 *   - vigencia: un evento está en curso, es próximo o ya pasó;
 *   - proximidad: los eventos en curso o que empiezan pronto pesan más;
 *   - afinidad: gustos del usuario contra la categoría del tipo de evento
 *     y las categorías del lugar, ajustada por presupuesto y movilidad;
 *   - similitud: tipo, lugar, zona, categorías y cercanía en el calendario.
 * Todos los campos opcionales (tipo, lugar, reseñas, fechaFin…) se toleran nulos.
 * ========================================================================= */

export const DIA_MS = 86_400_000;

export const TIPOS_EVENTO: readonly TipoEvento[] = [
  'festividad',
  'actividad cultural',
  'evento local',
  'evento deportivo',
  'gastronomía'
];

/** Categorías de la taxonomía con las que se relaciona cada tipo de evento. */
export const CATEGORIAS_POR_TIPO: Record<TipoEvento, CategoriaTaxonomia[]> = {
  festividad: ['Cultura', 'Ocio Temático'],
  'actividad cultural': ['Cultura'],
  'evento local': ['Cultura', 'Ocio Temático'],
  'evento deportivo': ['Deportes'],
  gastronomía: ['Gastronomía']
};

/** Valoración (0..1) que se asume para eventos sin reseñas: neutra, ni premia ni hunde. */
export const VALORACION_NEUTRA = 0.6;
/** Días en los que un evento próximo conserva la proximidad máxima. */
export const DIAS_PROXIMIDAD_MAXIMA = 3;
/** A partir de estos días un evento ya no suma por proximidad. */
export const DIAS_HORIZONTE = 60;

const PESO_AFINIDAD = 0.8;
const PESO_PROXIMIDAD = 0.2;
const MAX_POR_TIPO_RECOMENDADOS = 2;

export type EstadoTemporal = 'en-curso' | 'proximo' | 'pasado';

export interface LugarEventoInfo {
  _id?: unknown;
  nombre?: unknown;
  categorias?: unknown;
  zona?: unknown;
  presupuesto?: unknown;
  accesibilidad?: unknown;
}

/** Forma mínima de un evento tal y como sale de la agregación (con su lugar ya resuelto). */
export interface EventoCandidato {
  _id: unknown;
  titulo?: unknown;
  tipo?: unknown;
  fechaInicio?: unknown;
  fechaFin?: unknown;
  lugarReferencia?: unknown;
  lugarInfo?: LugarEventoInfo | null;
  cantidadResenas?: unknown;
  promedioValoracion?: unknown;
}

// ---------------------------------------------------------------- Normalización

export function esTipoEvento(valor: unknown): valor is TipoEvento {
  return typeof valor === 'string' && (TIPOS_EVENTO as readonly string[]).includes(valor);
}

/** Convierte Date / ISO / timestamp a Date válida, o null. */
export function aFecha(valor: unknown): Date | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const fecha = valor instanceof Date ? valor : new Date(valor as string | number);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/**
 * Intervalo real del evento. Sin fechaFin (o con fechaFin anterior al inicio)
 * se considera un evento de un único momento: fin = inicio.
 */
export function intervaloEvento(evento: Pick<EventoCandidato, 'fechaInicio' | 'fechaFin'>) {
  const inicio = aFecha(evento.fechaInicio);
  const finBruto = aFecha(evento.fechaFin);
  if (!inicio && !finBruto) return null;
  const inicioReal = inicio ?? finBruto!;
  const finReal = finBruto && finBruto.getTime() >= inicioReal.getTime() ? finBruto : inicioReal;
  return { inicio: inicioReal, fin: finReal };
}

export function estadoTemporal(
  evento: Pick<EventoCandidato, 'fechaInicio' | 'fechaFin'>,
  ahora: Date
): EstadoTemporal | null {
  const intervalo = intervaloEvento(evento);
  if (!intervalo) return null;
  if (intervalo.fin.getTime() < ahora.getTime()) return 'pasado';
  if (intervalo.inicio.getTime() <= ahora.getTime()) return 'en-curso';
  return 'proximo';
}

/** Vigente = en curso o próximo (con fechas válidas). */
export function esVigente(evento: Pick<EventoCandidato, 'fechaInicio' | 'fechaFin'>, ahora: Date) {
  const estado = estadoTemporal(evento, ahora);
  return estado === 'en-curso' || estado === 'proximo';
}

/**
 * Proximidad (0..1): 1 si está en curso o empieza en los próximos días,
 * decrece linealmente hasta 0 en el horizonte; 0 si ya pasó o no tiene fechas.
 */
export function factorProximidad(
  evento: Pick<EventoCandidato, 'fechaInicio' | 'fechaFin'>,
  ahora: Date
): number {
  const estado = estadoTemporal(evento, ahora);
  if (estado === 'en-curso') return 1;
  if (estado !== 'proximo') return 0;
  const dias = (intervaloEvento(evento)!.inicio.getTime() - ahora.getTime()) / DIA_MS;
  if (dias <= DIAS_PROXIMIDAD_MAXIMA) return 1;
  const restante = 1 - (dias - DIAS_PROXIMIDAD_MAXIMA) / (DIAS_HORIZONTE - DIAS_PROXIMIDAD_MAXIMA);
  return Math.max(0, Math.min(1, restante));
}

/** Categorías del evento: las de su tipo más las del lugar donde se celebra (sin duplicados). */
export function categoriasEvento(evento: Pick<EventoCandidato, 'tipo' | 'lugarInfo'>): CategoriaTaxonomia[] {
  const deTipo = (esTipoEvento(evento.tipo) ? CATEGORIAS_POR_TIPO[evento.tipo] : undefined) ?? [];
  return filtrarCategoriasValidas([...deTipo, ...filtrarCategoriasValidas(evento.lugarInfo?.categorias)]);
}

/** Nº de categorías del evento que coinciden con los gustos del usuario. */
export function contarCoincidencias(evento: Pick<EventoCandidato, 'tipo' | 'lugarInfo'>, gustos: readonly string[] = []) {
  return categoriasEvento(evento).filter((c) => gustos.includes(c)).length;
}

/** Valoración media normalizada (0..1). Sin reseñas → valor neutro. */
export function valoracionNormalizada(
  evento: Pick<EventoCandidato, 'promedioValoracion' | 'cantidadResenas'>
): number {
  const promedio = Number(evento.promedioValoracion);
  const cantidad = Number(evento.cantidadResenas);
  if (!Number.isFinite(promedio) || promedio <= 0) return VALORACION_NEUTRA;
  if (Number.isFinite(cantidad) && cantidad <= 0) return VALORACION_NEUTRA;
  return Math.min(5, Math.max(1, promedio)) / 5;
}

function presupuestoValido(valor: unknown): Presupuesto | undefined {
  return typeof valor === 'string' && (OPCIONES_PRESUPUESTO as readonly string[]).includes(valor)
    ? (valor as Presupuesto)
    : undefined;
}

/**
 * Afinidad (0..100) entre un evento y el perfil del usuario:
 *   70 % coincidencia de gustos (satura con 2 coincidencias, para no castigar
 *   perfiles con muchos gustos) + 30 % valoración, multiplicado por los factores
 *   de presupuesto y accesibilidad del lugar. Sin gustos, solo cuenta la valoración.
 */
export function calcularAfinidad(evento: EventoCandidato, perfil: PerfilViajeroNormalizado): number {
  const gustos = perfil.gustos ?? [];
  const valoracion = valoracionNormalizada(evento);

  let base = valoracion;
  if (gustos.length > 0) {
    const coincidencias = contarCoincidencias(evento, gustos);
    const ratio = Math.min(coincidencias, 2) / Math.min(gustos.length, 2);
    base = 0.7 * ratio + 0.3 * valoracion;
  }

  const lugar = evento.lugarInfo;
  const fPresupuesto = factorPresupuesto(presupuestoValido(lugar?.presupuesto), perfil.presupuesto);
  const accesibilidad = lugar?.accesibilidad;
  const fAccesibilidad = factorAccesibilidad(
    esAccesibilidadValida(accesibilidad) ? accesibilidad : undefined,
    perfil.nivelMovilidad
  );

  return Math.round(Math.max(0, Math.min(1, base * fPresupuesto * fAccesibilidad)) * 100);
}

// ---------------------------------------------------------------- Orden estable

function tiempoInicio(evento: EventoCandidato) {
  return intervaloEvento(evento)?.inicio.getTime() ?? Number.POSITIVE_INFINITY;
}

function numero(valor: unknown) {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

function compararDesempate(a: EventoCandidato, b: EventoCandidato) {
  return (
    numero(b.promedioValoracion) - numero(a.promedioValoracion) ||
    tiempoInicio(a) - tiempoInicio(b) ||
    String(a.titulo ?? '').localeCompare(String(b.titulo ?? ''), 'es')
  );
}

/**
 * Reordena para que no haya más de `maxPorTipo` eventos del mismo tipo en los
 * primeros `limite` puestos; si no hay variedad suficiente se completa en orden.
 */
export function diversificarPorTipo<T extends { tipo?: unknown }>(ordenados: T[], limite: number, maxPorTipo: number): T[] {
  const elegidos: T[] = [];
  const aplazados: T[] = [];
  const cuenta = new Map<string, number>();
  for (const item of ordenados) {
    const clave = esTipoEvento(item.tipo) ? item.tipo : 'otros';
    const usados = cuenta.get(clave) ?? 0;
    if (elegidos.length < limite && usados < maxPorTipo) {
      elegidos.push(item);
      cuenta.set(clave, usados + 1);
    } else {
      aplazados.push(item);
    }
  }
  return [...elegidos, ...aplazados];
}

// ---------------------------------------------------------------- Recomendados

export type EventoRecomendado<T extends EventoCandidato> = T & { afinidad: number };

/**
 * Top de eventos vigentes para un perfil. Se ordena por una puntuación interna
 * (80 % afinidad + 20 % proximidad) y se diversifica por tipo. La afinidad
 * expuesta al cliente sigue siendo 0..100.
 */
export function recomendarEventos<T extends EventoCandidato>(
  candidatos: T[],
  perfil: PerfilViajeroNormalizado,
  ahora: Date,
  limite = 4
): EventoRecomendado<T>[] {
  const puntuados = candidatos
    .filter((evento) => esVigente(evento, ahora))
    .map((evento) => {
      const afinidad = calcularAfinidad(evento, perfil);
      const puntuacion = PESO_AFINIDAD * (afinidad / 100) + PESO_PROXIMIDAD * factorProximidad(evento, ahora);
      return { evento: { ...evento, afinidad }, puntuacion };
    })
    .sort(
      (a, b) =>
        b.puntuacion - a.puntuacion ||
        b.evento.afinidad - a.evento.afinidad ||
        compararDesempate(a.evento, b.evento)
    )
    .map(({ evento }) => evento);

  return diversificarPorTipo(puntuados, limite, MAX_POR_TIPO_RECOMENDADOS).slice(0, limite);
}

// ---------------------------------------------------------------- Similares

function idLugar(evento: EventoCandidato): string | null {
  const ref = evento.lugarInfo?._id ?? evento.lugarReferencia;
  if (ref === null || ref === undefined || ref === '') return null;
  if (typeof ref === 'object' && '_id' in (ref as object)) {
    const anidado = (ref as { _id?: unknown })._id;
    return anidado === null || anidado === undefined ? null : String(anidado);
  }
  return String(ref);
}

/**
 * Relevancia de `candidato` respecto a `base`:
 *   +3 mismo tipo · +2 mismo lugar · +1 misma zona (si es otro lugar)
 *   +0,5 por categoría compartida (máx. +1)
 *   +1 si empieza a ≤7 días del evento base, +0,5 si a ≤30 días.
 */
export function calcularRelevancia(base: EventoCandidato, candidato: EventoCandidato): number {
  let relevancia = 0;

  if (esTipoEvento(base.tipo) && base.tipo === candidato.tipo) relevancia += 3;

  const lugarBase = idLugar(base);
  const lugarCandidato = idLugar(candidato);
  const mismoLugar = lugarBase !== null && lugarBase === lugarCandidato;
  if (mismoLugar) {
    relevancia += 2;
  } else {
    const zonaBase = base.lugarInfo?.zona;
    if (esZonaValida(zonaBase) && zonaBase === candidato.lugarInfo?.zona) relevancia += 1;
  }

  const categoriasBase = categoriasEvento(base);
  const compartidas = categoriasEvento(candidato).filter((c) => categoriasBase.includes(c)).length;
  relevancia += Math.min(compartidas * 0.5, 1);

  const inicioBase = intervaloEvento(base)?.inicio;
  const inicioCandidato = intervaloEvento(candidato)?.inicio;
  if (inicioBase && inicioCandidato) {
    const dias = Math.abs(inicioCandidato.getTime() - inicioBase.getTime()) / DIA_MS;
    if (dias <= 7) relevancia += 1;
    else if (dias <= 30) relevancia += 0.5;
  }

  return relevancia;
}

/** Eventos vigentes parecidos a `base` (excluido él mismo), más relevantes primero. */
export function eventosSimilares<T extends EventoCandidato>(
  base: EventoCandidato,
  candidatos: T[],
  ahora: Date,
  limite = 3
): (T & { relevancia: number })[] {
  const idBase = String(base._id);
  return candidatos
    .filter((evento) => String(evento._id) !== idBase && esVigente(evento, ahora))
    .map((evento) => ({ ...evento, relevancia: calcularRelevancia(base, evento) }))
    .sort((a, b) => b.relevancia - a.relevancia || compararDesempate(a, b))
    .slice(0, limite);
}

// ---------------------------------------------------------------- Búsqueda

const VARIANTES_ACENTOS: Record<string, string> = {
  a: 'aáàäâ',
  e: 'eéèëê',
  i: 'iíìïî',
  o: 'oóòöô',
  u: 'uúùüû',
  n: 'nñ'
};

/**
 * Diacríticos combinados (U+0300–U+036F) opcionales tras cada letra con variantes.
 * Van como caracteres literales y no como "̀": el motor PCRE de MongoDB no
 * entiende la sintaxis \uXXXX de JavaScript y devolvería un error.
 */
const MARCAS_COMBINADAS = '[̀-ͯ]*';

const MAPA_BASE = new Map<string, string>();
for (const [base, variantes] of Object.entries(VARIANTES_ACENTOS)) {
  for (const variante of variantes) MAPA_BASE.set(variante, base);
}

/**
 * Expresión regular literal (sin metacaracteres) que ignora mayúsculas y tildes:
 * "musica" encuentra "Música" y "[norte]" busca el texto literal.
 * Devuelve null si el texto está vacío.
 */
export function construirRegexBusqueda(texto: unknown): RegExp | null {
  if (typeof texto !== 'string') return null;
  // NFC une "e" + tilde combinada (texto pegado, macOS…) en "é" antes de construir el patrón
  const limpio = texto.normalize('NFC').trim().replace(/\s+/g, ' ').slice(0, 100);
  if (!limpio) return null;
  let patron = '';
  for (const caracter of limpio) {
    const base = MAPA_BASE.get(caracter.toLowerCase());
    // Tras la vocal se aceptan tildes combinadas por si el dato guardado está en NFD
    if (base) patron += `[${VARIANTES_ACENTOS[base]}]${MARCAS_COMBINADAS}`;
    else patron += caracter.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
  }
  return new RegExp(patron, 'i');
}

/** Normaliza el parámetro `tipo` de la consulta (trim + minúsculas). */
export function normalizarTipo(tipo: unknown): string | null {
  if (typeof tipo !== 'string') return null;
  const limpio = tipo.trim().toLowerCase();
  return limpio === '' ? null : limpio;
}
