/**
 * Favoritos ("Guardar para después") de lugares y eventos.
 *
 * El backend aún no tiene endpoints de favoritos (contrato previsto en
 * TenerifeLocal-frontend/docs/contrato-favoritos.md), así que se persisten en
 * localStorage, separados por usuario:
 *   - con sesión: clave `tenerifelocal:favoritos:v1:<idUsuario>`
 *   - sin sesión: clave `tenerifelocal:favoritos:v1:invitado`
 * Al iniciar sesión, lo guardado como invitado se fusiona con la cuenta.
 *
 * Cada favorito guarda una "foto" mínima del elemento (título, fechas, imagen…)
 * para pintar la lista al instante; `sincronizar()` la refresca con la API.
 */
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import api from '@/api'
import type { Evento } from '@/stores/eventos'
import type { Lugar } from '@/stores/lugares'
import { useUsuarioStore } from '@/stores/usuario'

export type TipoFavorito = 'lugar' | 'evento'

export interface Favorito {
  tipo: TipoFavorito
  id: string
  titulo: string
  /** Fecha ISO en que se guardó */
  guardadoEn: string
  imagen?: string
  etiquetaVisual?: 'rojo' | 'turquesa'
  categorias?: string[]
  zona?: string
  tipoEvento?: string
  fechaInicio?: string
  fechaFin?: string
  lugarNombre?: string
  /** El elemento ya no aparece en el catálogo público (retirado o rechazado) */
  noDisponible?: boolean
}

export type NuevoFavorito = Omit<Favorito, 'guardadoEn' | 'noDisponible'>

export const PREFIJO_CLAVE = 'tenerifelocal:favoritos:v1:'
export const CLAVE_INVITADO = `${PREFIJO_CLAVE}invitado`

type Registro = Record<string, unknown>

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function texto(valor: unknown) {
  return typeof valor === 'string' && valor.trim() ? valor : undefined
}

function claveDe(tipo: TipoFavorito, id: string) {
  return `${tipo}:${id}`
}

/** Descarta entradas corruptas o de versiones antiguas al leer de disco */
function normalizar(valor: unknown): Favorito | null {
  if (!esRegistro(valor)) return null
  const tipo = valor.tipo
  const id = texto(valor.id)
  const titulo = texto(valor.titulo)
  if ((tipo !== 'lugar' && tipo !== 'evento') || !id || !titulo) return null
  return {
    tipo,
    id,
    titulo,
    guardadoEn: texto(valor.guardadoEn) ?? new Date(0).toISOString(),
    imagen: texto(valor.imagen),
    etiquetaVisual:
      valor.etiquetaVisual === 'rojo' || valor.etiquetaVisual === 'turquesa'
        ? valor.etiquetaVisual
        : undefined,
    categorias: Array.isArray(valor.categorias)
      ? valor.categorias.filter((c): c is string => typeof c === 'string')
      : undefined,
    zona: texto(valor.zona),
    tipoEvento: texto(valor.tipoEvento),
    fechaInicio: texto(valor.fechaInicio),
    fechaFin: texto(valor.fechaFin),
    lugarNombre: texto(valor.lugarNombre),
    noDisponible: valor.noDisponible === true ? true : undefined,
  }
}

function leer(clave: string): Favorito[] {
  const crudo = localStorage.getItem(clave)
  if (!crudo) return []
  try {
    const datos: unknown = JSON.parse(crudo)
    return Array.isArray(datos)
      ? datos.map(normalizar).filter((f): f is Favorito => f !== null)
      : []
  } catch {
    return []
  }
}

/**
 * Primera URL de imagen utilizable de una lista que puede venir del backend con
 * huecos, valores no textuales o espacios alrededor.
 */
export function primeraImagen(imagenes: unknown): string | undefined {
  if (!Array.isArray(imagenes)) return undefined
  for (const url of imagenes) {
    const limpia = typeof url === 'string' ? url.trim() : ''
    if (limpia) return limpia
  }
  return undefined
}

/** Foto mínima de un lugar para guardarlo */
export function favoritoDeLugar(lugar: Lugar): NuevoFavorito {
  return {
    tipo: 'lugar',
    id: lugar._id,
    titulo: lugar.nombre,
    imagen: primeraImagen(lugar.imagenes),
    etiquetaVisual: lugar.etiquetaVisual,
    categorias: lugar.categorias?.slice(0, 3),
    zona: lugar.zona,
  }
}

/** Foto mínima de un evento para guardarlo */
export function favoritoDeEvento(
  evento: Pick<Evento, '_id' | 'titulo' | 'tipo' | 'fechaInicio' | 'fechaFin'> & {
    lugarReferencia?: unknown
    imagenes?: unknown
  },
): NuevoFavorito {
  const lugar = esRegistro(evento.lugarReferencia)
    ? texto(evento.lugarReferencia.nombre)
    : undefined
  return {
    tipo: 'evento',
    id: evento._id,
    titulo: evento.titulo,
    // Antes no se copiaba: los eventos guardados se pintaban siempre sin portada
    imagen: primeraImagen(evento.imagenes),
    tipoEvento: evento.tipo,
    fechaInicio: evento.fechaInicio,
    fechaFin: evento.fechaFin,
    lugarNombre: lugar,
  }
}

export const useFavoritosStore = defineStore('favoritos', () => {
  const usuarioStore = useUsuarioStore()
  const favoritos = ref<Favorito[]>([])
  const errorPersistencia = ref<string | null>(null)
  const sincronizando = ref(false)
  const errorSincronizacion = ref<string | null>(null)

  const clave = computed(() =>
    usuarioStore.usuario ? `${PREFIJO_CLAVE}${usuarioStore.usuario.id}` : CLAVE_INVITADO,
  )

  const indice = computed(() => new Set(favoritos.value.map((f) => claveDe(f.tipo, f.id))))
  const total = computed(() => favoritos.value.length)

  function persistir() {
    try {
      localStorage.setItem(clave.value, JSON.stringify(favoritos.value))
      errorPersistencia.value = null
    } catch {
      // Modo privado o cuota llena: se mantiene en memoria durante la sesión
      errorPersistencia.value =
        'No hemos podido guardar en este dispositivo. Tus guardados se perderán al cerrar la pestaña.'
    }
  }

  function cargar() {
    try {
      let lista = leer(clave.value)
      // Al iniciar sesión se incorporan los guardados que se hicieron como invitado
      if (clave.value !== CLAVE_INVITADO) {
        const invitado = leer(CLAVE_INVITADO)
        if (invitado.length) {
          const existentes = new Set(lista.map((f) => claveDe(f.tipo, f.id)))
          lista = [...lista, ...invitado.filter((f) => !existentes.has(claveDe(f.tipo, f.id)))]
          favoritos.value = lista
          persistir()
          localStorage.removeItem(CLAVE_INVITADO)
          return
        }
      }
      favoritos.value = lista
      errorPersistencia.value = null
    } catch {
      favoritos.value = []
      errorPersistencia.value =
        'No hemos podido leer tus guardados en este dispositivo. Los nuevos se mantendrán solo durante esta sesión.'
    }
  }

  function esFavorito(tipo: TipoFavorito, id: string) {
    return indice.value.has(claveDe(tipo, id))
  }

  function guardar(item: NuevoFavorito) {
    if (esFavorito(item.tipo, item.id)) return
    favoritos.value = [{ ...item, guardadoEn: new Date().toISOString() }, ...favoritos.value]
    persistir()
  }

  function quitar(tipo: TipoFavorito, id: string): Favorito | null {
    const quitado = favoritos.value.find((f) => f.tipo === tipo && f.id === id) ?? null
    if (!quitado) return null
    favoritos.value = favoritos.value.filter((f) => f !== quitado)
    persistir()
    return quitado
  }

  /** Vuelve a añadir un favorito quitado (deshacer), conservando su fecha original */
  function restaurar(favorito: Favorito) {
    if (esFavorito(favorito.tipo, favorito.id)) return
    favoritos.value = [...favoritos.value, favorito]
    persistir()
  }

  /** Guarda o quita; devuelve el nuevo estado */
  function alternar(item: NuevoFavorito) {
    if (esFavorito(item.tipo, item.id)) {
      quitar(item.tipo, item.id)
      return false
    }
    guardar(item)
    return true
  }

  /** Refresca la foto de cada favorito con el catálogo público y marca los retirados */
  async function sincronizar() {
    const tipos = new Set(favoritos.value.map((f) => f.tipo))
    if (tipos.size === 0) return
    sincronizando.value = true
    errorSincronizacion.value = null
    try {
      const [lugares, eventos] = await Promise.all([
        tipos.has('lugar') ? api.get<unknown>('/lugares') : Promise.resolve({ data: [] }),
        tipos.has('evento') ? api.get<unknown>('/eventos') : Promise.resolve({ data: [] }),
      ])
      const catalogo = new Map<string, NuevoFavorito>()
      for (const lugar of Array.isArray(lugares.data) ? lugares.data : []) {
        if (esRegistro(lugar) && texto(lugar._id) && texto(lugar.nombre)) {
          catalogo.set(
            claveDe('lugar', lugar._id as string),
            favoritoDeLugar(lugar as unknown as Lugar),
          )
        }
      }
      for (const evento of Array.isArray(eventos.data) ? eventos.data : []) {
        if (esRegistro(evento) && texto(evento._id) && texto(evento.titulo)) {
          catalogo.set(
            claveDe('evento', evento._id as string),
            favoritoDeEvento(evento as unknown as Evento),
          )
        }
      }

      favoritos.value = favoritos.value.map((favorito) => {
        if (!tipos.has(favorito.tipo)) return favorito
        const actual = catalogo.get(claveDe(favorito.tipo, favorito.id))
        if (!actual) return { ...favorito, noDisponible: true }
        // El catálogo manda (también para la imagen); solo el nombre del lugar se
        // conserva si la API no lo trae poblado, porque no hay otra fuente
        return {
          ...favorito,
          ...actual,
          lugarNombre: actual.lugarNombre ?? favorito.lugarNombre,
          guardadoEn: favorito.guardadoEn,
          noDisponible: undefined,
        }
      })
      persistir()
    } catch (error) {
      errorSincronizacion.value =
        error instanceof Error && error.message
          ? `No se pudo actualizar la información: ${error.message}`
          : 'No se pudo actualizar la información.'
    } finally {
      sincronizando.value = false
    }
  }

  // Cambiar de usuario (o cerrar sesión) carga la lista que le corresponde
  watch(clave, cargar)

  // Mantiene varias pestañas abiertas en sintonía
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (evento) => {
      if (evento.key === clave.value) cargar()
    })
  }

  cargar()

  return {
    favoritos,
    total,
    errorPersistencia,
    sincronizando,
    errorSincronizacion,
    esFavorito,
    guardar,
    quitar,
    restaurar,
    alternar,
    sincronizar,
    cargar,
  }
})
