/**
 * Cálculo de recorridos reales por carretera mediante OSRM público (OpenStreetMap, sin API key).
 * Incluye caché en memoria y timeout corto para no bloquear nunca el mapa si falla la red.
 */
import type { Coordenadas } from '@/utils/geoTenerife'

export interface RutaCarretera {
  /** Puntos [lat, lng] siguiendo la carretera real */
  puntos: [number, number][]
  /** Distancia total en metros */
  distanciaMetros: number
  /** Duración estimada en coche (segundos) */
  duracionSegundos: number
}

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving'
const TIMEOUT_MS = 6000
const cache = new Map<string, RutaCarretera | null>()

function claveCache(paradas: Coordenadas[]): string {
  return paradas.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join(';')
}

/** Formatea distancia y tiempo en coche para la cabecera del mapa (p. ej. "54 km · 1 h 10 min en coche") */
export function formatearResumenCarretera(ruta: RutaCarretera): string {
  const km = ruta.distanciaMetros / 1000
  const distTexto = km < 1 ? `${Math.round(ruta.distanciaMetros)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`

  const minTotales = Math.max(1, Math.round(ruta.duracionSegundos / 60))
  const horas = Math.floor(minTotales / 60)
  const mins = minTotales % 60
  const tiempoTexto =
    horas === 0 ? `${mins} min` : mins === 0 ? `${horas} h` : `${horas} h ${mins} min`

  return `${distTexto} · ${tiempoTexto} en coche`
}

/**
 * Obtiene la geometría de carretera entre una secuencia de paradas.
 * Devuelve `null` si hay menos de 2 puntos distintos, si no hay conexión o si el servicio falla.
 */
export async function obtenerRutaCarretera(
  paradas: Coordenadas[],
  signal?: AbortSignal,
): Promise<RutaCarretera | null> {
  if (paradas.length < 2) return null
  if (typeof fetch !== 'function') return null
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null

  const clave = claveCache(paradas)
  if (cache.has(clave)) return cache.get(clave) ?? null

  // Evitar pedir ruta si todas las paradas coinciden en las mismas coordenadas
  const primera = paradas[0]!
  const todasIguales = paradas.every(
    (p) => Math.abs(p.lat - primera.lat) < 0.0002 && Math.abs(p.lng - primera.lng) < 0.0002,
  )
  if (todasIguales) return null

  const coordenadas = paradas.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(';')
  const url = `${OSRM_BASE}/${coordenadas}?overview=full&geometries=geojson`

  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS)
  const alAbortarExterno = () => controlador.abort()
  signal?.addEventListener('abort', alAbortarExterno, { once: true })

  try {
    const res = await fetch(url, { signal: controlador.signal })
    if (!res.ok) return null

    const datos = (await res.json()) as {
      code?: string
      routes?: {
        distance?: number
        duration?: number
        geometry?: { coordinates?: [number, number][] }
      }[]
    }

    const ruta = datos.routes?.[0]
    const coordsGeo = ruta?.geometry?.coordinates
    if (datos.code !== 'Ok' || !Array.isArray(coordsGeo) || coordsGeo.length < 2) {
      return null
    }

    const resultado: RutaCarretera = {
      // GeoJSON viene como [lng, lat]; Leaflet espera [lat, lng]
      puntos: coordsGeo.map(([lng, lat]) => [lat, lng]),
      distanciaMetros: ruta?.distance ?? 0,
      duracionSegundos: ruta?.duration ?? 0,
    }
    cache.set(clave, resultado)
    return resultado
  } catch {
    return null
  } finally {
    clearTimeout(temporizador)
    signal?.removeEventListener('abort', alAbortarExterno)
  }
}