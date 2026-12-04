/**
 * Fechas del formulario de rutas (SCRUM-119).
 *
 * Las rutas son por Tenerife, así que "hoy" se calcula en la hora de Canarias, igual que
 * el backend: así no hay desfases de día si el navegador está en otra zona horaria.
 * Los días se manejan como texto YYYY-MM-DD (lo que usa `<input type="date">`) y las
 * cuentas se hacen en UTC a mediodía para no depender del horario de verano.
 */

export const ZONA_HORARIA_RUTAS = 'Atlantic/Canary'
export const MAX_DIAS_RUTA = 14
/** A partir de esta hora (Canarias) ya no se puede empezar una ruta hoy */
export const ULTIMA_HORA_INICIO_HOY = 20 * 60

const formateador = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA_RUTAS,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Día (YYYY-MM-DD) y minutos del día en la hora de Canarias */
export function ahoraEnCanarias(ahora: Date = new Date()) {
  const partes: Record<string, string> = {}
  for (const parte of formateador.formatToParts(ahora)) partes[parte.type] = parte.value
  return {
    dia: `${partes.year}-${partes.month}-${partes.day}`,
    minutos: Number(partes.hour) * 60 + Number(partes.minute),
  }
}

/** Comprueba que el texto es una fecha YYYY-MM-DD que existe en el calendario */
export function esDiaValido(dia: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false
  const fecha = new Date(`${dia}T12:00:00.000Z`)
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === dia
}

export function sumarDias(dia: string, cantidad: number) {
  const fecha = new Date(`${dia}T12:00:00.000Z`)
  fecha.setUTCDate(fecha.getUTCDate() + cantidad)
  return fecha.toISOString().slice(0, 10)
}

function diasEntre(inicio: string, fin: string) {
  const ms =
    new Date(`${fin}T12:00:00.000Z`).getTime() - new Date(`${inicio}T12:00:00.000Z`).getTime()
  return Math.round(ms / 86_400_000)
}

/** Primer día que se puede elegir: hoy, o mañana si hoy ya es demasiado tarde */
export function primerDiaDisponible(ahora: Date = new Date()) {
  const { dia, minutos } = ahoraEnCanarias(ahora)
  return minutos >= ULTIMA_HORA_INICIO_HOY ? sumarDias(dia, 1) : dia
}

/** Límites para los selectores de fecha del formulario */
export function limitesFechas(fechaInicio: string, ahora: Date = new Date()) {
  const minimo = primerDiaDisponible(ahora)
  const inicioValido = esDiaValido(fechaInicio) && fechaInicio >= minimo ? fechaInicio : minimo
  return {
    minInicio: minimo,
    minFin: inicioValido,
    maxFin: sumarDias(inicioValido, MAX_DIAS_RUTA - 1),
  }
}

/** Devuelve el motivo por el que el rango no es válido, o null si se puede generar */
export function validarRangoRuta(
  fechaInicio: string,
  fechaFin: string,
  ahora: Date = new Date(),
): string | null {
  if (!fechaInicio || !fechaFin) return 'Indica la fecha de inicio y la de fin.'
  if (!esDiaValido(fechaInicio) || !esDiaValido(fechaFin)) return 'Las fechas no son válidas.'

  const { dia: hoy, minutos } = ahoraEnCanarias(ahora)
  if (fechaInicio < hoy) return 'La fecha de inicio no puede ser anterior a hoy.'
  if (fechaInicio === hoy && minutos >= ULTIMA_HORA_INICIO_HOY) {
    return 'Ya es tarde para empezar la ruta hoy. Elige una fecha a partir de mañana.'
  }
  if (fechaFin < fechaInicio) return 'La fecha de fin no puede ser anterior a la de inicio.'
  if (diasEntre(fechaInicio, fechaFin) + 1 > MAX_DIAS_RUTA) {
    return `La ruta no puede durar más de ${MAX_DIAS_RUTA} días.`
  }
  return null
}
