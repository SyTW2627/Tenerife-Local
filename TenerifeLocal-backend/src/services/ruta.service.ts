import { Lugar } from '../models/lugar.model';
import { Evento } from '../models/evento.model';
import { Usuario } from '../models/usuario.model';
import type { TipoActividad } from '../models/ruta.model';
import { normalizarPerfilLectura, type Compania, type NivelMovilidad, type Presupuesto } from '../constants/taxonomia';

/* =========================================================================
 * Sistema de Rutas: planificador de itinerarios multi-día.
 *
 * La primera parte del fichero son funciones PURAS (sin MongoDB) que se
 * testean de forma unitaria. Al final están los adaptadores que leen de la BD
 * y que reutilizan los mismos criterios que los sistemas de recomendación
 * existentes (lugares/eventos "aprobado" o sin estado, puntuación 70% gustos +
 * 30% valoración media de reseñas).
 * ========================================================================= */

// ---------------------------------------------------------------- Constantes

export const ZONA_HORARIA = 'Atlantic/Canary';
export const MAX_DIAS_RUTA = 14;

export const DURACION_VISITA_POR_DEFECTO = 90; // min, si el lugar no tiene tiempoEstimadoVisita
export const DURACION_MAXIMA_VISITA = 180;     // min, visitas más largas se acotan para que quepan en una franja
export const DURACION_COMIDA = 75;
export const DURACION_EVENTO_EN_CURSO = 120;   // min reservados para eventos largos / de varios días
export const DURACION_MAXIMA_EVENTO_FIJO = 240; // hasta aquí se respeta la franja real completa del evento
export const DESPLAZAMIENTO = 30;              // min de margen entre actividades
const PASO = 15;                               // granularidad de horas (min)

export const INICIO_DIA = 8 * 60;   // 08:00
export const FIN_DIA = 23 * 60 + 59; // 23:59
const HORA_EVENTO_EN_CURSO = 18 * 60; // hora sugerida para eventos que ocupan todo el día

export const FRANJAS = {
  manana: { inicio: 10 * 60, fin: 14 * 60 },               // 10:00 - 14:00
  comida: { objetivo: 14 * 60, min: 13 * 60 + 30, max: 15 * 60 + 30 }, // ~14:00
  tarde: { inicio: 16 * 60 + 30, fin: 21 * 60 }             // 16:30 - 21:00
} as const;

export const MAX_LUGARES_POR_DIA: Record<NivelMovilidad, number> = {
  reducida: 2,
  estandar: 3,
  alta: 4
};

export const MAX_EVENTOS_POR_DIA = 2;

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
  etiquetaVisual?: 'rojo' | 'turquesa' | undefined;
  categorias: string[];
  datosLogisticos?: {
    horarioApertura?: string | undefined;
    horarioCierre?: string | undefined;
    tiempoEstimadoVisita?: number | undefined;
  } | undefined;
  promedioValoracion?: number | undefined;
  cantidadResenas?: number | undefined;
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
    categorias?: string[] | undefined;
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
}

export interface DiaPlan {
  diaNumero: number;
  fecha: Date;
  actividades: ActividadPlan[];
}

interface Bloque {
  inicio: number; // minutos desde medianoche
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

/** Día ("YYYY-MM-DD") y minutos desde medianoche de una fecha, en hora de Canarias. */
export function partesLocales(fecha: Date): { dia: string; minutos: number } {
  const p: Record<string, string> = {};
  for (const parte of formateadorLocal.formatToParts(fecha)) p[parte.type] = parte.value;
  return {
    dia: `${p.year}-${p.month}-${p.day}`,
    minutos: Number(p.hour) * 60 + Number(p.minute)
  };
}

/** Acepta "YYYY-MM-DD", un ISO completo o un Date. Devuelve "YYYY-MM-DD" o null si no es válida. */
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

/**
 * Convierte un día "YYYY-MM-DD" en un Date a las 12:00 UTC (semántica de fecha de calendario).
 * Se usa mediodía y no medianoche porque el frontend formatea con `new Date(iso)` +
 * Intl.DateTimeFormat en la zona del navegador: con medianoche UTC, un navegador en UTC-x
 * mostraría el día anterior. A mediodía el día es el mismo en cualquier zona entre UTC-11 y UTC+11.
 */
export function diaADate(dia: string): Date {
  return new Date(`${dia}T12:00:00.000Z`);
}

/** Lista inclusiva de días entre dos fechas "YYYY-MM-DD". */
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

export function validarFechasRuta(fechaInicio: unknown, fechaFin: unknown): ResultadoValidacion {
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
  const dias = listarDias(inicio, fin);
  if (dias.length > MAX_DIAS_RUTA) {
    return { ok: false, error: `La ruta no puede superar los ${MAX_DIAS_RUTA} días.` };
  }
  return { ok: true, inicio, fin, dias };
}

// ------------------------------------------------------- Utilidades de horas

export function minutosAHora(minutos: number): string {
  const m = Math.max(0, Math.min(Math.round(minutos), FIN_DIA));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** "09:00", "9:30", "18.00", "10h" -> minutos. null si no se puede interpretar. */
export function horaAMinutos(hora: string | undefined | null): number | null {
  if (!hora || typeof hora !== 'string') return null;
  const match = hora.trim().match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*h?$/i);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2] ?? 0);
  if (h > 24 || m > 59) return null;
  return Math.min(h * 60 + m, 24 * 60);
}

export function haySolape(bloques: Bloque[], inicio: number, fin: number, margen = 0): boolean {
  return bloques.some(b => inicio < b.fin + margen && fin + margen > b.inicio);
}

// ------------------------------------------------------- Gustos y puntuación

export function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

// Las respuestas de la encuesta de registro (CuestionarioGustos.vue del frontend) no coinciden
// literalmente con las categorías de Lugar ni con los tipos de Evento ('festividad',
// 'actividad cultural', 'evento local'); este mapa las relaciona (claves ya normalizadas).
const SINONIMOS_GUSTOS: Record<string, string[]> = {
  'playa': ['playa', 'mar', 'costa', 'piscinas naturales', 'charcos'],
  'montana': ['montana', 'senderismo', 'naturaleza', 'volcan', 'mirador'],
  'ocio tematico': ['ocio', 'diversion', 'familia', 'parque', 'cine', 'evento local'],
  'monumentos y naturaleza': ['monumento', 'naturaleza', 'historia', 'cultura', 'patrimonio', 'mirador'],
  'con hijos': ['familia', 'ninos', 'diversion', 'parque', 'festividad'],
  'pareja': ['relax', 'romantico', 'mirador'],
  'deportes': ['deporte', 'senderismo', 'surf', 'buceo', 'kayak', 'escalada', 'aventura', 'ciclismo'],
  'relax': ['relax', 'spa', 'mar', 'charcos'],
  'cultura': ['cultura', 'historia', 'museo', 'arte', 'pueblos', 'patrimonio', 'actividad cultural', 'festividad'],
  'gastronomia': ['gastronomia', 'restaurante', 'comida', 'vino', 'bodega', 'mercado', 'guachinche']
};

// Respuestas de la encuesta que describen al viajero pero no aportan ninguna categoría
// ("Soltero", "Sin Hijos"): no cuentan para la afinidad para no diluir el resto de gustos.
const GUSTOS_NEUTROS = new Set(['soltero', 'soltera', 'soltero/a', 'sin hijos']);

function terminosDeGusto(gusto: string): string[] {
  const base = normalizarTexto(gusto);
  return [base, ...(SINONIMOS_GUSTOS[base] ?? [])];
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** `texto` contiene una palabra que empieza por `prefijo` ("museos" ⊃ "museo", "actividad cultural" ⊃ "cultura"). */
function empiezaPalabra(texto: string, prefijo: string): boolean {
  return new RegExp(`(^|[\\s/,-])${escaparRegex(prefijo)}`).test(texto);
}

function coincide(termino: string, categoria: string): boolean {
  if (termino.length < 3 || categoria.length < 3) return termino === categoria;
  return termino === categoria || empiezaPalabra(categoria, termino) || empiezaPalabra(termino, categoria);
}

/** Gustos que aportan información para puntuar (sin vacíos, duplicados ni respuestas neutras). */
export function gustosRelevantes(gustos: string[]): string[] {
  const vistos = new Set<string>();
  return gustos.filter(g => {
    const n = normalizarTexto(g);
    if (!n || GUSTOS_NEUTROS.has(n) || vistos.has(n)) return false;
    vistos.add(n);
    return true;
  });
}

/** Fracción (0..1) de gustos relevantes del usuario que encajan con alguna de las categorías. */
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
const CATEGORIAS_RESTAURANTE = ['gastronomia', 'restaurante', 'comida', 'guachinche', 'tasca', 'bodega', 'cocina'];

export function esRestaurante(lugar: LugarCandidato): boolean {
  return lugar.categorias.some(c => {
    const n = normalizarTexto(c);
    return CATEGORIAS_RESTAURANTE.some(r => n.includes(r));
  });
}

/** Misma fórmula que /api/lugares/recomendados: 70% afinidad + 30% valoración (o 100% valoración sin gustos). */
export function puntuarLugar(lugar: LugarCandidato, perfil: PerfilRuta): number {
  const valoracion = (lugar.promedioValoracion ?? 0) / 5;
  let score = gustosRelevantes(perfil.gustos).length > 0
    ? calcularAfinidad(lugar.categorias, perfil.gustos) * 0.7 + valoracion * 0.3
    : valoracion;
  if (perfil.nivelMovilidad === 'reducida') {
    const exigente = lugar.categorias.some(c => CATEGORIAS_EXIGENTES.includes(normalizarTexto(c)));
    if (exigente) score *= 0.3;
  }
  return score;
}

/** Intercala imprescindibles ('rojo') y joyas locales ('turquesa') manteniendo el orden de cada grupo. */
function intercalarPorEtiqueta<T extends { lugar: LugarCandidato; score: number }>(lista: T[]): T[] {
  const rojos = lista.filter(x => x.lugar.etiquetaVisual !== 'turquesa');
  const turquesas = lista.filter(x => x.lugar.etiquetaVisual === 'turquesa');
  const resultado: T[] = [];
  let turnoRojo = (rojos[0]?.score ?? -1) >= (turquesas[0]?.score ?? -1);
  while (rojos.length || turquesas.length) {
    const origen = (turnoRojo && rojos.length) || !turquesas.length ? rojos : turquesas;
    resultado.push(origen.shift() as T);
    turnoRojo = !turnoRojo;
  }
  return resultado;
}

/**
 * Ordena los lugares a visitar: primero los que encajan con los gustos, después el resto;
 * dentro de cada grupo se ordena por puntuación y se intercalan imprescindibles y joyas locales.
 */
export function ordenarLugares(lugares: LugarCandidato[], perfil: PerfilRuta): LugarCandidato[] {
  const puntuados = lugares
    .map(lugar => ({
      lugar,
      score: puntuarLugar(lugar, perfil),
      afin: calcularAfinidad(lugar.categorias, perfil.gustos) > 0
    }))
    .sort((a, b) =>
      b.score - a.score ||
      (b.lugar.cantidadResenas ?? 0) - (a.lugar.cantidadResenas ?? 0) ||
      a.lugar.nombre.localeCompare(b.lugar.nombre)
    );

  const conGusto = puntuados.filter(p => p.afin);
  const sinGusto = puntuados.filter(p => !p.afin);
  return [...intercalarPorEtiqueta(conGusto), ...intercalarPorEtiqueta(sinGusto)].map(p => p.lugar);
}

// ------------------------------------------------------------------- Eventos

/** Franja (en minutos) que ocupa un evento en un día concreto, o null si no se celebra ese día. */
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

  // Evento largo (feria, festival de varios días...): se reserva un bloque dentro de su horario real.
  let inicio = empiezaHoy ? ventanaInicio : Math.max(ventanaInicio, HORA_EVENTO_EN_CURSO);
  if (inicio + PASO > ventanaFin) inicio = ventanaInicio;
  return { inicio, fin: Math.min(inicio + DURACION_EVENTO_EN_CURSO, ventanaFin), enCurso: true };
}

function puntuarEvento(evento: EventoCandidato, gustos: string[]): number {
  const categorias = [evento.tipo ?? '', ...(evento.lugar?.categorias ?? [])].filter(Boolean);
  return calcularAfinidad(categorias, gustos);
}

/** Selecciona los eventos de un día sin solapes entre ellos y sin repetir los ya usados. */
export function seleccionarEventosDia(
  eventos: EventoCandidato[],
  dia: string,
  gustos: string[],
  usados: Set<string> = new Set(),
  maximo = MAX_EVENTOS_POR_DIA
): Bloque[] {
  const candidatos = eventos
    .filter(e => !usados.has(e.id))
    .map(e => ({ evento: e, franja: franjaEventoEnDia(e, dia), score: puntuarEvento(e, gustos) }))
    .filter((c): c is { evento: EventoCandidato; franja: NonNullable<ReturnType<typeof franjaEventoEnDia>>; score: number } => c.franja !== null)
    .sort((a, b) => b.score - a.score || a.franja.inicio - b.franja.inicio);

  const bloques: Bloque[] = [];
  for (const { evento, franja } of candidatos) {
    if (bloques.length >= maximo) break;
    if (haySolape(bloques, franja.inicio, franja.fin)) continue;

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

    bloques.push({ inicio: franja.inicio, fin: franja.fin, actividad });
    usados.add(evento.id);
  }
  return bloques;
}

// ------------------------------------------------------------------- Lugares

function horarioLugar(lugar: LugarCandidato): { apertura: number; cierre: number } {
  const apertura = horaAMinutos(lugar.datosLogisticos?.horarioApertura) ?? 0;
  let cierre = horaAMinutos(lugar.datosLogisticos?.horarioCierre) ?? 24 * 60;
  if (cierre <= apertura) cierre = 24 * 60; // horario nocturno o mal formado: no se limita el cierre
  return { apertura, cierre };
}

export function duracionVisita(lugar: LugarCandidato): number {
  const estimado = lugar.datosLogisticos?.tiempoEstimadoVisita;
  const duracion = typeof estimado === 'number' && estimado > 0 ? estimado : DURACION_VISITA_POR_DEFECTO;
  return Math.min(duracion, DURACION_MAXIMA_VISITA);
}

/** Primer inicio posible (múltiplo de 15 min) para una actividad dentro de [desde, hasta]. */
function primerHueco(
  bloques: Bloque[],
  duracion: number,
  desde: number,
  hasta: number,
  apertura = 0,
  cierre = 24 * 60
): number | null {
  const limite = Math.min(hasta, cierre);
  let t = Math.ceil(Math.max(desde, apertura) / PASO) * PASO;
  for (; t + duracion <= limite; t += PASO) {
    if (!haySolape(bloques, t, t + duracion, DESPLAZAMIENTO)) return t;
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
  return actividad;
}

/** Rellena una franja con lugares (en orden de preferencia) respetando horarios y huecos libres. */
function rellenarFranja(
  bloques: Bloque[],
  ranking: LugarCandidato[],
  usados: Set<string>,
  franja: { inicio: number; fin: number },
  maximo: number
): number {
  let cursor = franja.inicio;
  let colocados = 0;
  while (colocados < maximo) {
    let elegido: { lugar: LugarCandidato; inicio: number; duracion: number } | null = null;
    for (const lugar of ranking) {
      if (usados.has(lugar.id)) continue;
      const { apertura, cierre } = horarioLugar(lugar);
      const duracion = duracionVisita(lugar);
      const inicio = primerHueco(bloques, duracion, cursor, franja.fin, apertura, cierre);
      if (inicio !== null) {
        elegido = { lugar, inicio, duracion };
        break;
      }
    }
    if (!elegido) break;
    const fin = elegido.inicio + elegido.duracion;
    bloques.push({ inicio: elegido.inicio, fin, actividad: actividadLugar(elegido.lugar, elegido.inicio, fin, 'lugar') });
    usados.add(elegido.lugar.id);
    cursor = fin + DESPLAZAMIENTO;
    colocados++;
  }
  return colocados;
}

/** Horas candidatas para comer, de la más cercana a las 14:00 a la más lejana. */
function horasComida(): number[] {
  const horas: number[] = [];
  for (let t = FRANJAS.comida.min; t <= FRANJAS.comida.max; t += PASO) horas.push(t);
  return horas.sort((a, b) => Math.abs(a - FRANJAS.comida.objetivo) - Math.abs(b - FRANJAS.comida.objetivo) || a - b);
}

const DESCRIPCION_COMIDA: Record<Presupuesto, string> = {
  bajo: 'Sugerencia: guachinche o menú del día en la zona.',
  medio: 'Sugerencia: restaurante de cocina canaria en la zona.',
  alto: 'Sugerencia: restaurante de autor o con vistas en la zona.'
};

function colocarComida(
  bloques: Bloque[],
  restaurantes: LugarCandidato[],
  usados: Set<string>,
  perfil: PerfilRuta
): void {
  for (const t of horasComida()) {
    const fin = t + DURACION_COMIDA;
    if (haySolape(bloques, t, fin, DESPLAZAMIENTO)) continue;

    const restaurante = restaurantes.find(r => {
      if (usados.has(r.id)) return false;
      const { apertura, cierre } = horarioLugar(r);
      return t >= apertura && fin <= cierre;
    });

    if (restaurante) {
      bloques.push({ inicio: t, fin, actividad: actividadLugar(restaurante, t, fin, 'comida') });
      usados.add(restaurante.id);
    } else {
      bloques.push({
        inicio: t,
        fin,
        actividad: {
          horaInicio: minutosAHora(t),
          horaFin: minutosAHora(fin),
          tipo: 'comida',
          titulo: 'Almuerzo en zona local / Tiempo libre',
          descripcion: perfil.presupuesto
            ? DESCRIPCION_COMIDA[perfil.presupuesto]
            : 'Tiempo para comer y descansar en la zona.'
        }
      });
    }
    return;
  }
}

// ---------------------------------------------------------------- Generación

export interface EntradaItinerario {
  dias: string[]; // "YYYY-MM-DD"
  lugares: LugarCandidato[];
  eventos: EventoCandidato[];
  perfil: PerfilRuta;
}

/**
 * Genera el itinerario completo (función pura). Para cada día:
 *   1. Encaja los eventos de ese día en su hora real, sin solapes.
 *   2. Reserva la comida (~14:00) en un restaurante de la BD o una actividad sugerida.
 *   3. Rellena mañana (desde 10:00) y tarde (desde 16:30) con lugares recomendados,
 *      respetando horarios de apertura/cierre y sin repetir lugares entre días.
 */
export function generarItinerario({ dias, lugares, eventos, perfil }: EntradaItinerario): DiaPlan[] {
  const restaurantes = ordenarLugares(lugares.filter(esRestaurante), perfil);
  const visitables = ordenarLugares(lugares.filter(l => !esRestaurante(l)), perfil);
  const lugaresUsados = new Set<string>();
  const eventosUsados = new Set<string>();
  const maxLugares = MAX_LUGARES_POR_DIA[perfil.nivelMovilidad ?? 'estandar'];

  return dias.map((dia, indice) => {
    const bloques = seleccionarEventosDia(eventos, dia, perfil.gustos, eventosUsados);
    colocarComida(bloques, restaurantes, lugaresUsados, perfil);

    const enManana = rellenarFranja(bloques, visitables, lugaresUsados, FRANJAS.manana, Math.ceil(maxLugares / 2));
    rellenarFranja(bloques, visitables, lugaresUsados, FRANJAS.tarde, maxLugares - enManana);

    bloques.sort((a, b) => a.inicio - b.inicio);
    return {
      diaNumero: indice + 1,
      fecha: diaADate(dia),
      actividades: bloques.map(b => b.actividad)
    };
  });
}

/** Gustos efectivos: los del body (solo para esta generación) o los guardados en el perfil. */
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

/** Perfil viajero guardado del usuario (encuesta de registro). null si el usuario no existe. */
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

/** Lugares publicados con su valoración media y nº de reseñas (mismo $lookup que lugar.route.ts). */
export async function obtenerLugaresCandidatos(): Promise<LugarCandidato[]> {
  const lugares = await Lugar.aggregate([
    { $match: FILTRO_PUBLICADO },
    { $lookup: { from: 'resenas', localField: '_id', foreignField: 'referenciaId', as: 'resenas_data' } },
    {
      $addFields: {
        cantidadResenas: { $size: '$resenas_data' },
        promedioValoracion: { $ifNull: [{ $avg: '$resenas_data.puntuacion' }, 0] }
      }
    },
    { $project: { resenas_data: 0 } }
  ]);

  return lugares.map((l: any) => ({
    id: String(l._id),
    nombre: l.nombre,
    descripcion: l.descripcion,
    direccion: l.direccion,
    etiquetaVisual: l.etiquetaVisual,
    categorias: Array.isArray(l.categorias) ? l.categorias : [],
    datosLogisticos: l.datosLogisticos,
    promedioValoracion: l.promedioValoracion,
    cantidadResenas: l.cantidadResenas
  }));
}

/** Eventos publicados que se solapan con el rango de días del viaje. */
export async function obtenerEventosEnRango(inicio: string, fin: string): Promise<EventoCandidato[]> {
  // Margen de un día a cada lado para cubrir la diferencia horaria; el filtro exacto se hace en generarItinerario.
  const desde = diaADate(inicio);
  desde.setUTCDate(desde.getUTCDate() - 1);
  const hasta = diaADate(fin);
  hasta.setUTCDate(hasta.getUTCDate() + 2);

  const eventos = await Evento.find({
    ...FILTRO_PUBLICADO,
    fechaInicio: { $lt: hasta },
    fechaFin: { $gte: desde }
  })
    .populate('lugarReferencia', 'nombre direccion categorias')
    .sort({ fechaInicio: 1 })
    .lean();

  return eventos.map((e: any) => ({
    id: String(e._id),
    titulo: e.titulo,
    tipo: e.tipo,
    descripcion: e.descripcion,
    fechaInicio: new Date(e.fechaInicio),
    fechaFin: new Date(e.fechaFin),
    lugar: e.lugarReferencia && typeof e.lugarReferencia === 'object'
      ? {
          id: e.lugarReferencia._id ? String(e.lugarReferencia._id) : undefined,
          nombre: e.lugarReferencia.nombre,
          direccion: e.lugarReferencia.direccion,
          categorias: e.lugarReferencia.categorias
        }
      : undefined
  }));
}
