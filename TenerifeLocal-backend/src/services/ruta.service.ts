import { Lugar } from '../models/lugar.model';
import { Evento } from '../models/evento.model';
import { Usuario } from '../models/usuario.model';
import type { TipoActividad } from '../models/ruta.model';
import {
  normalizarPerfilLectura,
  esZonaValida,
  factorPresupuesto,
  factorAccesibilidad,
  type AccesibilidadLugar,
  type Compania,
  type NivelMovilidad,
  type Presupuesto,
  type ZonaTenerife
} from '../constants/taxonomia';
import {
  distanciaKm,
  resolverCoordenadasTexto,
  dentroDeTenerife,
  type Coordenadas
} from '../utils/geoTenerife';
import {
  factorMedioZona,
  factorTrafico,
  franjaTraficoEn,
  franjasTraficoZona,
  nivelTrafico,
  tipoDiaTrafico,
  type NivelTrafico
} from './trafico.service';

export type { Compania, NivelMovilidad, Presupuesto, ZonaTenerife, AccesibilidadLugar };

/* =========================================================================
 * Sistema de Rutas: planificador de itinerarios multi-día.
 * Agrupa paradas en 1 zona principal por día, respeta horarioApertura y
 * horarioCierre, tiene en cuenta el perfil completo (gustos, compañía,
 * hijos, presupuesto, movilidad) y encadena paradas por cercanía geográfica.
 * ========================================================================= */

// ---------------------------------------------------------------- Constantes

export const ZONA_HORARIA = 'Atlantic/Canary';
export const MAX_DIAS_RUTA = 14;

export const DURACION_VISITA_POR_DEFECTO = 90;
export const DURACION_MAXIMA_VISITA = 180;
export const DURACION_COMIDA = 75;
/** Comida más breve cuando un evento con hora fija no deja hueco para la completa */
export const DURACION_COMIDA_BREVE = 60;
export const DURACION_EVENTO_EN_CURSO = 120;
export const DURACION_MAXIMA_EVENTO_FIJO = 240;
export const DESPLAZAMIENTO = 30;
const PASO = 15;

export const INICIO_DIA = 8 * 60;      // 08:00
export const FIN_DIA = 23 * 60 + 59;   // 23:59
const HORA_EVENTO_EN_CURSO = 18 * 60;  // 18:00
const INICIO_TARDE_TEMPRANA = 15 * 60 + 45; // 15:45 para visitas largas que cierran pronto (18:30-19:00)

export const FRANJAS = {
  manana: { inicio: 10 * 60, fin: 14 * 60 },
  comida: { objetivo: 14 * 60, min: 13 * 60 + 30, max: 15 * 60 + 30 },
  tarde: { inicio: 16 * 60 + 30, fin: 21 * 60 }
} as const;

export const MAX_LUGARES_POR_DIA: Record<NivelMovilidad, number> = {
  reducida: 2,
  estandar: 3,
  alta: 4
};

export const MAX_EVENTOS_POR_DIA = 2;

/** A partir de esta hora local ya no se puede empezar una ruta "hoy" (SCRUM-119). */
export const ULTIMA_HORA_INICIO_HOY = 20 * 60;
/** Margen mínimo desde "ahora" para la primera parada de una ruta que empieza hoy. */
export const MARGEN_PREAVISO = 30;
/** Un lugar que comparte categoría principal con otra parada del día solo se prefiere si
 *  la alternativa variada puntúa menos de este porcentaje de él (SCRUM-102). */
const UMBRAL_VARIEDAD = 0.75;
/** Umbral mínimo de puntuación para intercalar rojo/turquesa sin pasar por encima de favoritos. */
const UMBRAL_INTERCALADO = 0.78;
/** Bonificación de los eventos puntuales frente a los de varios días (pueden verse otro día). */
const BONUS_EVENTO_PUNTUAL = 0.25;
/** Bonificación de zona por tener un restaurante real disponible para la comida. */
const BONUS_ZONA_CON_RESTAURANTE = 0.15;
/** Minutos fijos de cada trayecto (aparcar y llegar a pie) además de la conducción. */
export const APARCAMIENTO = 10;
/** Minutos de conducción por km en línea recta (carreteras de montaña y costa incluidas). */
export const MINUTOS_POR_KM = 1.4;
/** Desvío máximo (km) que se acepta solo para ir a comer a un restaurante concreto. */
export const MAX_DESVIO_COMIDA_KM = 15;
/** Valoración (0..1) que se asume para lugares sin reseñas: neutra, ni premia ni hunde. */
export const VALORACION_NEUTRA = 0.6;
/** Reseñas "virtuales" con valoración neutra que suavizan medias con muy pocas reseñas. */
const PESO_PRIOR_VALORACION = 3;
/** Peso del tráfico estimado al decidir qué zona se visita cada día. */
const PESO_TRAFICO_ZONA = 0.5;

/**
 * Reloj de la aplicación. Se puede sustituir en los tests para que la validación de
 * "fechas pasadas" no dependa del día en que se ejecuten.
 */
export const reloj = { ahora: (): Date => new Date() };

/** Tiempos orientativos de desplazamiento + aparcamiento en coche (minutos). */
export const TIEMPOS_ENTRE_ZONAS: Record<ZonaTenerife, Record<ZonaTenerife, number>> = {
  Anaga: { Anaga: 30, Norte: 45, Sur: 60, Teide: 75, Oeste: 75 },
  Norte: { Anaga: 45, Norte: 30, Sur: 75, Teide: 60, Oeste: 45 },
  Sur:   { Anaga: 60, Norte: 75, Sur: 30, Teide: 60, Oeste: 45 },
  Teide: { Anaga: 75, Norte: 60, Sur: 60, Teide: 30, Oeste: 60 },
  Oeste: { Anaga: 75, Norte: 45, Sur: 45, Teide: 60, Oeste: 30 }
};

/** Zonas vecinas ordenadas por cercanía (usadas solo si una zona se queda sin paradas). */
export const ZONAS_VECINAS: Record<ZonaTenerife, ZonaTenerife[]> = {
  Anaga: ['Norte', 'Sur'],
  Norte: ['Oeste', 'Anaga', 'Teide'],
  Sur:   ['Oeste', 'Teide', 'Anaga'],
  Teide: ['Norte', 'Sur', 'Oeste'],
  Oeste: ['Norte', 'Sur', 'Teide']
};

export function tiempoDesplazamiento(zonaA?: ZonaTenerife, zonaB?: ZonaTenerife): number {
  if (!zonaA || !zonaB) return DESPLAZAMIENTO;
  return TIEMPOS_ENTRE_ZONAS[zonaA]?.[zonaB] ?? DESPLAZAMIENTO;
}

function franjasParaMovilidad(movilidad?: NivelMovilidad) {
  if (movilidad === 'alta') {
    return {
      manana: { inicio: 9 * 60, fin: 13 * 60 + 30 },
      tarde: { inicio: 16 * 60, fin: 21 * 60 + 30 }
    };
  }
  return {
    manana: { inicio: FRANJAS.manana.inicio, fin: 13 * 60 + 30 },
    tarde: FRANJAS.tarde
  };
}

// --------------------------------------------------------------------- Tipos

export interface PerfilRuta {
  gustos: string[];
  compania?: Compania | undefined;
  hijos?: boolean | undefined;
  presupuesto?: Presupuesto | undefined;
  nivelMovilidad?: NivelMovilidad | undefined;
}

export interface LugarCandidato {
  id: string;
  nombre: string;
  descripcion?: string | undefined;
  direccion?: string | undefined;
  zona?: ZonaTenerife | undefined;
  etiquetaVisual?: 'rojo' | 'turquesa' | undefined;
  categorias: string[];
  datosLogisticos?: {
    horarioApertura?: string | undefined;
    horarioCierre?: string | undefined;
    tiempoEstimadoVisita?: number | undefined;
  } | undefined;
  promedioValoracion?: number | undefined;
  cantidadResenas?: number | undefined;
  presupuesto?: Presupuesto | undefined;
  accesibilidad?: AccesibilidadLugar | undefined;
  /** Coordenadas guardadas del lugar; si faltan se deducen del nombre y la dirección */
  coordenadas?: Coordenadas | undefined;
}

export interface EventoCandidato {
  id: string;
  titulo: string;
  tipo?: string | undefined;
  descripcion?: string | undefined;
  fechaInicio: Date;
  fechaFin: Date;
  lugar?: {
    id?: string | undefined;
    nombre?: string | undefined;
    direccion?: string | undefined;
    zona?: ZonaTenerife | undefined;
    categorias?: string[] | undefined;
    coordenadas?: Coordenadas | undefined;
    datosLogisticos?: {
      horarioApertura?: string | undefined;
      horarioCierre?: string | undefined;
    } | undefined;
  } | undefined;
}

export interface ActividadPlan {
  horaInicio: string;
  horaFin: string;
  tipo: TipoActividad;
  titulo: string;
  descripcion?: string;
  ubicacion?: string;
  referenciaId?: string;
  etiquetaVisual?: 'rojo' | 'turquesa';
  /** Ubicación de la parada para el mapa (si se conoce) */
  coordenadas?: Coordenadas;
}

export interface DiaPlan {
  diaNumero: number;
  fecha: Date;
  zona?: ZonaTenerife;
  actividades: ActividadPlan[];
  /** Tráfico estimado en los desplazamientos del día */
  trafico?: TraficoDia;
}

export interface TraficoDia {
  nivel: NivelTrafico;
  aviso?: string;
}

/** Dónde está una parada, con la precisión que se conozca. */
export interface Ubicacion {
  zona?: ZonaTenerife | undefined;
  coordenadas?: Coordenadas | null | undefined;
}

interface Bloque extends Ubicacion {
  inicio: number;
  fin: number;
  actividad: ActividadPlan;
}

export type ResultadoValidacion =
  | { ok: true; inicio: string; fin: string; dias: string[] }
  | { ok: false; error: string };

// ------------------------------------------------------- Utilidades de fecha

const formateadorLocal = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

export function partesLocales(fecha: Date): { dia: string; minutos: number } {
  const p: Record<string, string> = {};
  for (const parte of formateadorLocal.formatToParts(fecha)) p[parte.type] = parte.value;
  return {
    dia: `${p.year}-${p.month}-${p.day}`,
    minutos: Number(p.hour) * 60 + Number(p.minute)
  };
}

export function normalizarFecha(valor: unknown): string | null {
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const d = new Date(`${valor}T00:00:00.000Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== valor) return null;
    return valor;
  }
  if (typeof valor === 'string' || valor instanceof Date) {
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return null;
    return partesLocales(d).dia;
  }
  return null;
}

export function diaADate(dia: string): Date {
  return new Date(`${dia}T12:00:00.000Z`);
}

export function listarDias(inicio: string, fin: string): string[] {
  const dias: string[] = [];
  const cursor = diaADate(inicio);
  const limite = diaADate(fin);
  while (cursor <= limite) {
    dias.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dias;
}

/** Día de hoy (YYYY-MM-DD) en la hora local de Canarias. */
export function hoyLocal(ahora: Date = reloj.ahora()): string {
  return partesLocales(ahora).dia;
}

function diferenciaDias(inicio: string, fin: string): number {
  return Math.round((diaADate(fin).getTime() - diaADate(inicio).getTime()) / 86_400_000);
}

export interface OpcionesValidacion {
  ahora?: Date;
}

export function validarFechasRuta(
  fechaInicio: unknown,
  fechaFin: unknown,
  opciones: OpcionesValidacion = {}
): ResultadoValidacion {
  if (fechaInicio === undefined || fechaInicio === null || fechaInicio === '' ||
      fechaFin === undefined || fechaFin === null || fechaFin === '') {
    return { ok: false, error: 'Debes indicar fechaInicio y fechaFin.' };
  }
  const inicio = normalizarFecha(fechaInicio);
  const fin = normalizarFecha(fechaFin);
  if (!inicio || !fin) {
    return { ok: false, error: 'Las fechas no son válidas. Usa el formato YYYY-MM-DD.' };
  }
  if (fin < inicio) {
    return { ok: false, error: 'La fechaFin debe ser igual o posterior a la fechaInicio.' };
  }
  if (opciones.ahora) {
    const ahora = partesLocales(opciones.ahora);
    if (inicio < ahora.dia) {
      return { ok: false, error: `La fecha de inicio no puede ser anterior a hoy (${ahora.dia}).` };
    }
    if (inicio === ahora.dia && ahora.minutos >= ULTIMA_HORA_INICIO_HOY) {
      return {
        ok: false,
        error: 'Ya es tarde para empezar la ruta hoy. Elige una fecha de inicio a partir de mañana.'
      };
    }
  }
  if (diferenciaDias(inicio, fin) + 1 > MAX_DIAS_RUTA) {
    return { ok: false, error: `La ruta no puede superar los ${MAX_DIAS_RUTA} días.` };
  }
  return { ok: true, inicio, fin, dias: listarDias(inicio, fin) };
}

// ------------------------------------------------------- Utilidades de horas

export function minutosAHora(minutos: number): string {
  const m = Math.max(0, Math.min(Math.round(minutos), FIN_DIA));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function horaAMinutos(hora: string | undefined | null): number | null {
  if (!hora || typeof hora !== 'string') return null;
  const match = hora.trim().match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*h?$/i);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2] ?? 0);
  if (h > 24 || m > 59) return null;
  return Math.min(h * 60 + m, 24 * 60);
}

/**
 * Minutos necesarios para ir de una parada a otra:
 *  - con coordenadas de ambas, según la distancia real (una misma zona puede tener
 *    40 km de punta a punta, p. ej. Güímar → Adeje en el Sur);
 *  - si no, con la tabla orientativa entre zonas distintas;
 *  - si tampoco se conocen las zonas, solo el margen mínimo.
 * Con `dia` y `salida` se aplica el tráfico estimado a la parte de conducción.
 * Nunca devuelve menos que `margenMinimo`.
 */
export function minutosTrayecto(
  origen: Ubicacion,
  destino: Ubicacion,
  margenMinimo = 0,
  dia?: string,
  salida?: number
): number {
  let base = 0;
  if (origen.coordenadas && destino.coordenadas) {
    const km = distanciaKm(origen.coordenadas, destino.coordenadas);
    base = km < 0.5 ? 0 : APARCAMIENTO + km * MINUTOS_POR_KM;
  } else if (origen.zona && destino.zona && origen.zona !== destino.zona) {
    base = tiempoDesplazamiento(origen.zona, destino.zona);
  }
  if (base > APARCAMIENTO && dia && salida !== undefined) {
    const factor = factorTrafico(dia, salida, [origen.zona, destino.zona]);
    base = APARCAMIENTO + (base - APARCAMIENTO) * factor;
  }
  return Math.max(margenMinimo, Math.ceil(base / 5) * 5);
}

/**
 * Comprueba si [inicio, fin) choca con algún bloque contando el trayecto en cada
 * sentido (bloque → candidato y candidato → bloque), que con tráfico puede diferir.
 */
export function haySolape(
  bloques: Bloque[],
  inicio: number,
  fin: number,
  margenMinimo = 0,
  destino?: ZonaTenerife | Ubicacion,
  dia?: string
): boolean {
  const lugar: Ubicacion = typeof destino === 'string' ? { zona: destino } : (destino ?? {});
  return bloques.some(b => {
    const ida = minutosTrayecto(b, lugar, margenMinimo, dia, b.fin);
    const vuelta = minutosTrayecto(lugar, b, margenMinimo, dia, fin);
    return inicio < b.fin + ida && fin + vuelta > b.inicio;
  });
}

// ------------------------------------------------------- Proximidad geográfica

/** Coordenadas guardadas si son válidas; si no, se deducen del nombre y la dirección. */
export function coordenadasDeLugar(lugar: Pick<LugarCandidato, 'nombre' | 'direccion' | 'coordenadas'>): Coordenadas | null {
  if (dentroDeTenerife(lugar.coordenadas)) return { lat: lugar.coordenadas.lat, lng: lugar.coordenadas.lng };
  return resolverCoordenadasTexto(lugar.nombre, lugar.direccion);
}

function coordenadasDeEvento(evento: EventoCandidato): Coordenadas | null {
  if (dentroDeTenerife(evento.lugar?.coordenadas)) return { ...evento.lugar!.coordenadas! };
  return resolverCoordenadasTexto(evento.lugar?.nombre ?? evento.titulo, evento.lugar?.direccion);
}

/** Factor de cercanía para paradas visitables dentro de la misma jornada (1.0 si ≤ 10 km). */
function factorProximidadVisita(distKm: number): number {
  if (distKm <= 10) return 1;
  if (distKm <= 25) return 1 - ((distKm - 10) / 15) * 0.25; // 1.0 → 0.75
  if (distKm <= 45) return 0.75 - ((distKm - 25) / 20) * 0.25; // 0.75 → 0.50
  return 0.4;
}

/**
 * Factor más estricto para comida según el desvío (km extra sobre el trayecto que se
 * haría igualmente). Por encima de MAX_DESVIO_COMIDA_KM el restaurante se descarta.
 */
function factorProximidadComida(desvioKm: number): number {
  if (desvioKm <= 4) return 1;
  if (desvioKm <= 8) return 1 - ((desvioKm - 4) / 4) * 0.3; // 1.0 → 0.70
  return Math.max(0.2, 0.7 - ((desvioKm - 8) / (MAX_DESVIO_COMIDA_KM - 8)) * 0.5); // 0.70 → 0.20
}

// ------------------------------------------------------- Gustos y puntuación

export function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

const SINONIMOS_GUSTOS: Record<string, string[]> = {
  'playa': ['playa', 'mar', 'costa', 'piscinas naturales', 'charcos'],
  'montana': ['montana', 'senderismo', 'naturaleza', 'volcan', 'mirador'],
  'ocio tematico': ['ocio', 'diversion', 'familia', 'parque', 'cine', 'evento local'],
  'monumentos y naturaleza': ['monumento', 'naturaleza', 'historia', 'patrimonio', 'mirador'],
  'con hijos': ['familia', 'ninos', 'diversion', 'parque', 'festividad'],
  'pareja': ['relax', 'romantico', 'mirador'],
  'deportes': ['deporte', 'deportivo', 'evento deportivo', 'senderismo', 'surf', 'buceo', 'kayak', 'escalada', 'aventura', 'ciclismo'],
  'relax': ['relax', 'spa', 'mar', 'charcos'],
  'cultura': ['cultura', 'historia', 'museo', 'arte', 'pueblos', 'patrimonio', 'actividad cultural', 'festividad'],
  'gastronomia': ['gastronomia', 'restaurante', 'comida', 'vino', 'bodega', 'mercado', 'guachinche']
};

const GUSTOS_NEUTROS = new Set(['soltero', 'soltera', 'soltero/a', 'sin hijos']);

function terminosDeGusto(gusto: string): string[] {
  const base = normalizarTexto(gusto);
  return [base, ...(SINONIMOS_GUSTOS[base] ?? [])];
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function empiezaPalabra(texto: string, prefijo: string): boolean {
  return new RegExp(`(^|[\\s/,-])${escaparRegex(prefijo)}`).test(texto);
}

function coincide(termino: string, categoria: string): boolean {
  if (termino.length < 3 || categoria.length < 3) return termino === categoria;
  return termino === categoria || empiezaPalabra(categoria, termino) || empiezaPalabra(termino, categoria);
}

export function gustosRelevantes(gustos: string[]): string[] {
  const vistos = new Set<string>();
  return gustos.filter(g => {
    const n = normalizarTexto(g);
    if (!n || GUSTOS_NEUTROS.has(n) || vistos.has(n)) return false;
    vistos.add(n);
    return true;
  });
}

export function calcularAfinidad(categorias: string[], gustos: string[]): number {
  const relevantes = gustosRelevantes(gustos);
  if (relevantes.length === 0) return 0;
  const cats = categorias.map(normalizarTexto);
  const coincidencias = relevantes.filter(g =>
    terminosDeGusto(g).some(t => cats.some(c => coincide(t, c)))
  ).length;
  return coincidencias / relevantes.length;
}

const CATEGORIAS_EXIGENTES = ['senderismo', 'montana', 'escalada', 'barranco', 'aventura'];
const PALABRAS_NOMBRE_RESTAURANTE = [
  'restaurante',
  'guachinche',
  'tasca',
  'bodega',
  'meson',
  'asador',
  'cafeteria'
];
const CATEGORIAS_RESTAURANTE_EXPLICITAS = ['restaurante', 'comida', 'guachinche', 'tasca', 'bodega', 'cocina'];

export function esRestaurante(lugar: LugarCandidato): boolean {
  const nombreNorm = normalizarTexto(lugar.nombre);
  if (
    PALABRAS_NOMBRE_RESTAURANTE.some(p => nombreNorm.includes(p)) ||
    /(^|[\s-])bar([\s-]|$)/.test(nombreNorm)
  ) {
    return true;
  }
  const catsNorm = lugar.categorias.map(normalizarTexto);
  if (catsNorm.some(c => CATEGORIAS_RESTAURANTE_EXPLICITAS.some(r => c.includes(r)))) {
    return true;
  }
  return catsNorm.length === 1 && catsNorm[0] === 'gastronomia';
}

function esLugarNocturno(lugar: LugarCandidato): boolean {
  const apertura = horaAMinutos(lugar.datosLogisticos?.horarioApertura);
  const cierre = horaAMinutos(lugar.datosLogisticos?.horarioCierre);
  if (apertura !== null && apertura >= 18 * 60) return true;
  if (apertura !== null && cierre !== null && cierre <= apertura && apertura >= 16 * 60) return true;
  return false;
}

/** Ajuste multiplicativo según compañía (`solo`, `pareja`, `amigos`, `familia`) e `hijos`. */
export function factorCompania(lugar: LugarCandidato, perfil: PerfilRuta): number {
  if (!perfil.compania && perfil.hijos === undefined) return 1;

  const cats = lugar.categorias.map(normalizarTexto);
  let factor = 1;

  if (perfil.hijos === true || perfil.compania === 'familia') {
    if (esLugarNocturno(lugar)) factor *= 0.25;
    if (lugar.accesibilidad === 'baja') factor *= 0.6;
    if (
      lugar.accesibilidad !== 'baja' &&
      cats.some(c => c.includes('playa') || c.includes('ocio') || c.includes('monumentos'))
    ) {
      factor *= 1.12;
    }
    return factor;
  }

  if (perfil.compania === 'pareja') {
    if (cats.some(c => c.includes('relax') || c.includes('gastronomia') || c.includes('cultura'))) {
      factor *= 1.1;
    }
  } else if (perfil.compania === 'amigos') {
    if (
      cats.some(
        c =>
          c.includes('deportes') ||
          c.includes('ocio') ||
          c.includes('gastronomia') ||
          c.includes('playa')
      )
    ) {
      factor *= 1.08;
    }
  } else if (perfil.compania === 'solo') {
    if (
      cats.some(
        c =>
          c.includes('cultura') ||
          c.includes('montana') ||
          c.includes('monumentos') ||
          c.includes('relax')
      )
    ) {
      factor *= 1.06;
    }
  }

  return factor;
}

/**
 * Valoración normalizada (0..1). Sin reseñas se asume una valoración neutra (la API
 * devuelve 0 de media en ese caso y hundía las joyas locales nuevas); con pocas
 * reseñas se suaviza hacia la neutra para que una sola de 5★ no gane a cincuenta de 4,8★.
 */
export function valoracionNormalizada(lugar: Pick<LugarCandidato, 'promedioValoracion' | 'cantidadResenas'>): number {
  const media = Math.min(5, Math.max(0, lugar.promedioValoracion ?? 0)) / 5;
  const cantidad = Math.max(0, lugar.cantidadResenas ?? 0);
  if (cantidad === 0) return media > 0 ? media : VALORACION_NEUTRA;
  return (media * cantidad + VALORACION_NEUTRA * PESO_PRIOR_VALORACION) / (cantidad + PESO_PRIOR_VALORACION);
}

export function puntuarLugar(lugar: LugarCandidato, perfil: PerfilRuta): number {
  const valoracion = valoracionNormalizada(lugar);
  let score = gustosRelevantes(perfil.gustos).length > 0
    ? calcularAfinidad(lugar.categorias, perfil.gustos) * 0.7 + valoracion * 0.3
    : valoracion;

  score *= factorPresupuesto(lugar.presupuesto, perfil.presupuesto);

  if (lugar.accesibilidad) {
    score *= factorAccesibilidad(lugar.accesibilidad, perfil.nivelMovilidad);
  } else if (perfil.nivelMovilidad === 'reducida') {
    const exigente = lugar.categorias.some(c => CATEGORIAS_EXIGENTES.includes(normalizarTexto(c)));
    if (exigente) score *= 0.3;
  }

  score *= factorCompania(lugar, perfil);

  return score;
}

function intercalarPorEtiqueta<T extends { lugar: LugarCandidato; score: number }>(lista: T[]): T[] {
  const rojos = lista.filter(x => x.lugar.etiquetaVisual !== 'turquesa');
  const turquesas = lista.filter(x => x.lugar.etiquetaVisual === 'turquesa');
  const resultado: T[] = [];
  let turnoRojo = (rojos[0]?.score ?? -1) >= (turquesas[0]?.score ?? -1);
  while (rojos.length || turquesas.length) {
    if (!rojos.length) {
      resultado.push(turquesas.shift() as T);
      continue;
    }
    if (!turquesas.length) {
      resultado.push(rojos.shift() as T);
      continue;
    }
    const preferido = turnoRojo ? rojos : turquesas;
    const alternativo = turnoRojo ? turquesas : rojos;
    if (preferido[0]!.score >= alternativo[0]!.score * UMBRAL_INTERCALADO) {
      resultado.push(preferido.shift() as T);
      turnoRojo = !turnoRojo;
    } else {
      resultado.push(alternativo.shift() as T);
    }
  }
  return resultado;
}

export function ordenarLugares(lugares: LugarCandidato[], perfil: PerfilRuta): LugarCandidato[] {
  const coincidePresupuesto = (l: LugarCandidato) =>
    perfil.presupuesto && l.presupuesto === perfil.presupuesto ? 1 : 0;

  const puntuados = lugares
    .map(lugar => ({
      lugar,
      score: puntuarLugar(lugar, perfil),
      afin: calcularAfinidad(lugar.categorias, perfil.gustos) > 0
    }))
    .sort((a, b) =>
      b.score - a.score ||
      coincidePresupuesto(b.lugar) - coincidePresupuesto(a.lugar) ||
      (b.lugar.cantidadResenas ?? 0) - (a.lugar.cantidadResenas ?? 0) ||
      a.lugar.nombre.localeCompare(b.lugar.nombre)
    );

  const conGusto = puntuados.filter(p => p.afin);
  const sinGusto = puntuados.filter(p => !p.afin);
  return [...intercalarPorEtiqueta(conGusto), ...intercalarPorEtiqueta(sinGusto)].map(p => p.lugar);
}

// ------------------------------------------------------------------- Eventos

/** Franja que ocupa un evento en un día, respetando el horario del lugar en eventos de día completo. */
export function franjaEventoEnDia(evento: EventoCandidato, dia: string): { inicio: number; fin: number; enCurso: boolean } | null {
  const fechaFin = evento.fechaFin > evento.fechaInicio
    ? evento.fechaFin
    : new Date(evento.fechaInicio.getTime() + DURACION_EVENTO_EN_CURSO * 60_000);
  const ini = partesLocales(evento.fechaInicio);
  const fin = partesLocales(fechaFin);
  if (dia < ini.dia || dia > fin.dia) return null;

  const empiezaHoy = ini.dia === dia;
  const terminaHoy = fin.dia === dia;
  const ventanaInicio = Math.max(empiezaHoy ? ini.minutos : 0, INICIO_DIA);
  const ventanaFin = Math.min(terminaHoy ? fin.minutos : FIN_DIA, FIN_DIA);
  if (ventanaFin <= ventanaInicio) return null;

  if (ventanaFin - ventanaInicio <= DURACION_MAXIMA_EVENTO_FIJO) {
    return { inicio: ventanaInicio, fin: ventanaFin, enCurso: false };
  }

  const aperturaLugar = horaAMinutos(evento.lugar?.datosLogisticos?.horarioApertura);
  const cierreLugarRaw = horaAMinutos(evento.lugar?.datosLogisticos?.horarioCierre);
  const cierreLugar =
    cierreLugarRaw !== null && aperturaLugar !== null && cierreLugarRaw <= aperturaLugar
      ? FIN_DIA
      : cierreLugarRaw;

  const limiteInicio = aperturaLugar !== null ? Math.max(ventanaInicio, aperturaLugar) : ventanaInicio;
  const limiteFin = cierreLugar !== null ? Math.min(ventanaFin, cierreLugar) : ventanaFin;
  const vIni = limiteFin - limiteInicio >= PASO ? limiteInicio : ventanaInicio;
  const vFin = limiteFin - limiteInicio >= PASO ? limiteFin : ventanaFin;

  const tieneHoraDiurnaExplicita = empiezaHoy && ini.minutos >= INICIO_DIA;
  let inicio = tieneHoraDiurnaExplicita
    ? Math.max(vIni, ini.minutos)
    : Math.max(vIni, Math.min(HORA_EVENTO_EN_CURSO, vFin - DURACION_EVENTO_EN_CURSO));

  inicio = Math.ceil(inicio / PASO) * PASO;
  if (inicio + PASO > vFin) inicio = vIni;
  return { inicio, fin: Math.min(inicio + DURACION_EVENTO_EN_CURSO, vFin), enCurso: true };
}

function puntuarEvento(evento: EventoCandidato, gustos: string[]): number {
  const categorias = [evento.tipo ?? '', ...(evento.lugar?.categorias ?? [])].filter(Boolean);
  return calcularAfinidad(categorias, gustos);
}

type FranjaEvento = NonNullable<ReturnType<typeof franjaEventoEnDia>>;

function acotarFranja(franja: FranjaEvento, minimoInicio?: number): FranjaEvento | null {
  if (minimoInicio === undefined || franja.inicio >= minimoInicio) return franja;
  if (!franja.enCurso) return null;
  const inicio = Math.ceil(minimoInicio / PASO) * PASO;
  return franja.fin - inicio >= 30 ? { inicio, fin: franja.fin, enCurso: true } : null;
}

export function seleccionarEventosDia(
  eventos: EventoCandidato[],
  dia: string,
  gustos: string[],
  usados: Set<string> = new Set(),
  maximo = MAX_EVENTOS_POR_DIA,
  minimoInicio?: number,
  soloAfines = false
): Bloque[] {
  const candidatos = eventos
    .filter(e => !usados.has(e.id))
    .map(e => {
      const bruta = franjaEventoEnDia(e, dia);
      const franja = bruta ? acotarFranja(bruta, minimoInicio) : null;
      const afinidad = puntuarEvento(e, gustos);
      const score = afinidad + (franja && !franja.enCurso ? BONUS_EVENTO_PUNTUAL : 0);
      return { evento: e, franja, afinidad, score };
    })
    .filter(
      (c): c is { evento: EventoCandidato; franja: FranjaEvento; afinidad: number; score: number } =>
        c.franja !== null && (!soloAfines || c.afinidad > 0)
    )
    .sort((a, b) => b.score - a.score || a.franja.inicio - b.franja.inicio);

  const bloques: Bloque[] = [];
  for (const { evento, franja } of candidatos) {
    if (bloques.length >= maximo) break;
    const coordenadas = coordenadasDeEvento(evento);
    if (haySolape(bloques, franja.inicio, franja.fin, 0, { zona: evento.lugar?.zona, coordenadas }, dia)) continue;

    const descripcion = [
      evento.descripcion,
      evento.tipo ? `Tipo: ${evento.tipo}.` : undefined,
      franja.enCurso
        ? `Evento en curso (${partesLocales(evento.fechaInicio).dia} → ${partesLocales(evento.fechaFin).dia}); hora sugerida.`
        : undefined
    ].filter(Boolean).join(' ');

    const actividad: ActividadPlan = {
      horaInicio: minutosAHora(franja.inicio),
      horaFin: minutosAHora(franja.fin),
      tipo: 'evento',
      titulo: evento.titulo,
      referenciaId: evento.id
    };
    if (descripcion) actividad.descripcion = descripcion;
    const ubicacion = evento.lugar?.nombre ?? evento.lugar?.direccion;
    if (ubicacion) actividad.ubicacion = ubicacion;
    if (coordenadas) actividad.coordenadas = coordenadas;

    bloques.push({
      inicio: franja.inicio,
      fin: franja.fin,
      zona: evento.lugar?.zona,
      coordenadas,
      actividad
    });
    usados.add(evento.id);
  }
  return bloques;
}

// ------------------------------------------------------------------- Lugares

function horarioLugar(lugar: LugarCandidato): { apertura: number; cierre: number } {
  const apertura = horaAMinutos(lugar.datosLogisticos?.horarioApertura) ?? 0;
  const cierreRaw = horaAMinutos(lugar.datosLogisticos?.horarioCierre);
  if (cierreRaw === null) return { apertura, cierre: 24 * 60 };
  const cierre = cierreRaw <= apertura ? 24 * 60 : cierreRaw;
  return { apertura, cierre };
}

export function duracionVisita(lugar: LugarCandidato): number {
  const estimado = lugar.datosLogisticos?.tiempoEstimadoVisita;
  const duracion = typeof estimado === 'number' && estimado > 0 ? estimado : DURACION_VISITA_POR_DEFECTO;
  return Math.min(duracion, DURACION_MAXIMA_VISITA);
}

/** Estado compartido por las decisiones de una misma jornada. */
interface ContextoDia {
  /** Día (YYYY-MM-DD) para estimar el tráfico de cada trayecto */
  dia?: string | undefined;
  variedad: VariedadDia;
  /** Última posición conocida del usuario en la jornada */
  ancla: { actual: Coordenadas | null };
  coordenadas: Map<string, Coordenadas | null>;
}

function coordenadasEnContexto(ctx: ContextoDia, lugar: LugarCandidato): Coordenadas | null {
  return ctx.coordenadas.has(lugar.id) ? (ctx.coordenadas.get(lugar.id) ?? null) : coordenadasDeLugar(lugar);
}

function primerHueco(
  bloques: Bloque[],
  duracion: number,
  desde: number,
  hasta: number,
  apertura = 0,
  cierre = 24 * 60,
  destino?: Ubicacion,
  dia?: string
): number | null {
  const limite = Math.min(hasta, cierre);
  let t = Math.ceil(Math.max(desde, apertura) / PASO) * PASO;
  for (; t + duracion <= limite; t += PASO) {
    if (!haySolape(bloques, t, t + duracion, DESPLAZAMIENTO, destino, dia)) return t;
  }
  return null;
}

function actividadLugar(lugar: LugarCandidato, inicio: number, fin: number, tipo: TipoActividad): ActividadPlan {
  const actividad: ActividadPlan = {
    horaInicio: minutosAHora(inicio),
    horaFin: minutosAHora(fin),
    tipo,
    titulo: lugar.nombre,
    referenciaId: lugar.id
  };
  if (lugar.descripcion) actividad.descripcion = lugar.descripcion;
  if (lugar.direccion) actividad.ubicacion = lugar.direccion;
  if (lugar.etiquetaVisual) actividad.etiquetaVisual = lugar.etiquetaVisual;
  const coordenadas = coordenadasDeLugar(lugar);
  if (coordenadas) actividad.coordenadas = coordenadas;
  return actividad;
}

/** Categoría principal (normalizada) de un lugar; '' si no tiene. */
export function categoriaPrincipal(lugar: LugarCandidato): string {
  return lugar.categorias.length > 0 ? normalizarTexto(lugar.categorias[0]!) : '';
}

/** Estado de variedad del día: cuántas paradas de cada categoría principal lleva. */
export interface VariedadDia {
  categorias: Map<string, number>;
  puntuaciones: Map<string, number>;
}

function nuevaVariedad(puntuaciones: Map<string, number>): VariedadDia {
  return { categorias: new Map(), puntuaciones };
}

/** Puntuación del lugar ajustada por cercanía a la posición actual de la jornada. */
function puntuacionConCercania(ctx: ContextoDia, lugar: LugarCandidato): number {
  const base = ctx.variedad.puntuaciones.get(lugar.id) ?? 0;
  const ancla = ctx.ancla.actual;
  if (!ancla) return base;
  const coords = coordenadasEnContexto(ctx, lugar);
  return coords ? (base + 0.15) * factorProximidadVisita(distanciaKm(ancla, coords)) : base + 0.15;
}

function ordenarPorCercania(ranking: LugarCandidato[], ctx: ContextoDia): LugarCandidato[] {
  if (!ctx.ancla.actual) return ranking;
  const puntuadas = new Map(ranking.map(l => [l.id, puntuacionConCercania(ctx, l)]));
  return [...ranking].sort((a, b) => puntuadas.get(b.id)! - puntuadas.get(a.id)!);
}

function rellenarFranja(
  bloques: Bloque[],
  ranking: LugarCandidato[],
  usados: Set<string>,
  franja: { inicio: number; fin: number },
  maximo: number,
  ctx: ContextoDia,
  inicioAlternativo?: number
): number {
  const repetida = (l: LugarCandidato) => {
    const cat = categoriaPrincipal(l);
    return cat !== '' && (ctx.variedad.categorias.get(cat) ?? 0) > 0;
  };

  let colocados = 0;
  while (colocados < maximo) {
    let elegido: { lugar: LugarCandidato; inicio: number; duracion: number } | null = null;
    for (const lugar of ordenarPorCercania(ranking, ctx)) {
      if (usados.has(lugar.id)) continue;
      const { apertura, cierre } = horarioLugar(lugar);
      const duracion = duracionVisita(lugar);
      const destino: Ubicacion = { zona: lugar.zona, coordenadas: coordenadasEnContexto(ctx, lugar) };
      let inicio = primerHueco(bloques, duracion, franja.inicio, franja.fin, apertura, cierre, destino, ctx.dia);
      if (inicio === null && inicioAlternativo !== undefined && cierre <= franja.fin) {
        inicio = primerHueco(bloques, duracion, inicioAlternativo, franja.fin, apertura, cierre, destino, ctx.dia);
      }
      if (inicio === null) continue;

      const candidato = { lugar, inicio, duracion };
      if (!elegido) {
        elegido = candidato;
        if (!repetida(lugar)) break;
        continue;
      }
      if (
        !repetida(lugar) &&
        puntuacionConCercania(ctx, lugar) >= puntuacionConCercania(ctx, elegido.lugar) * UMBRAL_VARIEDAD
      ) {
        elegido = candidato;
        break;
      }
    }
    if (!elegido) break;
    const fin = elegido.inicio + elegido.duracion;
    const coordsElegido = coordenadasEnContexto(ctx, elegido.lugar);
    bloques.push({
      inicio: elegido.inicio,
      fin,
      zona: elegido.lugar.zona,
      coordenadas: coordsElegido,
      actividad: actividadLugar(elegido.lugar, elegido.inicio, fin, 'lugar')
    });
    usados.add(elegido.lugar.id);
    if (coordsElegido) ctx.ancla.actual = coordsElegido;
    const cat = categoriaPrincipal(elegido.lugar);
    if (cat) ctx.variedad.categorias.set(cat, (ctx.variedad.categorias.get(cat) ?? 0) + 1);
    colocados++;
  }
  return colocados;
}

/**
 * Intentos para colocar la comida: primero la franja habitual y la duración completa;
 * si un evento con hora fija la bloquea (p. ej. una procesión a las 15:00), una ventana
 * más amplia con una comida más breve antes que dejar el día sin almorzar.
 */
const INTENTOS_COMIDA = [
  { min: FRANJAS.comida.min, max: FRANJAS.comida.max, duracion: DURACION_COMIDA, margen: DESPLAZAMIENTO },
  // El margen mínimo baja a 15 min, pero se respeta el trayecto real si es mayor
  { min: 12 * 60 + 45, max: 16 * 60 + 15, duracion: DURACION_COMIDA_BREVE, margen: 15 }
] as const;

function horasComida(min: number, max: number): number[] {
  const horas: number[] = [];
  for (let t = min; t <= max; t += PASO) horas.push(t);
  return horas.sort((a, b) => Math.abs(a - FRANJAS.comida.objetivo) - Math.abs(b - FRANJAS.comida.objetivo) || a - b);
}

const DESCRIPCION_COMIDA: Record<Presupuesto, string> = {
  bajo: 'Sugerencia: guachinche o menú del día en la zona.',
  medio: 'Sugerencia: restaurante de cocina canaria en la zona.',
  alto: 'Sugerencia: restaurante de autor o con vistas en la zona.'
};

/**
 * Km extra que supone ir a comer a `restaurante` frente al trayecto que se haría
 * igualmente entre la parada anterior y la siguiente. null si no se puede medir.
 */
export function desvioComidaKm(
  restaurante: Coordenadas | null,
  anterior: Coordenadas | null,
  siguiente: Coordenadas | null
): number | null {
  if (!restaurante) return null;
  if (anterior && siguiente) {
    return Math.max(
      0,
      distanciaKm(anterior, restaurante) + distanciaKm(restaurante, siguiente) - distanciaKm(anterior, siguiente)
    );
  }
  const referencia = anterior ?? siguiente;
  return referencia ? distanciaKm(referencia, restaurante) : null;
}

/**
 * Coloca la comida (~14:00). Prioriza restaurantes de camino entre donde está el
 * usuario y su siguiente parada fija; descarta los que obligarían a un desvío de
 * más de MAX_DESVIO_COMIDA_KM: en ese caso es mejor sugerir comer en la zona.
 * `pista` orienta la elección cuando aún no hay paradas con ubicación (p. ej. la
 * mañana quedó vacía): suele ser el mejor lugar pendiente para la tarde.
 * `desde` es la primera hora a la que puede empezar la jornada (rutas que empiezan hoy).
 */
function colocarComida(
  bloques: Bloque[],
  restaurantes: LugarCandidato[],
  usados: Set<string>,
  perfil: PerfilRuta,
  zonaDia: ZonaTenerife | undefined,
  ctx: ContextoDia,
  pista: Coordenadas | null = null,
  desde = 0
): void {
  const anterior = ctx.ancla.actual;
  const siguienteFija =
    [...bloques]
      .filter(b => b.coordenadas && b.inicio >= FRANJAS.comida.min + DURACION_COMIDA)
      .sort((a, b) => a.inicio - b.inicio)[0]?.coordenadas ?? null;
  const siguiente = siguienteFija ?? (anterior ? null : pista);
  const hayReferencia = Boolean(anterior || siguiente);

  const candidatos = restaurantes
    .filter(r => !usados.has(r.id))
    .map(r => {
      const coordenadas = coordenadasEnContexto(ctx, r);
      const desvio = desvioComidaKm(coordenadas, anterior, siguiente);
      const base = (ctx.variedad.puntuaciones.get(r.id) ?? puntuarLugar(r, perfil)) + 0.2;
      // Sin coordenadas no sabemos si está lejos: se penaliza frente a uno que sabemos cercano
      const factor = desvio === null ? (hayReferencia ? 0.7 : 1) : factorProximidadComida(desvio);
      return { restaurante: r, coordenadas, desvio, score: base * factor };
    })
    .filter(c => c.desvio === null || c.desvio <= MAX_DESVIO_COMIDA_KM)
    .sort((a, b) => b.score - a.score);

  const aqui: Ubicacion = { zona: zonaDia, coordenadas: anterior };
  for (const intento of INTENTOS_COMIDA) {
    // Nunca antes de la hora a la que puede empezar el día (rutas que empiezan hoy)
    const horas = horasComida(intento.min, intento.max).filter(t => t >= desde);
    // 1. Restaurante real a la hora más cercana posible a las 14:00
    for (const t of horas) {
      const fin = t + intento.duracion;
      const elegido = candidatos.find(({ restaurante, coordenadas }) => {
        const { apertura, cierre } = horarioLugar(restaurante);
        const destino: Ubicacion = { zona: restaurante.zona ?? zonaDia, coordenadas };
        return t >= apertura && fin <= cierre && !haySolape(bloques, t, fin, intento.margen, destino, ctx.dia);
      });
      if (!elegido) continue;
      bloques.push({
        inicio: t,
        fin,
        zona: elegido.restaurante.zona ?? zonaDia,
        coordenadas: elegido.coordenadas,
        actividad: actividadLugar(elegido.restaurante, t, fin, 'comida')
      });
      usados.add(elegido.restaurante.id);
      if (elegido.coordenadas) ctx.ancla.actual = elegido.coordenadas;
      return;
    }
    // 2. Sin restaurante adecuado cerca: comida sugerida donde ya está el usuario
    if (colocarComidaSugerida(bloques, horas, intento, aqui, perfil, ctx.dia)) return;
  }
}

function colocarComidaSugerida(
  bloques: Bloque[],
  horas: number[],
  { duracion, margen }: { duracion: number; margen: number },
  aqui: Ubicacion,
  perfil: PerfilRuta,
  dia?: string
): boolean {
  for (const t of horas) {
    const fin = t + duracion;
    if (haySolape(bloques, t, fin, margen, aqui, dia)) continue;
    bloques.push({
      inicio: t,
      fin,
      ...aqui,
      actividad: {
        horaInicio: minutosAHora(t),
        horaFin: minutosAHora(fin),
        tipo: 'comida',
        titulo: 'Almuerzo en zona local / Tiempo libre',
        descripcion:
          (perfil.presupuesto ? DESCRIPCION_COMIDA[perfil.presupuesto] : undefined) ??
          'Tiempo para comer y descansar en la zona.'
      }
    });
    return true;
  }
  return false;
}

/**
 * Último recurso para que un día nunca quede vacío (SCRUM-119).
 */
function colocarTiempoLibre(bloques: Bloque[], desde: number, zonaDia?: ZonaTenerife, dia?: string): void {
  const inicioBusqueda = Math.max(desde, 19 * 60 + 30);
  const destino: Ubicacion = { zona: zonaDia };
  const hueco =
    primerHueco(bloques, DURACION_COMIDA, inicioBusqueda, FIN_DIA, 0, FIN_DIA, destino, dia) ??
    primerHueco(bloques, 45, desde, FIN_DIA, 0, FIN_DIA, destino, dia);
  if (hueco === null) return;
  const fin = Math.min(hueco + DURACION_COMIDA, FIN_DIA);
  bloques.push({
    inicio: hueco,
    fin,
    zona: zonaDia,
    actividad: {
      horaInicio: minutosAHora(hueco),
      horaFin: minutosAHora(fin),
      tipo: 'comida',
      titulo: 'Cena en zona local / Tiempo libre',
      descripcion: 'Tiempo libre para pasear y cenar en la zona.'
    }
  });
}

// ------------------------------------------------------------------- Tráfico

/** Margen con el que se estima que se sale del alojamiento antes de la primera parada. */
const ANTELACION_SALIDA = 45;

/**
 * Si el viaje a la primera parada de la mañana cae en una hora punta que termina poco
 * después, se retrasa ligeramente el inicio de la mañana para esquivarla.
 */
export function inicioMananaConTrafico(dia: string | undefined, zona: ZonaTenerife | undefined, inicio: number): number {
  if (!dia || !zona) return inicio;
  const salida = inicio - ANTELACION_SALIDA;
  const punta = franjasTraficoZona(zona, tipoDiaTrafico(dia)).find(
    f => nivelTrafico(f.factor) === 'denso' && salida >= f.inicio && salida < f.fin
  );
  if (!punta || punta.fin - inicio > 60) return inicio;
  return Math.max(inicio, Math.ceil(punta.fin / PASO) * PASO);
}

/** Peor tráfico estimado en los trayectos del día (incluida la ida y la vuelta). */
export function resumirTraficoDia(
  dia: string,
  bloques: ReadonlyArray<Pick<Bloque, 'inicio' | 'fin' | 'zona'>>,
  zonaDia?: ZonaTenerife
): TraficoDia | undefined {
  const zonaDe = (b: Pick<Bloque, 'zona'>) => b.zona ?? zonaDia;
  if (bloques.length === 0 || !bloques.some(b => zonaDe(b))) return undefined;

  const trayectos: { salida: number; zonas: (ZonaTenerife | undefined)[] }[] = [
    { salida: Math.max(0, bloques[0]!.inicio - ANTELACION_SALIDA), zonas: [zonaDe(bloques[0]!)] }
  ];
  for (let i = 1; i < bloques.length; i++) {
    trayectos.push({ salida: bloques[i - 1]!.fin, zonas: [zonaDe(bloques[i - 1]!), zonaDe(bloques[i]!)] });
  }
  trayectos.push({ salida: bloques.at(-1)!.fin, zonas: [zonaDe(bloques.at(-1)!)] });

  const peor = trayectos
    .map(t => franjaTraficoEn(dia, t.salida, t.zonas))
    .reduce<ReturnType<typeof franjaTraficoEn>>((acc, f) => (f && (!acc || f.factor > acc.factor) ? f : acc), null);
  const nivel = nivelTrafico(peor?.factor ?? 1);
  if (!peor || nivel === 'fluido') return { nivel };
  return {
    nivel,
    aviso:
      `Tráfico ${nivel} previsto: ${peor.motivo} (${minutosAHora(peor.inicio)}–${minutosAHora(peor.fin)}). ` +
      'Ya hemos sumado tiempo extra a los trayectos; sal con margen.'
  };
}

// --------------------------------------------------- Agrupación por zonas

function elegirZonaDia(
  dia: string,
  eventos: EventoCandidato[],
  eventosUsados: Set<string>,
  visitables: LugarCandidato[],
  lugaresUsados: Set<string>,
  zonasUsadas: Set<ZonaTenerife>,
  perfil: PerfilRuta,
  maxLugares: number,
  extra: {
    restaurantes?: LugarCandidato[];
    zonaAnterior?: ZonaTenerife | undefined;
    puntuaciones?: Map<string, number>;
    minimoInicio?: number | undefined;
  } = {}
): ZonaTenerife | undefined {
  const tieneGustos = gustosRelevantes(perfil.gustos).length > 0;

  // 1. Si hay un evento afín al perfil (o el usuario no marcó gustos), su zona fija el día
  const eventosConZona = eventos
    .filter(e => {
      if (eventosUsados.has(e.id) || !e.lugar?.zona) return false;
      const franja = franjaEventoEnDia(e, dia);
      if (!franja || !acotarFranja(franja, extra.minimoInicio)) return false;
      if (tieneGustos && puntuarEvento(e, perfil.gustos) <= 0) return false;
      return true;
    })
    .map(e => {
      const franja = franjaEventoEnDia(e, dia)!;
      return {
        zona: e.lugar!.zona!,
        score: puntuarEvento(e, perfil.gustos),
        esPuntual: !franja.enCurso,
        nuevaZona: !zonasUsadas.has(e.lugar!.zona!)
      };
    })
    .sort(
      (a, b) =>
        Number(b.nuevaZona) - Number(a.nuevaZona) ||
        Number(b.esPuntual) - Number(a.esPuntual) ||
        b.score - a.score
    );

  if (eventosConZona.length > 0) {
    return eventosConZona[0]!.zona;
  }

  // 2. Sin evento ancla: elegimos la zona con mejor afinidad priorizando zonas aún no visitadas
  const disponibles = visitables.filter(l => !lugaresUsados.has(l.id) && l.zona);
  if (disponibles.length === 0) return undefined;

  const porZona = new Map<ZonaTenerife, LugarCandidato[]>();
  for (const l of disponibles) {
    const lista = porZona.get(l.zona!) ?? [];
    lista.push(l);
    porZona.set(l.zona!, lista);
  }

  const candidatas = Array.from(porZona.keys());
  const noVisitadas = candidatas.filter(z => !zonasUsadas.has(z));
  const pool = noVisitadas.length > 0 ? noVisitadas : candidatas;

  let mejorZona = pool[0]!;
  let mejorScore = -1;

  const puntuar = (l: LugarCandidato) => extra.puntuaciones?.get(l.id) ?? puntuarLugar(l, perfil);
  const conRestaurante = new Set(
    (extra.restaurantes ?? []).filter(r => r.zona && !lugaresUsados.has(r.id)).map(r => r.zona!)
  );

  for (const zona of pool) {
    const top = porZona.get(zona)!.slice(0, maxLugares);
    let score = top.reduce((acc, l) => acc + puntuar(l) + 0.1, 0);
    if (conRestaurante.has(zona)) score += BONUS_ZONA_CON_RESTAURANTE;
    if (extra.zonaAnterior) score -= tiempoDesplazamiento(extra.zonaAnterior, zona) / 1000;
    // Las zonas que se colapsan ese día (p. ej. el Teide un domingo) se dejan para otro
    score -= (factorMedioZona(dia, zona) - 1) * PESO_TRAFICO_ZONA;
    if (score > mejorScore) {
      mejorScore = score;
      mejorZona = zona;
    }
  }

  return mejorZona;
}

export interface EntradaItinerario {
  dias: string[];
  lugares: LugarCandidato[];
  eventos: EventoCandidato[];
  perfil: PerfilRuta;
  ahora?: Date;
}

// ------------------------------------------------------- Datos incompletos

function textoValido(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : undefined;
}

function zonaValida(valor: unknown): ZonaTenerife | undefined {
  return esZonaValida(valor) ? valor : undefined;
}

function numeroValido(valor: unknown): number | undefined {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : undefined;
}

function fechaValida(valor: unknown): Date | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const fecha = valor instanceof Date ? valor : new Date(valor as string);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function sanearLugares(lugares: readonly unknown[]): LugarCandidato[] {
  const vistos = new Set<string>();
  const resultado: LugarCandidato[] = [];
  for (const bruto of lugares) {
    if (!bruto || typeof bruto !== 'object') continue;
    const l = bruto as Partial<Record<keyof LugarCandidato, unknown>>;
    const id = textoValido(l.id);
    const nombre = textoValido(l.nombre);
    if (!id || !nombre || vistos.has(id)) continue;
    vistos.add(id);
    const coordenadas = dentroDeTenerife(l.coordenadas) ? (l.coordenadas as Coordenadas) : undefined;
    resultado.push({
      ...(l as LugarCandidato),
      id,
      nombre,
      zona: zonaValida(l.zona),
      categorias: Array.isArray(l.categorias)
        ? l.categorias.filter((c): c is string => typeof c === 'string' && c.trim() !== '')
        : [],
      promedioValoracion: numeroValido(l.promedioValoracion),
      cantidadResenas: numeroValido(l.cantidadResenas),
      coordenadas: coordenadas ? { lat: coordenadas.lat, lng: coordenadas.lng } : undefined
    });
  }
  return resultado;
}

export function sanearEventos(eventos: readonly unknown[]): EventoCandidato[] {
  const vistos = new Set<string>();
  const resultado: EventoCandidato[] = [];
  for (const bruto of eventos) {
    if (!bruto || typeof bruto !== 'object') continue;
    const e = bruto as Partial<Record<keyof EventoCandidato, unknown>>;
    const id = textoValido(e.id);
    const titulo = textoValido(e.titulo);
    const fechaInicio = fechaValida(e.fechaInicio);
    if (!id || !titulo || !fechaInicio || vistos.has(id)) continue;
    vistos.add(id);
    const finBruto = fechaValida(e.fechaFin);
    const fechaFin = finBruto && finBruto >= fechaInicio ? finBruto : fechaInicio;
    const lugar = e.lugar && typeof e.lugar === 'object' ? (e.lugar as NonNullable<EventoCandidato['lugar']>) : undefined;
    resultado.push({
      ...(e as EventoCandidato),
      id,
      titulo,
      fechaInicio,
      fechaFin,
      lugar: lugar
        ? {
            ...lugar,
            zona: zonaValida(lugar.zona),
            coordenadas: dentroDeTenerife(lugar.coordenadas) ? { ...lugar.coordenadas } : undefined,
            categorias: Array.isArray(lugar.categorias)
              ? lugar.categorias.filter((c): c is string => typeof c === 'string')
              : []
          }
        : undefined
    });
  }
  return resultado;
}

// ---------------------------------------------------------------- Generación

/** Una parada "real" apunta a un lugar o evento de la BD (no a una sugerencia genérica). */
export function esParadaReal(actividad: ActividadPlan): boolean {
  return Boolean(actividad.referenciaId);
}

/** Días de un plan sin ninguna actividad (no debería haber ninguno). */
export function diasVacios(plan: DiaPlan[]): number[] {
  return plan.filter(d => d.actividades.length === 0).map(d => d.diaNumero);
}

function cuotaLugaresDia(disponibles: number, diasRestantes: number, maxLugares: number): number {
  if (diasRestantes <= 0) return maxLugares;
  return Math.min(maxLugares, Math.max(1, Math.ceil(disponibles / diasRestantes)));
}

/**
 * Genera el itinerario completo agrupando cada día en 1 zona y encadenando paradas por cercanía:
 *  1. Selecciona la zona del día (anclada por evento afín, o mejor zona disponible).
 *  2. Encaja eventos afines de esa zona dentro de su horario real.
 *  3. Rellena la mañana encadenando cercanía geográfica.
 *  4. Coloca la comida priorizando restaurantes cercanos a donde termina la mañana.
 *  5. Rellena la tarde encadenando desde el almuerzo (o evento de tarde).
 *  6. Completa desde zonas vecinas solo si la zona se queda corta y garantiza ningún día vacío.
 */
export function generarItinerario({ dias, lugares, eventos, perfil, ahora }: EntradaItinerario): DiaPlan[] {
  const lugaresLimpios = sanearLugares(lugares);
  const eventosLimpios = sanearEventos(eventos);
  const gustos = Array.isArray(perfil.gustos) ? perfil.gustos : [];
  const perfilLimpio: PerfilRuta = { ...perfil, gustos };
  const tieneGustos = gustosRelevantes(gustos).length > 0;

  const aptoMovilidad = (l: LugarCandidato) =>
    perfilLimpio.nivelMovilidad !== 'reducida' || l.accesibilidad !== 'baja';

  const restaurantes = ordenarLugares(lugaresLimpios.filter(l => esRestaurante(l) && aptoMovilidad(l)), perfilLimpio);
  const visitables = ordenarLugares(lugaresLimpios.filter(l => !esRestaurante(l) && aptoMovilidad(l)), perfilLimpio);

  const puntuaciones = new Map(
    [...visitables, ...restaurantes].map(l => [l.id, puntuarLugar(l, perfilLimpio)])
  );
  const coordenadasCache = new Map(
    [...visitables, ...restaurantes].map(l => [l.id, coordenadasDeLugar(l)])
  );

  const lugaresUsados = new Set<string>();
  const eventosUsados = new Set<string>();
  const zonasUsadas = new Set<ZonaTenerife>();
  const maxLugares = MAX_LUGARES_POR_DIA[perfilLimpio.nivelMovilidad ?? 'estandar'] ?? 3;
  const franjasDia = franjasParaMovilidad(perfilLimpio.nivelMovilidad);

  const hoy = ahora ? partesLocales(ahora) : null;
  let zonaAnterior: ZonaTenerife | undefined;

  return dias.map((dia, indice) => {
    const minimoInicio = hoy && hoy.dia === dia
      ? Math.ceil((hoy.minutos + MARGEN_PREAVISO) / PASO) * PASO
      : undefined;

    const zonaDia = elegirZonaDia(
      dia,
      eventosLimpios,
      eventosUsados,
      visitables,
      lugaresUsados,
      zonasUsadas,
      perfilLimpio,
      maxLugares,
      { restaurantes, zonaAnterior, puntuaciones, minimoInicio }
    );
    if (zonaDia) zonasUsadas.add(zonaDia);

    const visitablesZona = zonaDia
      ? visitables.filter(l => l.zona === zonaDia)
      : visitables;

    const hayVisitablesAfines =
      tieneGustos &&
      visitablesZona.some(l => !lugaresUsados.has(l.id) && calcularAfinidad(l.categorias, gustos) > 0);

    const eventosDia = zonaDia
      ? eventosLimpios.filter(e => !e.lugar?.zona || e.lugar.zona === zonaDia)
      : eventosLimpios;
    const bloques = seleccionarEventosDia(
      eventosDia,
      dia,
      gustos,
      eventosUsados,
      MAX_EVENTOS_POR_DIA,
      minimoInicio,
      hayVisitablesAfines
    );

    // La sede de un evento ya se visita con él: no se programa además como parada aparte
    for (const bloque of bloques) {
      const sede = eventosLimpios.find(e => e.id === bloque.actividad.referenciaId)?.lugar?.id;
      if (sede) lugaresUsados.add(sede);
    }

    // Contexto de la jornada: arranca cerca del evento del día si tiene ubicación
    const ctx: ContextoDia = {
      dia,
      variedad: nuevaVariedad(puntuaciones),
      ancla: { actual: bloques.find(b => b.coordenadas)?.coordenadas ?? null },
      coordenadas: coordenadasCache
    };

    // Bloque ficticio que ocupa la parte del día que ya ha pasado (se quita al final)
    const pasado: Bloque | null = minimoInicio !== undefined
      ? {
          inicio: 0,
          fin: Math.max(0, minimoInicio - DESPLAZAMIENTO),
          actividad: { horaInicio: '00:00', horaFin: '00:00', tipo: 'lugar', titulo: '' }
        }
      : null;
    if (pasado) bloques.push(pasado);

    const disponibles = visitables.filter(l => !lugaresUsados.has(l.id)).length;
    const cuota = cuotaLugaresDia(disponibles, dias.length - indice, maxLugares);
    const manana = {
      ...franjasDia.manana,
      inicio: inicioMananaConTrafico(dia, zonaDia, franjasDia.manana.inicio)
    };

    // 1. Mañana primero para fijar el área real donde estará el usuario antes de comer
    const cuotaManana = Math.ceil(cuota / 2);
    const enManana = rellenarFranja(bloques, visitablesZona, lugaresUsados, manana, cuotaManana, ctx);

    // 2. Comida de camino entre la mañana y la tarde (o el evento del día)
    const restaurantesDia = zonaDia
      ? restaurantes.filter(r => r.zona === zonaDia)
      : restaurantes;
    const pistaTarde = ctx.ancla.actual
      ? null
      : (visitablesZona
          .filter(l => !lugaresUsados.has(l.id))
          .map(l => coordenadasEnContexto(ctx, l))
          .find((c): c is Coordenadas => c !== null) ?? null);
    colocarComida(bloques, restaurantesDia, lugaresUsados, perfilLimpio, zonaDia, ctx, pistaTarde, minimoInicio);

    // 3. Tarde encadenada desde el almuerzo / evento
    const enTarde = rellenarFranja(
      bloques,
      visitablesZona,
      lugaresUsados,
      franjasDia.tarde,
      cuota - enManana,
      ctx,
      INICIO_TARDE_TEMPRANA
    );

    // 4. Si la tarde no pudo absorber su parte (p. ej. lugares que cierran a mediodía),
    //    se aprovecha el hueco que quede por la mañana antes de recurrir a otras zonas
    let colocados = enManana + enTarde;
    if (colocados < cuota) {
      colocados += rellenarFranja(bloques, visitablesZona, lugaresUsados, manana, cuota - colocados, ctx);
    }

    // Respaldo con zonas vecinas solo si la zona del día no alcanzó el mínimo de paradas
    const minimo = Math.min(2, cuota);
    if (zonaDia && colocados < minimo) {
      const vecinas = ZONAS_VECINAS[zonaDia] ?? [];
      const visitablesVecinos = vecinas.flatMap(z => visitables.filter(l => l.zona === z));
      if (!bloques.some(b => esParadaReal(b.actividad) && b.inicio < FRANJAS.comida.min)) {
        colocados += rellenarFranja(bloques, visitablesVecinos, lugaresUsados, manana, 1, ctx);
      }
      if (colocados < minimo) {
        colocados += rellenarFranja(
          bloques,
          visitablesVecinos,
          lugaresUsados,
          franjasDia.tarde,
          minimo - colocados,
          ctx,
          INICIO_TARDE_TEMPRANA
        );
      }
    }

    // Respaldo global: un día sin ninguna parada real toma la más cercana de cualquier zona
    if (!bloques.some(b => b !== pasado && esParadaReal(b.actividad))) {
      const porCercania = [...visitables].sort(
        (a, b) => tiempoDesplazamiento(zonaDia, a.zona) - tiempoDesplazamiento(zonaDia, b.zona)
      );
      if (rellenarFranja(bloques, porCercania, lugaresUsados, manana, 1, ctx) === 0) {
        rellenarFranja(bloques, porCercania, lugaresUsados, franjasDia.tarde, 1, ctx, INICIO_TARDE_TEMPRANA);
      }
    }

    // Garantía final: ningún día vacío
    if (!bloques.some(b => b !== pasado)) {
      colocarTiempoLibre(bloques, minimoInicio ?? INICIO_DIA, zonaDia, dia);
    }

    const finales = bloques.filter(b => b !== pasado).sort((a, b) => a.inicio - b.inicio);
    const zonaReal = zonaDia ?? finales.find(b => b.zona)?.zona;
    if (zonaReal) zonaAnterior = zonaReal;

    const planDia: DiaPlan = {
      diaNumero: indice + 1,
      fecha: diaADate(dia),
      actividades: finales.map(b => b.actividad)
    };
    if (zonaDia) planDia.zona = zonaDia;
    const trafico = resumirTraficoDia(dia, finales, zonaDia);
    if (trafico) planDia.trafico = trafico;
    return planDia;
  });
}

export function resolverGustos(gustosPerfil: unknown, gustosBody: unknown): string[] {
  const limpiar = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((g): g is string => typeof g === 'string' && g.trim() !== '').map(g => g.trim()) : [];
  const override = limpiar(gustosBody);
  return override.length > 0 ? override : limpiar(gustosPerfil);
}

export function tituloPorDefecto(inicio: string, fin: string): string {
  return inicio === fin ? `Ruta por Tenerife (${inicio})` : `Ruta por Tenerife (${inicio} → ${fin})`;
}

// ------------------------------------------------- Adaptadores de MongoDB

const FILTRO_PUBLICADO = {
  $or: [{ estado: 'aprobado' }, { estado: { $exists: false } }]
};

export async function obtenerPerfilUsuario(usuarioId: string): Promise<PerfilRuta | null> {
  const usuario = await Usuario.findById(usuarioId).select('perfilViajero').lean();
  if (!usuario) return null;
  const perfil = normalizarPerfilLectura((usuario as { perfilViajero?: unknown }).perfilViajero);
  return {
    gustos: perfil.gustos,
    compania: perfil.compania,
    hijos: perfil.hijos,
    presupuesto: perfil.presupuesto,
    nivelMovilidad: perfil.nivelMovilidad
  };
}

export async function obtenerLugaresCandidatos(): Promise<LugarCandidato[]> {
  const lugares = await Lugar.aggregate([
    { $match: FILTRO_PUBLICADO },
    {
      $lookup: {
        from: 'resenas',
        let: { lugarId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$referenciaId', '$$lugarId'] },
                  { $eq: ['$tipoReferencia', 'Lugar'] }
                ]
              }
            }
          }
        ],
        as: 'resenas_data'
      }
    },
    {
      $addFields: {
        cantidadResenas: { $size: '$resenas_data' },
        promedioValoracion: { $ifNull: [{ $avg: '$resenas_data.puntuacion' }, 0] }
      }
    },
    { $project: { resenas_data: 0 } }
  ]);

  return sanearLugares(lugares.map((l: any) => ({
    id: String(l._id),
    nombre: l.nombre,
    descripcion: l.descripcion,
    direccion: l.direccion,
    zona: l.zona,
    etiquetaVisual: l.etiquetaVisual,
    categorias: Array.isArray(l.categorias) ? l.categorias : [],
    datosLogisticos: l.datosLogisticos,
    promedioValoracion: l.promedioValoracion,
    cantidadResenas: l.cantidadResenas,
    presupuesto: l.presupuesto,
    accesibilidad: l.accesibilidad,
    coordenadas: l.coordenadas,
  })));
}

export async function obtenerEventosEnRango(inicio: string, fin: string): Promise<EventoCandidato[]> {
  const desde = diaADate(inicio);
  desde.setUTCDate(desde.getUTCDate() - 1);
  const hasta = diaADate(fin);
  hasta.setUTCDate(hasta.getUTCDate() + 2);

  const filtro: Record<string, unknown> = {
    $and: [
      FILTRO_PUBLICADO,
      { fechaInicio: { $lt: hasta } },
      { $or: [{ fechaFin: { $gte: desde } }, { fechaFin: { $in: [null] }, fechaInicio: { $gte: desde } }] }
    ]
  };
  const eventos = await Evento.find(filtro)
    .populate('lugarReferencia', 'nombre direccion zona categorias datosLogisticos coordenadas')
    .sort({ fechaInicio: 1 })
    .lean();

  return sanearEventos(eventos.map((e: any) => ({
    id: String(e._id),
    titulo: e.titulo,
    tipo: e.tipo,
    descripcion: e.descripcion,
    fechaInicio: e.fechaInicio,
    fechaFin: e.fechaFin,
    lugar: e.lugarReferencia && typeof e.lugarReferencia === 'object'
      ? {
          id: e.lugarReferencia._id ? String(e.lugarReferencia._id) : undefined,
          nombre: e.lugarReferencia.nombre,
          direccion: e.lugarReferencia.direccion,
          zona: e.lugarReferencia.zona,
          categorias: e.lugarReferencia.categorias,
          datosLogisticos: e.lugarReferencia.datosLogisticos,
          coordenadas: e.lugarReferencia.coordenadas
        }
      : undefined
  })));
}