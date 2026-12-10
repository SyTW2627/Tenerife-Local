// src/stores/resenas.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/api'

export type TipoReferencia = 'Lugar' | 'Evento'

export interface Resena {
  _id: string
  puntuacion: number
  comentario: string
  usuario?: { nombre?: string } | string
  createdAt?: string
  updatedAt?: string
}

interface NuevaResena {
  usuario: string
  referenciaId: string
  tipoReferencia: TipoReferencia
  puntuacion: number
  comentario: string
}

const claveReferencia = (tipo: TipoReferencia, id: string) => `${tipo}:${id}`

export const useResenasStore = defineStore('resenas', () => {
  const porReferencia = ref<Record<string, Resena[]>>({})
  const cargando = ref<Record<string, boolean>>({})
  const errores = ref<Record<string, string | null>>({})

  async function cargarResenas(tipo: TipoReferencia, id: string) {
    const clave = claveReferencia(tipo, id)
    cargando.value[clave] = true
    errores.value[clave] = null

    try {
      const respuesta = await api.get<Resena[]>(`/resenas/${tipo}/${id}`)
      porReferencia.value[clave] = respuesta.data
    } catch (e) {
      errores.value[clave] = e instanceof Error ? e.message : 'No se pudieron cargar las reseñas'
    } finally {
      cargando.value[clave] = false
    }
  }

  async function publicarResena(datos: NuevaResena): Promise<boolean> {
    const clave = claveReferencia(datos.tipoReferencia, datos.referenciaId)
    errores.value[clave] = null

    try {
      const respuesta = await api.post<Resena>('/resenas', datos)
      porReferencia.value[clave] = [respuesta.data, ...(porReferencia.value[clave] ?? [])]
      return true
    } catch (e) {
      errores.value[clave] = e instanceof Error ? e.message : 'No se pudo publicar la reseña'
      return false
    }
  }

  return { porReferencia, cargando, errores, cargarResenas, publicarResena }
})
