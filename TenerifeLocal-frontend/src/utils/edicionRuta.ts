/**
 * Operaciones de edición del itinerario de una ruta.
 *
 * Son funciones puras e inmutables: reciben los días y devuelven unos nuevos, sin tocar
 * los originales, para que el store pueda guardar o descartar el resultado.
 *
 * Al reordenar, cada parada conserva su DURACIÓN y cada posición conserva el HUECO que
 * había antes de ella; así el horario sigue siendo coherente sin solapes.
 */
import type { ActividadRuta, DiaRuta } from '@/stores/rutas'

const MINUTOS_DIA = 24 * 60
const HUECO_AL_MOVER = 30
const INICIO_DIA_VACIO = 10 * 60

export class ErrorEdicion extends Error {}

export function horaAMinutos(hora: string) {
  const coincidencia = /^(\d{1,2}):(\d{2})$/.exec(hora.trim())
  if (!coincidencia) return null
  const horas = Number(coincidencia[1])
  const minutos = Number(coincidencia[2])
  if (horas > 23 || minutos > 59) return null
  return horas * 60 + minutos
}

export function minutosAHora(total: number) {
  const m = Math.max(0, Math.min(total, MINUTOS_DIA - 1))
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

function duracion(actividad: ActividadRuta) {
  const inicio = horaAMinutos(actividad.horaInicio)
  const fin = horaAMinutos(actividad.horaFin)
  return inicio !== null && fin !== null && fin > inicio ? fin - inicio : 60
}

function copiarDias(dias: DiaRuta[]) {
  return dias.map((dia) => ({ ...dia, actividades: [...dia.actividades] }))
}

function comprobarPosicion(dias: DiaRuta[], dia: number, indice: number) {
  const actividad = dias[dia]?.actividades[indice]
  if (!actividad) throw new ErrorEdicion('La parada que intentas editar ya no existe.')
  return actividad
}

/** Un día no puede quedarse sin paradas al quitar o mover la última (SCRUM-119) */
export function esUltimaParadaDelDia(dias: DiaRuta[], dia: number) {
  return (dias[dia]?.actividades.length ?? 0) <= 1
}

function impedirDiaVacio(dias: DiaRuta[], dia: number, accion: string) {
  if (esUltimaParadaDelDia(dias, dia)) {
    throw new ErrorEdicion(
      `No se puede ${accion} la única parada del día ${dias[dia]!.diaNumero}: cada día de la ruta necesita al menos una.`,
    )
  }
}

/**
 * Reasigna horarios a una nueva ordenación: empieza a la hora de la primera parada
 * original y respeta los huecos por posición y la duración de cada parada.
 */
export function retemporizar(original: ActividadRuta[], nuevo: ActividadRuta[]): ActividadRuta[] {
  if (nuevo.length === 0) return []
  const base = original.length ? original : nuevo
  const inicioDia = horaAMinutos(base[0]!.horaInicio) ?? INICIO_DIA_VACIO
  const huecos = base.map((actividad, i) => {
    if (i === 0) return 0
    const finAnterior = horaAMinutos(base[i - 1]!.horaFin)
    const inicio = horaAMinutos(actividad.horaInicio)
    return finAnterior !== null && inicio !== null ? Math.max(0, inicio - finAnterior) : 0
  })

  let t = inicioDia
  return nuevo.map((actividad, i) => {
    if (i > 0) t += huecos[i] ?? HUECO_AL_MOVER
    const inicio = t
    t += duracion(actividad)
    return { ...actividad, horaInicio: minutosAHora(inicio), horaFin: minutosAHora(t) }
  })
}

/** Sube (-1) o baja (+1) una parada dentro de su día */
export function moverParada(dias: DiaRuta[], dia: number, indice: number, delta: -1 | 1) {
  comprobarPosicion(dias, dia, indice)
  const destino = indice + delta
  const actividades = dias[dia]!.actividades
  if (destino < 0 || destino >= actividades.length) {
    throw new ErrorEdicion(
      delta < 0 ? 'Esta parada ya es la primera del día.' : 'Esta parada ya es la última del día.',
    )
  }
  const reordenadas = [...actividades]
  const [movida] = reordenadas.splice(indice, 1)
  reordenadas.splice(destino, 0, movida!)

  const copia = copiarDias(dias)
  copia[dia]!.actividades = retemporizar(actividades, reordenadas)
  return copia
}

/** Mueve una parada al final de otro día (tras la última, con un margen de 30 min) */
export function moverADia(dias: DiaRuta[], dia: number, indice: number, diaDestino: number) {
  const actividad = comprobarPosicion(dias, dia, indice)
  if (!dias[diaDestino]) throw new ErrorEdicion('El día de destino no existe.')
  if (diaDestino === dia) return dias
  impedirDiaVacio(dias, dia, 'mover')

  const copia = copiarDias(dias)
  copia[dia]!.actividades.splice(indice, 1)

  const destino = copia[diaDestino]!.actividades
  const ultima = destino[destino.length - 1]
  const inicio = ultima
    ? (horaAMinutos(ultima.horaFin) ?? INICIO_DIA_VACIO) + HUECO_AL_MOVER
    : (horaAMinutos(actividad.horaInicio) ?? INICIO_DIA_VACIO)
  const fin = inicio + duracion(actividad)
  if (fin > MINUTOS_DIA - 1) {
    throw new ErrorEdicion(
      `No cabe en el día ${copia[diaDestino]!.diaNumero}: terminaría después de medianoche.`,
    )
  }
  destino.push({ ...actividad, horaInicio: minutosAHora(inicio), horaFin: minutosAHora(fin) })
  return copia
}

/** Quita una parada; el resto mantiene su horario (queda tiempo libre). Nunca deja el día vacío */
export function quitarParada(dias: DiaRuta[], dia: number, indice: number) {
  comprobarPosicion(dias, dia, indice)
  impedirDiaVacio(dias, dia, 'quitar')
  const copia = copiarDias(dias)
  copia[dia]!.actividades.splice(indice, 1)
  return copia
}

/** Cambia el horario de una parada validando el formato y que no se solape con sus vecinas */
export function editarHorario(
  dias: DiaRuta[],
  dia: number,
  indice: number,
  horaInicio: string,
  horaFin: string,
) {
  comprobarPosicion(dias, dia, indice)
  const inicio = horaAMinutos(horaInicio)
  const fin = horaAMinutos(horaFin)
  if (inicio === null || fin === null) {
    throw new ErrorEdicion('Introduce las horas con el formato HH:MM.')
  }
  if (fin <= inicio) throw new ErrorEdicion('La hora de fin debe ser posterior a la de inicio.')

  const actividades = dias[dia]!.actividades
  const anterior = actividades[indice - 1]
  const siguiente = actividades[indice + 1]
  const finAnterior = anterior ? horaAMinutos(anterior.horaFin) : null
  const inicioSiguiente = siguiente ? horaAMinutos(siguiente.horaInicio) : null
  if (finAnterior !== null && inicio < finAnterior) {
    throw new ErrorEdicion(
      `Se solapa con «${anterior!.titulo}», que termina a las ${anterior!.horaFin}.`,
    )
  }
  if (inicioSiguiente !== null && fin > inicioSiguiente) {
    throw new ErrorEdicion(
      `Se solapa con «${siguiente!.titulo}», que empieza a las ${siguiente!.horaInicio}.`,
    )
  }

  const copia = copiarDias(dias)
  copia[dia]!.actividades[indice] = {
    ...actividades[indice]!,
    horaInicio: minutosAHora(inicio),
    horaFin: minutosAHora(fin),
  }
  return copia
}
