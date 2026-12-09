import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/api'

export type TipoEvento = 'festividad' | 'actividad cultural' | 'evento local' | 'evento deportivo' | 'gastronomía'
export type PeriodoEvento = 'todos' | 'proximos' | 'pasados'

export interface Evento {
  _id: string
  titulo: string
  tipo?: TipoEvento
  fechaInicio: string
  fechaFin: string
  imagenes?: string[]
  lugarReferencia?: string | { _id: string; nombre: string } | null
  cantidadResenas?: number
  promedioValoracion?: number
}

function esEvento(value: unknown): value is Evento {
  if (typeof value !== 'object' || value === null) return false
  const evento = value as Record<string, unknown>
  return (
    typeof evento._id === 'string' &&
    typeof evento.titulo === 'string' &&
    typeof evento.fechaInicio === 'string' &&
    typeof evento.fechaFin === 'string'
  )
}

export const useEventosStore = defineStore('eventos', () => {
  const eventos = ref<Evento[]>([])
  const cargando = ref(false)
  const error = ref<string | null>(null)

  async function obtenerEventos(
    texto = '',
    orden = '',
    tipo: TipoEvento | '' = '',
    periodo: PeriodoEvento = 'todos',
  ) {
    cargando.value = true
    error.value = null

    try {
      const params: Record<string, string> = {}
      if (texto.trim()) params.texto = texto.trim()
      if (orden) params.orden = orden
      if (tipo) params.tipo = tipo
      if (periodo !== 'todos') params.periodo = periodo

      const respuesta = await api.get<unknown>('/eventos', { params })

      if (!Array.isArray(respuesta.data) || !respuesta.data.every(esEvento)) {
        throw new Error('La API no devolvió una lista válida de eventos. Revisa el proxy /api.')
      }
      eventos.value = respuesta.data
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudieron cargar los eventos'
    } finally {
      cargando.value = false
    }
  }

  return { eventos, cargando, error, obtenerEventos }
})