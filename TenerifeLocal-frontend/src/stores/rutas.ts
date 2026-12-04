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
}

export interface DiaRuta {
  diaNumero: number
  fecha: string
  actividades: ActividadRuta[]
  zona?: string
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

  async function obtenerRutas() {
    cargando.value = true
    error.value = null
    try {
      const respuesta = await api.get<Ruta[]>('/rutas')
      rutas.value = respuesta.data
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
    try {
      const respuesta = await api.get<Ruta>(`/rutas/${encodeURIComponent(id)}`)
      rutaActual.value = respuesta.data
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

  async function eliminarRuta(id: string) {
    cargando.value = true
    error.value = null
    try {
      await api.delete(`/rutas/${encodeURIComponent(id)}`)
      rutas.value = rutas.value.filter((ruta) => ruta._id !== id)
      if (rutaActual.value?._id === id) rutaActual.value = null
    } catch (e) {
      error.value = mensajeError(e, 'No se pudo eliminar la ruta.')
      throw e
    } finally {
      cargando.value = false
    }
  }

  return {
    rutas,
    rutaActual,
    cargando,
    error,
    obtenerRutas,
    obtenerRuta,
    generarRuta,
    eliminarRuta,
  }
})
