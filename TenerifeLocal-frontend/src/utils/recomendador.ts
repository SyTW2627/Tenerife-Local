/**
 * Recomendador contextual "¿Qué hago ahora?".
 *
 * Lógica pura (sin Vue ni red) para poder probarla con fechas fijas. Puntúa lugares y
 * eventos públicos según:
 *   - la franja del día elegida y si el lugar está abierto en ella;
 *   - si es fin de semana o festivo;
 *   - los eventos en curso o que empiezan pronto;
 *   - la afinidad con los gustos, presupuesto, movilidad y compañía del usuario (si los hay);
 *   - la valoración de la comunidad.
 * Cada sugerencia lleva los motivos que más han pesado, para explicar por qué encaja.
 */
import type { NuevoFavorito } from '@/stores/favoritos'

export type Franja = 'manana' | 'mediodia' | 'tarde' | 'noche'
export type MomentoElegido = 'ahora' | Franja
export type TipoPlan = 'todo' | 'aire-libre' | 'cultura' | 'gastronomia' | 'relax' | 'eventos'
export type AjusteRecomendacion = 'ninguno' | 'sin-filtro' | 'siguiente-franja'

const MINUTOS_DIA = 24 * 60
const DIAS_EVENTO_PROXIMO = 7
const VISITA_POR_DEFECTO = 90

export const FRANJAS: Record<
  Franja,
  { etiqueta: string; frase: string; inicio: number; fin: number }
> = {
  manana: { etiqueta: 'Por la mañana', frase: 'por la mañana', inicio: 8 * 60, fin: 13 * 60 },
  mediodia: { etiqueta: 'Mediodía', frase: 'a mediodía', inicio: 13 * 60, fin: 16 * 60 },
  tarde: { etiqueta: 'Por la tarde', frase: 'por la tarde', inicio: 16 * 60, fin: 20 * 60 + 30 },
  noche: {
    etiqueta: 'Por la noche',
    frase: 'por la noche',
    inicio: 20 * 60 + 30,
    fin: MINUTOS_DIA,
  },
}

const ORDEN_FRANJAS: Franja[] = ['manana', 'mediodia', 'tarde', 'noche']

export const TIPOS_PLAN: Record<TipoPlan, { etiqueta: string; categorias: string[] }> = {
  todo: { etiqueta: 'De todo', categorias: [] },
  'aire-libre': {
    etiqueta: 'Aire libre',
    categorias: ['Playa', 'Montaña', 'Monumentos y Naturaleza', 'Deportes'],
  },
  cultura: { etiqueta: 'Cultura', categorias: ['Cultura', 'Ocio Temático'] },
  gastronomia: { etiqueta: 'Comer y beber', categorias: ['Gastronomía'] },
  relax: { etiqueta: 'Relax', categorias: ['Relax', 'Playa'] },
  eventos: { etiqueta: 'Solo eventos', categorias: [] },
}

/** Festivos de fecha fija en Tenerife (MM-DD). Los móviles (Semana Santa, Carnaval) no se incluyen. */
export const FESTIVOS_FIJOS: Record<string, string> = {
  '01-01': 'Año Nuevo',
  '01-06': 'Reyes',
  '02-02': 'Virgen de Candelaria',
  '05-01': 'Día del Trabajo',
  '05-30': 'Día de Canarias',
  '08-15': 'Asunción',
  '10-12': 'Fiesta Nacional',
  '11-01': 'Todos los Santos',
  '12-06': 'Día de la Constitución',
  '12-08': 'Inmaculada Concepción',
  '12-25': 'Navidad',
}

/** Qué tal encaja cada categoría en cada franja (-2 desaconsejado … 2 ideal) */
const AFINIDAD_FRANJA: Record<string, Record<Franja, number>> = {
  Playa: { manana: 2, mediodia: 1, tarde: 2, noche: -2 },
  Montaña: { manana: 2, mediodia: 0, tarde: 1, noche: -2 },
  'Monumentos y Naturaleza': { manana: 2, mediodia: 0, tarde: 1, noche: -1 },
  Deportes: { manana: 2, mediodia: -1, tarde: 1, noche: -1 },
  Cultura: { manana: 2, mediodia: 1, tarde: 2, noche: 0 },
  'Ocio Temático': { manana: 1, mediodia: 1, tarde: 2, noche: 0 },
  Relax: { manana: 1, mediodia: 1, tarde: 2, noche: 1 },
  Gastronomía: { manana: 0, mediodia: 2, tarde: 0, noche: 2 },
}

/** Categorías de la taxonomía con las que se relaciona cada tipo de evento */
const CATEGORIAS_EVENTO: Record<string, string[]> = {
  festividad: ['Cultura', 'Ocio Temático'],
  'actividad cultural': ['Cultura'],
  'evento local': ['Cultura', 'Ocio Temático'],
  'evento deportivo': ['Deportes'],
  gastronomía: ['Gastronomía'],
}

const CATEGORIAS_AIRE_LIBRE = new Set(['Playa', 'Montaña', 'Monumentos y Naturaleza'])

export interface Contexto {
  momento: MomentoElegido
  franja: Franja
  /** Inicio y fin de la ventana de tiempo en la que se buscan planes */
  inicio: Date
  fin: Date
  diaRelativo: 'hoy' | 'mañana'
  finDeSemana: boolean
  festivo?: string
}

export interface PerfilRecomendacion {
  gustos?: string[]
  presupuesto?: 'bajo' | 'medio' | 'alto'
  nivelMovilidad?: 'reducida' | 'estandar' | 'alta'
  compania?: 'solo' | 'pareja' | 'amigos' | 'familia'
  hijos?: boolean
}

export interface LugarCandidato {
  _id: string
  nombre: string
  categorias?: string[]
  etiquetaVisual?: 'rojo' | 'turquesa'
  imagenes?: string[]
  zona?: string
  presupuesto?: 'bajo' | 'medio' | 'alto'
  accesibilidad?: 'alta' | 'media' | 'baja'
  promedioValoracion?: number
  cantidadResenas?: number
  datosLogisticos?: {
    horarioApertura?: string
    horarioCierre?: string
    tiempoEstimadoVisita?: number
  }
}

export interface EventoCandidato {
  _id: string
  titulo: string
  tipo?: string
  fechaInicio: string
  fechaFin: string
  lugarReferencia?: string | { _id: string; nombre: string } | null
  promedioValoracion?: number
  cantidadResenas?: number
}

export interface Sugerencia {
  clave: string
  tipo: 'lugar' | 'evento'
  id: string
  titulo: string
  puntuacion: number
  /** Motivos ordenados por relevancia (máx. 3) */
  motivos: string[]
  /** Horario, inicio del evento… */
  cuando?: string
  zona?: string
  lugarNombre?: string
  categorias: string[]
  imagen?: string
  etiquetaVisual?: 'rojo' | 'turquesa'
  enlace: string
  favorito: NuevoFavorito
}

export interface EntradaRecomendacion {
  lugares: LugarCandidato[]
  eventos: EventoCandidato[]
  contexto: Contexto
  perfil?: PerfilRecomendacion | null
  tipoPlan?: TipoPlan
}

export interface ResultadoRecomendacion {
  /** Todas las sugerencias válidas, de mejor a peor (la vista las pagina) */
  sugerencias: Sugerencia[]
  /** Contexto realmente usado (puede ser la franja siguiente si no había nada) */
  contexto: Contexto
  ajuste: AjusteRecomendacion
}

// ---------------------------------------------------------------- Utilidades de tiempo

function minutosDelDia(fecha: Date) {
  return fecha.getHours() * 60 + fecha.getMinutes()
}

function conMinutos(base: Date, minutos: number) {
  const fecha = new Date(base)
  fecha.setHours(0, 0, 0, 0)
  fecha.setMinutes(minutos)
  return fecha
}

function horaAMinutos(hora?: string) {
  const coincidencia = /^(\d{1,2}):(\d{2})$/.exec(hora?.trim() ?? '')
  if (!coincidencia) return null
  const minutos = Number(coincidencia[1]) * 60 + Number(coincidencia[2])
  return minutos <= MINUTOS_DIA ? minutos : null
}

function minutosAHora(minutos: number) {
  const m = Math.min(minutos, MINUTOS_DIA - 1)
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function franjaDeHora(fecha: Date): Franja {
  const minutos = minutosDelDia(fecha)
  return (
    ORDEN_FRANJAS.find((f) => minutos >= FRANJAS[f].inicio && minutos < FRANJAS[f].fin) ??
    // De madrugada se proponen planes para la mañana
    'manana'
  )
}

export function festivoDe(fecha: Date) {
  const clave = `${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
  return FESTIVOS_FIJOS[clave]
}

/** Calcula la ventana de tiempo para el momento elegido, relativa a `ahora` */
export function construirContexto(ahora: Date, momento: MomentoElegido): Contexto {
  const franja = momento === 'ahora' ? franjaDeHora(ahora) : momento
  const { inicio, fin } = FRANJAS[franja]
  const minutoActual = minutosDelDia(ahora)

  // Si la franja ya ha pasado hoy (o casi), se planifica para mañana
  const mananaDia = momento !== 'ahora' && minutoActual >= fin - 30
  const dia = new Date(ahora)
  if (mananaDia) dia.setDate(dia.getDate() + 1)

  const inicioVentana =
    mananaDia || minutoActual < inicio ? conMinutos(dia, inicio) : new Date(ahora)
  const finVentana = conMinutos(dia, fin)

  return {
    momento,
    franja,
    inicio: inicioVentana,
    fin: finVentana,
    diaRelativo: mananaDia ? 'mañana' : 'hoy',
    finDeSemana: dia.getDay() === 0 || dia.getDay() === 6,
    festivo: festivoDe(dia),
  }
}

/** Siguiente franja con margen útil (para cuando a estas horas no hay nada) */
export function contextoSiguiente(contexto: Contexto): Contexto {
  const indice = ORDEN_FRANJAS.indexOf(contexto.franja)
  const siguiente = ORDEN_FRANJAS[(indice + 1) % ORDEN_FRANJAS.length]!
  const referencia = new Date(contexto.inicio)
  if (indice === ORDEN_FRANJAS.length - 1) referencia.setDate(referencia.getDate() + 1)
  const base = conMinutos(referencia, FRANJAS[siguiente].inicio - 60)
  const ctx = construirContexto(base, siguiente)
  return {
    ...ctx,
    diaRelativo: esMismoDia(ctx.inicio, contexto.inicio) ? contexto.diaRelativo : 'mañana',
  }
}

function esMismoDia(a: Date, b: Date) {
  return a.toDateString() === b.toDateString()
}

const formatoHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })
const formatoDia = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
})

function describirInicioEvento(inicio: Date, contexto: Contexto) {
  const hora = formatoHora.format(inicio)
  if (esMismoDia(inicio, contexto.inicio)) {
    return contexto.diaRelativo === 'hoy' ? `Hoy a las ${hora}` : `Mañana a las ${hora}`
  }
  return `${formatoDia.format(inicio)} · ${hora}`
}

// ---------------------------------------------------------------- Puntuación

interface Motivo {
  texto: string
  peso: number
}

function enumerar(lista: string[]) {
  if (lista.length <= 1) return lista.join('')
  return `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`
}

function valoracion(item: { promedioValoracion?: number; cantidadResenas?: number }) {
  const promedio = item.promedioValoracion ?? 0
  const total = item.cantidadResenas ?? 0
  if (total === 0 || promedio <= 0) return { puntos: 0, motivo: null }
  const puntos = (promedio - 3) * 0.8
  const motivo =
    promedio >= 4
      ? {
          texto: `Muy bien valorado: ${promedio.toLocaleString('es-ES', { maximumFractionDigits: 1 })} ★ (${total} ${total === 1 ? 'reseña' : 'reseñas'})`,
          peso: 2 + promedio / 5,
        }
      : null
  return { puntos, motivo }
}

function afinidadGustos(categorias: string[], gustos: string[]) {
  const coinciden = categorias.filter((c) => gustos.includes(c))
  return {
    puntos: Math.min(coinciden.length, 2) * 2,
    motivo: coinciden.length
      ? { texto: `Encaja con tus gustos: ${enumerar(coinciden)}`, peso: 4 + coinciden.length }
      : null,
  }
}

function puntuarLugar(
  lugar: LugarCandidato,
  contexto: Contexto,
  perfil: PerfilRecomendacion,
): { puntuacion: number; motivos: Motivo[]; cuando?: string } | null {
  const categorias = lugar.categorias ?? []
  const motivos: Motivo[] = []
  let puntuacion = 0
  const franja = FRANJAS[contexto.franja]

  // 1. Horario: el lugar debe estar abierto lo suficiente dentro de la ventana
  const ventanaInicio = minutosDelDia(contexto.inicio)
  const ventanaFin = esMismoDia(contexto.inicio, contexto.fin)
    ? minutosDelDia(contexto.fin)
    : MINUTOS_DIA
  const apertura = horaAMinutos(lugar.datosLogisticos?.horarioApertura)
  const cierreBruto = horaAMinutos(lugar.datosLogisticos?.horarioCierre)
  let cuando: string | undefined
  if (apertura !== null && cierreBruto !== null) {
    const cierre = cierreBruto <= apertura ? MINUTOS_DIA : cierreBruto
    const solape = Math.min(cierre, ventanaFin) - Math.max(apertura, ventanaInicio)
    const visita = lugar.datosLogisticos?.tiempoEstimadoVisita
    const necesario = Math.min(
      visita && visita > 0 ? visita : VISITA_POR_DEFECTO,
      90,
      ventanaFin - ventanaInicio,
    )
    if (solape < Math.max(30, necesario)) return null
    // Se muestra la hora real de cierre (p. ej. 02:00), aunque se calcule hasta medianoche
    cuando = `Abierto de ${minutosAHora(apertura)} a ${minutosAHora(cierreBruto % MINUTOS_DIA)}`
    puntuacion += 1
    motivos.push({ texto: `${cuando}, a tiempo para ir ${franja.frase}`, peso: 3 })
  }

  // 2. Momento del día
  const afinidades = categorias.map((c) => AFINIDAD_FRANJA[c]?.[contexto.franja] ?? 0)
  const mejor = afinidades.length ? Math.max(...afinidades) : 0
  // Una categoría desaconsejada (playa o montaña de noche) descarta el lugar, salvo que
  // tenga un horario que confirme que está abierto (p. ej. un chiringuito)
  const peor = afinidades.length ? Math.min(...afinidades) : 0
  if (mejor <= -2 || (peor <= -2 && !cuando)) return null
  puntuacion += mejor
  if (mejor >= 2) motivos.push({ texto: `Buen plan para ${franja.frase}`, peso: 2.5 })

  // 3. Gustos del usuario
  const gustos = afinidadGustos(categorias, perfil.gustos ?? [])
  puntuacion += gustos.puntos
  if (gustos.motivo) motivos.push(gustos.motivo)

  // 4. Movilidad y presupuesto
  if (perfil.nivelMovilidad === 'reducida') {
    if (lugar.accesibilidad === 'baja') return null
    if (lugar.accesibilidad === 'alta') {
      puntuacion += 1
      motivos.push({ texto: 'Accesible para movilidad reducida', peso: 3.5 })
    }
  }
  if (perfil.presupuesto && lugar.presupuesto) {
    if (perfil.presupuesto === 'bajo' && lugar.presupuesto === 'alto') puntuacion -= 2
    else if (perfil.presupuesto === lugar.presupuesto) {
      puntuacion += 0.5
      motivos.push({ texto: 'Acorde a tu presupuesto', peso: 1.5 })
    }
  }

  // 5. Compañía
  if (
    (perfil.hijos || perfil.compania === 'familia') &&
    categorias.some((c) => c === 'Ocio Temático' || c === 'Playa')
  ) {
    puntuacion += 1
    motivos.push({ texto: 'Buen plan para ir en familia', peso: 2 })
  }

  // 6. Fin de semana / festivo frente a entre semana
  if (contexto.finDeSemana || contexto.festivo) {
    if (lugar.etiquetaVisual === 'turquesa') {
      puntuacion += 0.5
      motivos.push({
        texto: 'Joya local: suele haber menos gente que en los imprescindibles',
        peso: 1.2,
      })
    }
  } else if (lugar.etiquetaVisual === 'rojo') {
    puntuacion += 0.5
    motivos.push({ texto: 'Entre semana es buen momento para un imprescindible', peso: 1.2 })
  }

  // 7. Valoración de la comunidad
  const val = valoracion(lugar)
  puntuacion += val.puntos
  if (val.motivo) motivos.push(val.motivo)

  if (!cuando && categorias.some((c) => CATEGORIAS_AIRE_LIBRE.has(c)))
    cuando = 'Al aire libre, sin horario'
  return { puntuacion, motivos, cuando }
}

function puntuarEvento(
  evento: EventoCandidato,
  contexto: Contexto,
  perfil: PerfilRecomendacion,
): { puntuacion: number; motivos: Motivo[]; cuando: string } | null {
  const inicio = new Date(evento.fechaInicio)
  const fin = new Date(evento.fechaFin)
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) return null
  if (fin.getTime() < contexto.inicio.getTime()) return null

  const motivos: Motivo[] = []
  let puntuacion = 0
  let cuando: string

  const coincideConVentana = inicio < contexto.fin && fin > contexto.inicio
  if (coincideConVentana) {
    if (inicio <= contexto.inicio) {
      puntuacion += 5
      cuando = `En curso hasta el ${formatoDia.format(fin)}`
      motivos.push({ texto: 'Está en marcha ahora mismo', peso: 6 })
    } else {
      puntuacion += 5
      cuando = describirInicioEvento(inicio, contexto)
      motivos.push({
        texto: `Empieza ${FRANJAS[contexto.franja].frase}: ${cuando.toLowerCase()}`,
        peso: 6,
      })
    }
  } else {
    const dias = (inicio.getTime() - contexto.inicio.getTime()) / 86_400_000
    if (dias > DIAS_EVENTO_PROXIMO) return null
    puntuacion += Math.max(0.5, 2 - dias * 0.25)
    cuando = describirInicioEvento(inicio, contexto)
    motivos.push({ texto: `Próximamente: ${cuando}`, peso: 2 })
  }

  const categorias = CATEGORIAS_EVENTO[evento.tipo ?? ''] ?? []
  const gustos = afinidadGustos(categorias, perfil.gustos ?? [])
  puntuacion += gustos.puntos
  if (gustos.motivo) motivos.push(gustos.motivo)

  if ((contexto.finDeSemana || contexto.festivo) && evento.tipo === 'festividad') {
    puntuacion += 1
    motivos.push({
      texto: contexto.festivo
        ? `Ambiente de fiesta: hoy es ${contexto.festivo}`
        : 'Plan de fiesta para el fin de semana',
      peso: 2.5,
    })
  }

  const val = valoracion(evento)
  puntuacion += val.puntos
  if (val.motivo) motivos.push(val.motivo)

  return { puntuacion, motivos, cuando }
}

function encajaEnPlan(categorias: string[], tipoPlan: TipoPlan, esEvento: boolean) {
  if (tipoPlan === 'todo') return true
  if (tipoPlan === 'eventos') return esEvento
  return categorias.some((c) => TIPOS_PLAN[tipoPlan].categorias.includes(c))
}

function nombreLugarEvento(lugar: EventoCandidato['lugarReferencia']) {
  return typeof lugar === 'object' && lugar !== null ? lugar.nombre : undefined
}

/** Puntúa y ordena todos los candidatos para un contexto y tipo de plan concretos */
export function recomendar({
  lugares,
  eventos,
  contexto,
  perfil,
  tipoPlan = 'todo',
}: EntradaRecomendacion): Sugerencia[] {
  const p = perfil ?? {}
  const sugerencias: Sugerencia[] = []

  for (const lugar of lugares) {
    const categorias = lugar.categorias ?? []
    if (!encajaEnPlan(categorias, tipoPlan, false)) continue
    const r = puntuarLugar(lugar, contexto, p)
    if (!r) continue
    const imagen = lugar.imagenes?.find((url) => url.trim())
    sugerencias.push({
      clave: `lugar:${lugar._id}`,
      tipo: 'lugar',
      id: lugar._id,
      titulo: lugar.nombre,
      puntuacion: r.puntuacion,
      motivos: ordenarMotivos(r.motivos),
      cuando: r.cuando,
      zona: lugar.zona,
      categorias,
      imagen,
      etiquetaVisual: lugar.etiquetaVisual,
      enlace: `/lugares/${encodeURIComponent(lugar._id)}`,
      favorito: {
        tipo: 'lugar',
        id: lugar._id,
        titulo: lugar.nombre,
        imagen,
        etiquetaVisual: lugar.etiquetaVisual,
        categorias: categorias.slice(0, 3),
        zona: lugar.zona,
      },
    })
  }

  for (const evento of eventos) {
    const categorias = CATEGORIAS_EVENTO[evento.tipo ?? ''] ?? []
    if (!encajaEnPlan(categorias, tipoPlan, true)) continue
    const r = puntuarEvento(evento, contexto, p)
    if (!r) continue
    const lugarNombre = nombreLugarEvento(evento.lugarReferencia)
    sugerencias.push({
      clave: `evento:${evento._id}`,
      tipo: 'evento',
      id: evento._id,
      titulo: evento.titulo,
      puntuacion: r.puntuacion,
      motivos: ordenarMotivos(r.motivos),
      cuando: r.cuando,
      lugarNombre,
      categorias: evento.tipo ? [evento.tipo] : [],
      enlace: `/eventos/${encodeURIComponent(evento._id)}`,
      favorito: {
        tipo: 'evento',
        id: evento._id,
        titulo: evento.titulo,
        tipoEvento: evento.tipo,
        fechaInicio: evento.fechaInicio,
        fechaFin: evento.fechaFin,
        lugarNombre,
      },
    })
  }

  return diversificar(
    sugerencias.sort(
      (a, b) => b.puntuacion - a.puntuacion || a.titulo.localeCompare(b.titulo, 'es'),
    ),
  )
}

function ordenarMotivos(motivos: Motivo[]) {
  return [...motivos]
    .sort((a, b) => b.peso - a.peso)
    .slice(0, 3)
    .map((m) => m.texto)
}

/**
 * Evita que los primeros puestos sean todos de la misma categoría: como mucho dos
 * seguidas por categoría principal en cada bloque de seis; el resto se mantiene detrás.
 */
function diversificar(ordenadas: Sugerencia[], bloque = 6, maxPorCategoria = 2) {
  const resultado: Sugerencia[] = []
  let pendientes = ordenadas
  while (pendientes.length) {
    const cuenta = new Map<string, number>()
    const elegidas: Sugerencia[] = []
    const aplazadas: Sugerencia[] = []
    for (const s of pendientes) {
      const categoria = `${s.tipo}:${s.categorias[0] ?? 'otros'}`
      if (elegidas.length < bloque && (cuenta.get(categoria) ?? 0) < maxPorCategoria) {
        elegidas.push(s)
        cuenta.set(categoria, (cuenta.get(categoria) ?? 0) + 1)
      } else {
        aplazadas.push(s)
      }
    }
    // Si no cabe nada más por diversidad, se completa el bloque en orden
    while (elegidas.length < bloque && aplazadas.length) elegidas.push(aplazadas.shift()!)
    resultado.push(...elegidas)
    pendientes = aplazadas
  }
  return resultado
}

/**
 * Recomienda con un respaldo inteligente para no dejar nunca la pantalla vacía:
 *   1. el contexto y tipo de plan pedidos;
 *   2. si no hay nada de ese tipo, cualquier plan en esa franja;
 *   3. si a esa hora no hay nada abierto, la franja siguiente.
 */
export function recomendarConRespaldo(entrada: EntradaRecomendacion): ResultadoRecomendacion {
  const directas = recomendar(entrada)
  if (directas.length)
    return { sugerencias: directas, contexto: entrada.contexto, ajuste: 'ninguno' }

  if (entrada.tipoPlan && entrada.tipoPlan !== 'todo') {
    const sinFiltro = recomendar({ ...entrada, tipoPlan: 'todo' })
    if (sinFiltro.length)
      return { sugerencias: sinFiltro, contexto: entrada.contexto, ajuste: 'sin-filtro' }
  }

  const siguiente = contextoSiguiente(entrada.contexto)
  const despues = recomendar({ ...entrada, contexto: siguiente, tipoPlan: 'todo' })
  if (despues.length)
    return { sugerencias: despues, contexto: siguiente, ajuste: 'siguiente-franja' }

  return { sugerencias: [], contexto: entrada.contexto, ajuste: 'ninguno' }
}

/** Descripción legible del contexto: "Hoy, jueves 4 de diciembre · por la tarde · entre semana" */
export function describirContexto(contexto: Contexto) {
  const dia = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(contexto.inicio)
  const tipoDia = contexto.festivo
    ? `festivo (${contexto.festivo})`
    : contexto.finDeSemana
      ? 'fin de semana'
      : 'entre semana'
  const relativo = contexto.diaRelativo === 'hoy' ? 'Hoy' : 'Mañana'
  return `${relativo}, ${dia} · ${FRANJAS[contexto.franja].frase} · ${tipoDia}`
}
