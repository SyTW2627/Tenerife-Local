import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/api'
import type { ZonaTenerife, Presupuesto, AccesibilidadLugar } from '@/constants/taxonomia'

export interface Lugar {
  _id: string
  nombre: string
  descripcion: string
  etiquetaVisual: 'rojo' | 'turquesa'
  categorias: string[]
  direccion?: string
  imagenes?: string[]
  sitioWeb?: string
  datosLogisticos?: {
    horarioApertura?: string
    horarioCierre?: string
    tiempoEstimadoVisita?: number
  }
  /** Calculados por el backend en GET /lugares */
  cantidadResenas?: number
  promedioValoracion?: number
  zona?: ZonaTenerife
  presupuesto?: Presupuesto
  accesibilidad?: AccesibilidadLugar
}

export interface FiltrosLugares {
  zona?: ZonaTenerife | ''
  presupuesto?: Presupuesto | ''
  accesibilidad?: AccesibilidadLugar | ''
}

function esLugar(value: unknown): value is Lugar {
  if (typeof value !== 'object' || value === null) return false

  const lugar = value as Record<string, unknown>
  return (
    typeof lugar._id === 'string' &&
    typeof lugar.nombre === 'string' &&
    typeof lugar.descripcion === 'string' &&
    (lugar.etiquetaVisual === 'rojo' || lugar.etiquetaVisual === 'turquesa') &&
    Array.isArray(lugar.categorias)
  )
}

export const useLugaresStore = defineStore('lugares', () => {
  const lugares = ref<Lugar[]>([])
  const cargando = ref(false)
  const error = ref<string | null>(null)

  async function obtenerLugares(
    texto = '',
    categorias: string[] = [],
    orden = '',
    filtros: FiltrosLugares = {},
  ) {
    cargando.value = true
    error.value = null

    try {
      const params: Record<string, string> = {}
      if (texto) params.texto = texto
      if (categorias.length > 0) params.gustos = categorias.join(',')
      if (orden) params.orden = orden
      if (filtros.zona) params.zona = filtros.zona
      if (filtros.presupuesto) params.presupuesto = filtros.presupuesto
      if (filtros.accesibilidad) params.accesibilidad = filtros.accesibilidad

      const respuesta = await api.get<unknown>('/lugares', { params })

      if (!Array.isArray(respuesta.data) || !respuesta.data.every(esLugar)) {
        throw new Error('La API no devolvió una lista válida de lugares. Revisa el proxy /api.')
      }

      lugares.value = respuesta.data
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudieron cargar los lugares'
    } finally {
      cargando.value = false
    }
  }

  async function obtenerLugar(id: string): Promise<Lugar> {
    const respuesta = await api.get<unknown>(`/lugares/${encodeURIComponent(id)}`)
    if (!esLugar(respuesta.data)) {
      throw new Error('La API no devolvió un lugar válido.')
    }
    return respuesta.data
  }

  return { lugares, cargando, error, obtenerLugares, obtenerLugar }
})