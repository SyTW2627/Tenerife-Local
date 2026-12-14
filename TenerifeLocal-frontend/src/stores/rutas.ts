import axios from 'axios'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/api'

export type TipoActividadRuta = 'lugar' | 'evento' | 'comida'

export interface ActividadRuta {
  horaInicio: string
  horaFin: string
  tipo: TipoActividadRuta
  titulo: string
  descripcion?: string
  ubicacion?: string
  /** Id del lugar o evento de origen (las paradas de comida apuntan a un lugar) */
  referenciaId?: string
  etiquetaVisual?: 'rojo' | 'turquesa'
  /** Ubicación guardada por el planificador (rutas nuevas); las antiguas no la tienen */
  coordenadas?: { lat: number; lng: number }
}

export type NivelTrafico = 'fluido' | 'moderado' | 'denso'

export interface DiaRuta {
  diaNumero: number
  fecha: string
  actividades: ActividadRuta[]
  zona?: string
  /** Tráfico estimado en los desplazamientos del día */
  trafico?: { nivel: NivelTrafico; aviso?: string }
}

export interface FranjaTrafico {
  zona: string
  horaInicio: string
  horaFin: string
  nivel: NivelTrafico
  motivo: string
}

export interface PrevisionTraficoDia {
  fecha: string
  tipoDia: 'laborable' | 'sabado' | 'festivo'
  nivel: NivelTrafico
  franjas: FranjaTrafico[]
  consejo: string
}

export interface PrevisionTrafico {
  fuente: { tipo: string; descripcion: string }
  dias: PrevisionTraficoDia[]
}

function esPrevisionTrafico(valor: unknown): valor is PrevisionTrafico {
  if (typeof valor !== 'object' || valor === null) return false
  const datos = valor as Record<string, unknown>
  return (
    Array.isArray(datos.dias) &&
    datos.dias.every(
      (d) =>
        typeof d === 'object' &&
        d !== null &&
        typeof (d as Record<string, unknown>).fecha === 'string' &&
        Array.isArray((d as Record<string, unknown>).franjas),
    )
  )
}

export interface Ruta {
  _id: string
  usuario: string
  titulo: string
  fechaInicio: string
  fechaFin: string
  gustosAplicados: string[]
  dias: DiaRuta[]
}

export interface DatosGenerarRuta {
  fechaInicio: string
  fechaFin: string
  titulo?: string
}

/**
 * El backend aún no permite actualizar rutas (ver docs/contrato-edicion-rutas.md). Mientras
 * tanto, las ediciones se guardan en localStorage y se aplican al cargar la ruta.
 */
const PREFIJO_EDICION = 'tenerifelocal:rutas-editadas:v1:'

interface EdicionLocal {
  dias: DiaRuta[]
  editadaEn: string
}

function leerEdicionLocal(id: string): EdicionLocal | null {
  try {
    const crudo = localStorage.getItem(PREFIJO_EDICION + id)
    if (!crudo) return null
    const datos = JSON.parse(crudo) as Partial<EdicionLocal>
    return Array.isArray(datos.dias) && typeof datos.editadaEn === 'string'
      ? (datos as EdicionLocal)
      : null
  } catch {
    return null
  }
}

function aplicarEdicionLocal(ruta: Ruta): Ruta {
  const edicion = leerEdicionLocal(ruta._id)
  return edicion ? { ...ruta, dias: edicion.dias } : ruta
}

/** El endpoint no existe (404/405/501): se recuerda para no repetir la petición */
let endpointEdicionDisponible = true

function endpointNoDisponible(error: unknown) {
  return axios.isAxiosError(error) && [404, 405, 501].includes(error.response?.status ?? 0)
}

function mensajeError(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message
  }
  return error instanceof Error ? error.message : fallback
}

export const useRutasStore = defineStore('rutas', () => {
  const rutas = ref<Ruta[]>([])
  const rutaActual = ref<Ruta | null>(null)
  const cargando = ref(false)
  const error = ref<string | null>(null)
  const guardando = ref(false)
  /** La ruta actual tiene cambios guardados solo en este navegador */
  const edicionLocal = ref(false)

  async function obtenerRutas() {
    cargando.value = true
    error.value = null
    try {
      const respuesta = await api.get<Ruta[]>('/rutas')
      rutas.value = respuesta.data.map(aplicarEdicionLocal)
    } catch (e) {
      error.value = mensajeError(e, 'No se pudieron cargar tus rutas.')
    } finally {
      cargando.value = false
    }
  }

  async function obtenerRuta(id: string) {
    cargando.value = true
    error.value = null
    rutaActual.value = null
    edicionLocal.value = false
    try {
      const respuesta = await api.get<Ruta>(`/rutas/${encodeURIComponent(id)}`)
      rutaActual.value = aplicarEdicionLocal(respuesta.data)
      edicionLocal.value = leerEdicionLocal(id) !== null
    } catch (e) {
      error.value = mensajeError(e, 'No se pudo cargar la ruta.')
    } finally {
      cargando.value = false
    }
  }

  async function generarRuta(datos: DatosGenerarRuta) {
    cargando.value = true
    error.value = null
    try {
      const respuesta = await api.post<Ruta>('/rutas/generar', datos)
      rutaActual.value = respuesta.data
      rutas.value = [
        respuesta.data,
        ...rutas.value.filter((ruta) => ruta._id !== respuesta.data._id),
      ]
      return respuesta.data
    } catch (e) {
      error.value = mensajeError(e, 'No se pudo generar la ruta.')
      throw e
    } finally {
      cargando.value = false
    }
  }

  /** Previsión estimada de tráfico para las fechas de una ruta (no modifica el estado) */
  async function obtenerPrevisionTrafico(fechaInicio: string, fechaFin: string) {
    try {
      const respuesta = await api.get<unknown>('/rutas/trafico', {
        params: { fechaInicio, fechaFin },
      })
      if (!esPrevisionTrafico(respuesta?.data)) {
        throw new Error('La previsión de tráfico no tiene un formato válido.')
      }
      return respuesta.data
    } catch (e) {
      throw new Error(mensajeError(e, 'No se pudo obtener la previsión de tráfico.'))
    }
  }

  async function eliminarRuta(id: string) {
    cargando.value = true
    error.value = null
    try {
      await api.delete(`/rutas/${encodeURIComponent(id)}`)
      try {
        localStorage.removeItem(PREFIJO_EDICION + id)
      } catch {
        // Sin almacenamiento local no hay nada que limpiar
      }
      rutas.value = rutas.value.filter((ruta) => ruta._id !== id)
      if (rutaActual.value?._id === id) rutaActual.value = null
    } catch (e) {
      error.value = mensajeError(e, 'No se pudo eliminar la ruta.')
      throw e
    } finally {
      cargando.value = false
    }
  }

  /**
   * Guarda el itinerario editado de la ruta actual. Intenta `PATCH /rutas/:id` y, si el
   * backend todavía no lo ofrece, lo guarda en este navegador. Lanza un error si no se
   * puede guardar de ninguna forma; en ese caso la ruta actual no cambia.
   */
  async function guardarItinerario(id: string, dias: DiaRuta[]) {
    guardando.value = true
    try {
      let guardada: Ruta | null = null
      if (endpointEdicionDisponible) {
        try {
          const respuesta = await api.patch<Ruta>(`/rutas/${encodeURIComponent(id)}`, { dias })
          guardada = respuesta.data
        } catch (e) {
          if (!endpointNoDisponible(e)) throw new Error(mensajeError(e, 'No se pudo guardar.'))
          endpointEdicionDisponible = false
        }
      }

      if (guardada) {
        try {
          localStorage.removeItem(PREFIJO_EDICION + id)
        } catch {
          // Sin almacenamiento local no hay copia que limpiar
        }
        edicionLocal.value = false
      } else {
        try {
          const edicion: EdicionLocal = { dias, editadaEn: new Date().toISOString() }
          localStorage.setItem(PREFIJO_EDICION + id, JSON.stringify(edicion))
        } catch {
          throw new Error('No se pudieron guardar los cambios en este navegador.')
        }
        edicionLocal.value = true
      }

      const actual = rutaActual.value?._id === id ? rutaActual.value : null
      const base = guardada ?? actual ?? rutas.value.find((r) => r._id === id)
      if (!base) return null
      const actualizada: Ruta = { ...base, dias: guardada?.dias ?? dias }
      if (actual) rutaActual.value = actualizada
      rutas.value = rutas.value.map((r) => (r._id === id ? actualizada : r))
      return actualizada
    } finally {
      guardando.value = false
    }
  }

  /** Descarta los cambios locales y vuelve a cargar la ruta original */
  async function descartarEdicionLocal(id: string) {
    try {
      localStorage.removeItem(PREFIJO_EDICION + id)
    } catch {
      // Nada que limpiar
    }
    await obtenerRuta(id)
  }

  return {
    rutas,
    rutaActual,
    cargando,
    error,
    guardando,
    edicionLocal,
    guardarItinerario,
    descartarEdicionLocal,
    obtenerRutas,
    obtenerRuta,
    generarRuta,
    eliminarRuta,
    obtenerPrevisionTrafico,
  }
})

/** Solo para tests: vuelve a intentar el endpoint de edición */
export function reiniciarDeteccionEndpointEdicion() {
  endpointEdicionDisponible = true
}
