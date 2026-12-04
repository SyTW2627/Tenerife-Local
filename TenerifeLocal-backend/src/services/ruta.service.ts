import { Lugar } from '../models/lugar.model';
import { Evento } from '../models/evento.model';
import { Usuario } from '../models/usuario.model';
import type { TipoActividad } from '../models/ruta.model';
import {
  normalizarPerfilLectura,
  factorPresupuesto,
  factorAccesibilidad,
  type AccesibilidadLugar,
  type Compania,
  type NivelMovilidad,
  type Presupuesto,
  type ZonaTenerife
} from '../constants/taxonomia';

export type { Compania, NivelMovilidad, Presupuesto, ZonaTenerife, AccesibilidadLugar, };

/* =========================================================================
 * Sistema de Rutas: planificador de itinerarios multi-día.
 * Agrupa paradas en 1 zona principal por día, respeta horarioApertura y
 * horarioCierre y calcula márgenes de desplazamiento realistas entre zonas.
 * ========================================================================= */

// ---------------------------------------------------------------- Constantes

export const ZONA_HORARIA = 'Atlantic/Canary';
export const MAX_DIAS_RUTA = 14;

export const DURACION_VISITA_POR_DEFECTO = 90;
export const DURACION_MAXIMA_VISITA = 180;
export const DURACION_COMIDA = 75;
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
}

export interface DiaPlan {
  diaNumero: number;
  fecha: Date;
  zona?: ZonaTenerife;
  actividades: ActividadPlan[];
}

interface Bloque {
  inicio: number;
  fin: number;
  zona?: ZonaTenerife | undefined;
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

export function horaAMinutos(hora: string | undefined | null): number | null {
  if (!hora || typeof hora !== 'string') return null;
  const match = hora.trim().match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*h?$/i);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2] ?? 0);
  if (h > 24 || m > 59) return null;
  return Math.min(h * 60 + m, 24 * 60);
}

/** Comprueba solapes aplicando automáticamente el tiempo de desplazamiento real entre zonas. */
export function haySolape(
  bloques: Bloque[],
  inicio: number,
  fin: number,
  margenMinimo = 0,
  zona?: ZonaTenerife
): boolean {
  return bloques.some(b => {
    const desplazamiento =
      b.zona && zona && b.zona !== zona
        ? tiempoDesplazamiento(b.zona, zona)
        : margenMinimo;
    const margen = Math.max(margenMinimo, desplazamiento);
    return inicio < b.fin + margen && fin + margen > b.inicio;
  });
}

// ------------------------------------------------------- Gustos y puntuación

export function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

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

export function puntuarLugar(lugar: LugarCandidato, perfil: PerfilRuta): number {
  const valoracion = (lugar.promedioValoracion ?? 0) / 5;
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

  return score;
}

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

  // Evento largo o de día completo (00:00–23:59): se acota al horario real del lugar si existe.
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
    if (haySolape(bloques, franja.inicio, franja.fin, 0, evento.lugar?.zona)) continue;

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

    bloques.push({ inicio: franja.inicio, fin: franja.fin, zona: evento.lugar?.zona, actividad });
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

function primerHueco(
  bloques: Bloque[],
  duracion: number,
  desde: number,
  hasta: number,
  apertura = 0,
  cierre = 24 * 60,
  zona?: ZonaTenerife
): number | null {
  const limite = Math.min(hasta, cierre);
  let t = Math.ceil(Math.max(desde, apertura) / PASO) * PASO;
  for (; t + duracion <= limite; t += PASO) {
    if (!haySolape(bloques, t, t + duracion, DESPLAZAMIENTO, zona)) return t;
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

function rellenarFranja(
  bloques: Bloque[],
  ranking: LugarCandidato[],
  usados: Set<string>,
  franja: { inicio: number; fin: number },
  maximo: number,
  inicioAlternativo?: number
): number {
  let colocados = 0;
  while (colocados < maximo) {
    let elegido: { lugar: LugarCandidato; inicio: number; duracion: number } | null = null;
    for (const lugar of ranking) {
      if (usados.has(lugar.id)) continue;
      const { apertura, cierre } = horarioLugar(lugar);
      const duracion = duracionVisita(lugar);
      let inicio = primerHueco(bloques, duracion, franja.inicio, franja.fin, apertura, cierre, lugar.zona);
      if (inicio === null && inicioAlternativo !== undefined && cierre <= franja.fin) {
        inicio = primerHueco(bloques, duracion, inicioAlternativo, franja.fin, apertura, cierre, lugar.zona);
      }
      if (inicio !== null) {
        elegido = { lugar, inicio, duracion };
        break;
      }
    }
    if (!elegido) break;
    const fin = elegido.inicio + elegido.duracion;
    bloques.push({
      inicio: elegido.inicio,
      fin,
      zona: elegido.lugar.zona,
      actividad: actividadLugar(elegido.lugar, elegido.inicio, fin, 'lugar')
    });
    usados.add(elegido.lugar.id);
    colocados++;
  }
  return colocados;
}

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
  perfil: PerfilRuta,
  zonaDia?: ZonaTenerife
): void {
  for (const t of horasComida()) {
    const fin = t + DURACION_COMIDA;

    const restaurante = restaurantes.find(r => {
      if (usados.has(r.id)) return false;
      const { apertura, cierre } = horarioLugar(r);
      return t >= apertura && fin <= cierre && !haySolape(bloques, t, fin, DESPLAZAMIENTO, r.zona ?? zonaDia);
    });

    if (restaurante) {
      bloques.push({
        inicio: t,
        fin,
        zona: restaurante.zona ?? zonaDia,
        actividad: actividadLugar(restaurante, t, fin, 'comida')
      });
      usados.add(restaurante.id);
      return;
    }

    if (haySolape(bloques, t, fin, DESPLAZAMIENTO, zonaDia)) continue;

    bloques.push({
      inicio: t,
      fin,
      zona: zonaDia,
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
    return;
  }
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
  maxLugares: number
): ZonaTenerife | undefined {
  // 1. Si hay algún evento programado este día en un lugar con zona, esa zona fija el día
  const eventosConZona = eventos
    .filter(e => !eventosUsados.has(e.id) && e.lugar?.zona && franjaEventoEnDia(e, dia) !== null)
    .map(e => ({ zona: e.lugar!.zona!, score: puntuarEvento(e, perfil.gustos) }))
    .sort((a, b) => b.score - a.score);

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

  for (const zona of pool) {
    const top = porZona.get(zona)!.slice(0, maxLugares);
    const score = top.reduce((acc, l) => acc + puntuarLugar(l, perfil) + 0.1, 0);
    if (score > mejorScore) {
      mejorScore = score;
      mejorZona = zona;
    }
  }

  return mejorZona;
}

// ---------------------------------------------------------------- Generación

export interface EntradaItinerario {
  dias: string[];
  lugares: LugarCandidato[];
  eventos: EventoCandidato[];
  perfil: PerfilRuta;
}

/**
 * Genera el itinerario completo (función pura) agrupando cada día en 1 zona:
 *  1. Selecciona la zona del día (anclada por evento o mejor zona disponible).
 *  2. Encaja eventos de esa zona dentro de su horario real/de apertura.
 *  3. Coloca comida en un restaurante de la misma zona (o sugerencia local).
 *  4. Rellena mañana y tarde con lugares de esa zona respetando horarios y desplazamientos.
 *  5. Si una zona pequeña se queda sin visitas (< 2), completa desde zonas vecinas respetando
 *     los tiempos reales de trayecto entre zonas (45–75 min).
 */
export function generarItinerario({ dias, lugares, eventos, perfil }: EntradaItinerario): DiaPlan[] {
  const aptoMovilidad = (l: LugarCandidato) =>
    perfil.nivelMovilidad !== 'reducida' || l.accesibilidad !== 'baja';
  
  const restaurantes = ordenarLugares(lugares.filter(l => esRestaurante(l) && aptoMovilidad(l)), perfil);
  const visitables = ordenarLugares(lugares.filter(l => !esRestaurante(l) && aptoMovilidad(l)), perfil);
  const lugaresUsados = new Set<string>();
  const eventosUsados = new Set<string>();
  const zonasUsadas = new Set<ZonaTenerife>();
  const maxLugares = MAX_LUGARES_POR_DIA[perfil.nivelMovilidad ?? 'estandar'] ?? 3;
  

  return dias.map((dia, indice) => {
    const zonaDia = elegirZonaDia(
      dia,
      eventos,
      eventosUsados,
      visitables,
      lugaresUsados,
      zonasUsadas,
      perfil,
      maxLugares
    );
    if (zonaDia) zonasUsadas.add(zonaDia);

    const eventosDia = zonaDia
      ? eventos.filter(e => !e.lugar?.zona || e.lugar.zona === zonaDia)
      : eventos;
    const bloques = seleccionarEventosDia(eventosDia, dia, perfil.gustos, eventosUsados);

    const restaurantesDia = zonaDia
      ? restaurantes.filter(r => r.zona === zonaDia)
      : restaurantes;
    colocarComida(bloques, restaurantesDia, lugaresUsados, perfil, zonaDia);

    const visitablesZona = zonaDia
      ? visitables.filter(l => l.zona === zonaDia)
      : visitables;

    const cuotaManana = Math.ceil(maxLugares / 2);
    const enManana = rellenarFranja(bloques, visitablesZona, lugaresUsados, FRANJAS.manana, cuotaManana);
    const enTarde = rellenarFranja(
      bloques,
      visitablesZona,
      lugaresUsados,
      FRANJAS.tarde,
      maxLugares - enManana,
      INICIO_TARDE_TEMPRANA
    );

    // Respaldo con zonas vecinas solo si la zona del día no alcanzó 2 paradas
    let colocados = enManana + enTarde;
    if (zonaDia && colocados < Math.min(2, maxLugares)) {
      const vecinas = ZONAS_VECINAS[zonaDia] ?? [];
      const visitablesVecinos = vecinas.flatMap(z => visitables.filter(l => l.zona === z));
      if (enManana === 0) {
        colocados += rellenarFranja(bloques, visitablesVecinos, lugaresUsados, FRANJAS.manana, 1);
      }
      if (colocados < Math.min(2, maxLugares)) {
        rellenarFranja(
          bloques,
          visitablesVecinos,
          lugaresUsados,
          FRANJAS.tarde,
          Math.min(2, maxLugares) - colocados,
          INICIO_TARDE_TEMPRANA
        );
      }
    }

    bloques.sort((a, b) => a.inicio - b.inicio);
    const planDia: DiaPlan = {
      diaNumero: indice + 1,
      fecha: diaADate(dia),
      actividades: bloques.map(b => b.actividad)
    };
    if (zonaDia) planDia.zona = zonaDia;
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
    zona: l.zona,
    etiquetaVisual: l.etiquetaVisual,
    categorias: Array.isArray(l.categorias) ? l.categorias : [],
    datosLogisticos: l.datosLogisticos,
    promedioValoracion: l.promedioValoracion,
    cantidadResenas: l.cantidadResenas,
    presupuesto: l.presupuesto,
    accesibilidad: l.accesibilidad,
  }));
}

export async function obtenerEventosEnRango(inicio: string, fin: string): Promise<EventoCandidato[]> {
  const desde = diaADate(inicio);
  desde.setUTCDate(desde.getUTCDate() - 1);
  const hasta = diaADate(fin);
  hasta.setUTCDate(hasta.getUTCDate() + 2);

  const eventos = await Evento.find({
    ...FILTRO_PUBLICADO,
    fechaInicio: { $lt: hasta },
    fechaFin: { $gte: desde }
  })
    .populate('lugarReferencia', 'nombre direccion zona categorias datosLogisticos')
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
          zona: e.lugarReferencia.zona,
          categorias: e.lugarReferencia.categorias,
          datosLogisticos: e.lugarReferencia.datosLogisticos
        }
      : undefined
  }));
}