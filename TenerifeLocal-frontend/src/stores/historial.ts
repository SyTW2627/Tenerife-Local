/**
 * Historial del usuario: reseñas escritas y propuestas de lugares/eventos.
 *
 * Contrato previsto con el backend (aún no implementado, ver TenerifeLocal-frontend/docs/contrato-historial-usuario.md):
 *   GET /usuarios/me/resenas    -> ResenaUsuarioApi[]
 *   GET /usuarios/me/propuestas -> { lugares: LugarPropuestoApi[], eventos: EventoPropuestoApi[] }
 *
 * Mientras esos endpoints respondan 404 se usa un respaldo con datos públicos:
 *   - reseñas: se consultan las reseñas de cada lugar y evento y se filtran por usuario;
 *   - propuestas: solo se ven las aprobadas (los listados públicos ocultan el resto).
 * En ese caso `modo` vale 'parcial' para que la vista lo indique.
 */
import axios from 'axios'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/api'
import { useUsuarioStore } from '@/stores/usuario'

export type TipoReferencia = 'Lugar' | 'Evento'
export type EstadoPropuesta = 'pendiente' | 'aprobado' | 'rechazado'
export type ModoHistorial = 'completo' | 'parcial'

export interface ResenaUsuario {
  _id: string
  tipoReferencia: TipoReferencia
  referenciaId: string
  /** Nombre del lugar o título del evento, si se conoce */
  nombreReferencia?: string
  puntuacion: number
  comentario: string
  createdAt?: string
}

export interface PropuestaUsuario {
  _id: string
  tipo: 'lugar' | 'evento'
  nombre: string
  estado: EstadoPropuesta
  createdAt?: string
  /** Datos clave: zona/categorías de un lugar o fecha/tipo de un evento */
  zona?: string
  categorias?: string[]
  fechaInicio?: string
  tipoEvento?: string
}

/** Peticiones simultáneas máximas al recorrer fichas en el modo de respaldo */
const CONCURRENCIA_RESPALDO = 6

type Registro = Record<string, unknown>

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function texto(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim() ? valor : undefined
}

/** Acepta un id plano o un documento poblado ({ _id }) */
function idDe(valor: unknown): string | undefined {
  if (typeof valor === 'string') return valor
  if (esRegistro(valor)) return texto(valor._id) ?? texto(valor.id)
  return undefined
}

function estadoValido(valor: unknown): EstadoPropuesta {
  // Los documentos antiguos sin campo estado se publicaban directamente
  return valor === 'pendiente' || valor === 'rechazado' ? valor : 'aprobado'
}

function esNoEncontrado(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404
}

function mensajeError(error: unknown, alternativo: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? alternativo
  }
  return error instanceof Error ? error.message : alternativo
}

function normalizarResena(valor: unknown, nombres?: Map<string, string>): ResenaUsuario | null {
  if (!esRegistro(valor)) return null
  const _id = texto(valor._id)
  const referenciaId = idDe(valor.referenciaId) ?? idDe(valor.referencia)
  const tipo = valor.tipoReferencia
  const puntuacion = Number(valor.puntuacion)
  if (!_id || !referenciaId || (tipo !== 'Lugar' && tipo !== 'Evento')) return null
  if (!Number.isFinite(puntuacion)) return null

  const referencia = esRegistro(valor.referencia) ? valor.referencia : undefined
  return {
    _id,
    tipoReferencia: tipo,
    referenciaId,
    nombreReferencia:
      texto(referencia?.nombre) ?? texto(referencia?.titulo) ?? nombres?.get(referenciaId),
    puntuacion: Math.min(5, Math.max(1, Math.round(puntuacion))),
    comentario: texto(valor.comentario) ?? '',
    createdAt: texto(valor.createdAt),
  }
}

function normalizarLugar(valor: unknown): PropuestaUsuario | null {
  if (!esRegistro(valor)) return null
  const _id = texto(valor._id)
  const nombre = texto(valor.nombre)
  if (!_id || !nombre) return null
  return {
    _id,
    tipo: 'lugar',
    nombre,
    estado: estadoValido(valor.estado),
    createdAt: texto(valor.createdAt),
    zona: texto(valor.zona),
    categorias: Array.isArray(valor.categorias)
      ? valor.categorias.filter((c): c is string => typeof c === 'string')
      : undefined,
  }
}

function normalizarEvento(valor: unknown): PropuestaUsuario | null {
  if (!esRegistro(valor)) return null
  const _id = texto(valor._id)
  const nombre = texto(valor.titulo) ?? texto(valor.nombre)
  if (!_id || !nombre) return null
  return {
    _id,
    tipo: 'evento',
    nombre,
    estado: estadoValido(valor.estado),
    createdAt: texto(valor.createdAt),
    fechaInicio: texto(valor.fechaInicio),
    tipoEvento: texto(valor.tipo),
  }
}

function porFechaDesc<T extends { createdAt?: string }>(a: T, b: T) {
  return (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
}

/** Ejecuta las tareas con un máximo de peticiones en paralelo */
async function enLotes<T, R>(elementos: T[], tarea: (elemento: T) => Promise<R>) {
  const resultados: PromiseSettledResult<R>[] = []
  for (let i = 0; i < elementos.length; i += CONCURRENCIA_RESPALDO) {
    const lote = elementos.slice(i, i + CONCURRENCIA_RESPALDO)
    resultados.push(...(await Promise.allSettled(lote.map(tarea))))
  }
  return resultados
}

export const useHistorialStore = defineStore('historial', () => {
  const resenas = ref<ResenaUsuario[]>([])
  const propuestas = ref<PropuestaUsuario[]>([])
  const cargandoResenas = ref(false)
  const cargandoPropuestas = ref(false)
  const errorResenas = ref<string | null>(null)
  const errorPropuestas = ref<string | null>(null)
  const modoResenas = ref<ModoHistorial>('completo')
  const modoPropuestas = ref<ModoHistorial>('completo')

  // Listados públicos compartidos por ambos respaldos (una sola petición por carga)
  let catalogo: Promise<{ lugares: Registro[]; eventos: Registro[] }> | null = null

  function obtenerCatalogo() {
    catalogo ??= Promise.all([api.get<unknown>('/lugares'), api.get<unknown>('/eventos')])
      .then(([lugares, eventos]) => ({
        lugares: Array.isArray(lugares.data) ? lugares.data.filter(esRegistro) : [],
        eventos: Array.isArray(eventos.data) ? eventos.data.filter(esRegistro) : [],
      }))
      .catch((error) => {
        catalogo = null
        throw error
      })
    return catalogo
  }

  function idUsuario() {
    const id = useUsuarioStore().usuario?.id
    if (!id) throw new Error('Inicia sesión para ver tu historial.')
    return id
  }

  async function resenasDeRespaldo(usuarioId: string) {
    const { lugares, eventos } = await obtenerCatalogo()
    const fichas = [
      ...lugares.map((l) => ({
        tipo: 'Lugar' as const,
        id: texto(l._id),
        nombre: texto(l.nombre),
      })),
      ...eventos.map((e) => ({
        tipo: 'Evento' as const,
        id: texto(e._id),
        nombre: texto(e.titulo),
      })),
    ].filter((f): f is { tipo: TipoReferencia; id: string; nombre: string | undefined } => !!f.id)

    const nombres = new Map(fichas.flatMap((f) => (f.nombre ? [[f.id, f.nombre] as const] : [])))
    const respuestas = await enLotes(fichas, (f) =>
      api.get<unknown>(`/resenas/${f.tipo}/${encodeURIComponent(f.id)}`),
    )
    if (fichas.length > 0 && respuestas.every((r) => r.status === 'rejected')) {
      throw (respuestas[0] as PromiseRejectedResult).reason
    }

    return respuestas
      .flatMap((r) => (r.status === 'fulfilled' && Array.isArray(r.value.data) ? r.value.data : []))
      .filter((r) => esRegistro(r) && idDe(r.usuario) === usuarioId)
      .map((r) => normalizarResena(r, nombres))
      .filter((r): r is ResenaUsuario => r !== null)
  }

  async function propuestasDeRespaldo(usuarioId: string) {
    const { lugares, eventos } = await obtenerCatalogo()
    const mias = (doc: Registro) => idDe(doc.creadoPor) === usuarioId
    return [
      ...lugares.filter(mias).map(normalizarLugar),
      ...eventos.filter(mias).map(normalizarEvento),
    ].filter((p): p is PropuestaUsuario => p !== null)
  }

  async function cargarResenas() {
    cargandoResenas.value = true
    errorResenas.value = null
    try {
      const usuarioId = idUsuario()
      try {
        const respuesta = await api.get<unknown>('/usuarios/me/resenas')
        const datos = Array.isArray(respuesta.data) ? respuesta.data : []
        resenas.value = datos
          .map((r) => normalizarResena(r))
          .filter((r): r is ResenaUsuario => r !== null)
        modoResenas.value = 'completo'
      } catch (error) {
        if (!esNoEncontrado(error)) throw error
        resenas.value = await resenasDeRespaldo(usuarioId)
        modoResenas.value = 'parcial'
      }
      resenas.value.sort(porFechaDesc)
    } catch (error) {
      errorResenas.value = mensajeError(error, 'No se pudieron cargar tus reseñas.')
    } finally {
      cargandoResenas.value = false
    }
  }

  async function cargarPropuestas() {
    cargandoPropuestas.value = true
    errorPropuestas.value = null
    try {
      const usuarioId = idUsuario()
      try {
        const respuesta = await api.get<unknown>('/usuarios/me/propuestas')
        const datos = esRegistro(respuesta.data) ? respuesta.data : {}
        propuestas.value = [
          ...(Array.isArray(datos.lugares) ? datos.lugares.map(normalizarLugar) : []),
          ...(Array.isArray(datos.eventos) ? datos.eventos.map(normalizarEvento) : []),
        ].filter((p): p is PropuestaUsuario => p !== null)
        modoPropuestas.value = 'completo'
      } catch (error) {
        if (!esNoEncontrado(error)) throw error
        propuestas.value = await propuestasDeRespaldo(usuarioId)
        modoPropuestas.value = 'parcial'
      }
      propuestas.value.sort(porFechaDesc)
    } catch (error) {
      errorPropuestas.value = mensajeError(error, 'No se pudieron cargar tus propuestas.')
    } finally {
      cargandoPropuestas.value = false
    }
  }

  async function cargarHistorial() {
    catalogo = null
    await Promise.all([cargarResenas(), cargarPropuestas()])
  }

  return {
    resenas,
    propuestas,
    cargandoResenas,
    cargandoPropuestas,
    errorResenas,
    errorPropuestas,
    modoResenas,
    modoPropuestas,
    cargarResenas,
    cargarPropuestas,
    cargarHistorial,
  }
})
