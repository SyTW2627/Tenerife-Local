/**
 * Doble de Leaflet para Vitest (jsdom no carga imágenes ni tiene diseño, así que el Leaflet
 * real nunca recibiría teselas). Reproduce la parte de la API que usa MapaRuta y registra
 * lo que ocurre para poder comprobarlo y simular eventos (teselas que cargan o fallan).
 *
 * Se activa para todos los tests en src/__tests__/setup.ts.
 */
import { vi } from 'vitest'

type Manejador = (...args: unknown[]) => void
type LatLng = [number, number]

class Emisor {
  private manejadores = new Map<string, Manejador[]>()
  on(evento: string, fn: Manejador) {
    this.manejadores.set(evento, [...(this.manejadores.get(evento) ?? []), fn])
    return this
  }
  fire(evento: string, datos?: unknown) {
    for (const fn of this.manejadores.get(evento) ?? []) fn(datos)
    return this
  }
}

export class MapaFalso extends Emisor {
  eliminado = false
  attributionControl = {
    prefijo: '',
    setPrefix(prefijo: string) {
      this.prefijo = prefijo
      return this
    },
  }
  fitBounds = vi.fn(() => this)
  setView = vi.fn(() => this)
  panTo = vi.fn(() => this)
  invalidateSize = vi.fn(() => this)
  remove = vi.fn(() => {
    this.eliminado = true
    this.contenedor.querySelectorAll('.leaflet-marker-icon').forEach((e) => e.remove())
    return this
  })

  constructor(
    public contenedor: HTMLElement,
    public opciones: Record<string, unknown> = {},
  ) {
    super()
    contenedor.classList.add('leaflet-container')
    registro.mapas.push(this)
  }

  getBounds() {
    return { contains: () => registro.marcadoresVisibles }
  }

  /** Proyección simple: 10 000 px por grado (a la escala del zoom 14 aprox.) */
  latLngToLayerPoint([lat, lng]: LatLng) {
    return { x: lng * 10_000, y: -lat * 10_000 }
  }

  layerPointToLatLng({ x, y }: { x: number; y: number }) {
    return { lat: -y / 10_000, lng: x / 10_000 }
  }
}

export class CapaTeselasFalsa extends Emisor {
  mapa: MapaFalso | null = null
  eliminada = false
  constructor(
    public url: string,
    public opciones: Record<string, unknown> = {},
  ) {
    super()
    registro.teselas.push(this)
  }
  addTo(mapa: MapaFalso) {
    this.mapa = mapa
    return this
  }
  remove() {
    this.eliminada = true
    return this
  }
}

interface Capa {
  quitar(): void
}

export class GrupoFalso {
  mapa: MapaFalso | null = null
  capas: Capa[] = []
  addTo(mapa: MapaFalso) {
    this.mapa = mapa
    return this
  }
  clearLayers = vi.fn(() => {
    this.capas.forEach((c) => c.quitar())
    this.capas = []
    return this
  })
}

interface IconoFalso {
  className?: string
  html?: string
}

export class MarcadorFalso extends Emisor implements Capa {
  elemento: HTMLElement | null = null
  setZIndexOffset = vi.fn(() => this)

  constructor(
    public latlng: LatLng,
    public opciones: { icon: IconoFalso; title?: string; zIndexOffset?: number },
  ) {
    super()
  }

  addTo(grupo: GrupoFalso) {
    grupo.capas.push(this)
    const el = document.createElement('div')
    el.className = `leaflet-marker-icon ${this.opciones.icon.className ?? ''}`
    el.setAttribute('tabindex', '0')
    el.setAttribute('role', 'button')
    if (this.opciones.title) el.setAttribute('title', this.opciones.title)
    el.innerHTML = this.opciones.icon.html ?? ''
    el.addEventListener('click', () => this.fire('click'))
    grupo.mapa?.contenedor.appendChild(el)
    this.elemento = el
    return this
  }
  quitar() {
    this.elemento?.remove()
    this.elemento = null
  }
  getElement() {
    return this.elemento ?? undefined
  }
  getLatLng() {
    return { lat: this.latlng[0], lng: this.latlng[1] }
  }
  setLatLng({ lat, lng }: { lat: number; lng: number }) {
    this.latlng = [lat, lng]
    return this
  }
  setIcon(icono: IconoFalso) {
    this.opciones.icon = icono
    if (this.elemento) this.elemento.innerHTML = icono.html ?? ''
    return this
  }
}

export class PolilineaFalsa implements Capa {
  eliminada = false
  constructor(
    public puntos: LatLng[],
    public opciones: Record<string, unknown> = {},
  ) {
    registro.polilineas.push(this)
  }
  addTo(grupo: GrupoFalso) {
    grupo.capas.push(this)
    return this
  }
  quitar() {
    this.eliminada = true
  }
  remove = vi.fn(() => {
    this.quitar()
    return this
  })
  setLatLngs(puntos: { lat: number; lng: number }[]) {
    this.puntos = puntos.map(({ lat, lng }) => [lat, lng])
    return this
  }
}

export const registro = {
  mapas: [] as MapaFalso[],
  teselas: [] as CapaTeselasFalsa[],
  polilineas: [] as PolilineaFalsa[],
  /** Lo que responde getBounds().contains(): si es false, la selección hace panTo */
  marcadoresVisibles: true,
  reiniciar() {
    this.mapas = []
    this.teselas = []
    this.polilineas = []
    this.marcadoresVisibles = true
  },
  /** Último mapa creado */
  get mapa() {
    return this.mapas[this.mapas.length - 1]
  },
  /** Capa de teselas activa (la última que no se ha quitado) */
  get teselasActivas() {
    return [...this.teselas].reverse().find((t) => !t.eliminada)
  },
  /** Línea del recorrido visible */
  get recorrido() {
    return this.polilineas.find((p) => !p.eliminada)
  },
}

export const map = (el: HTMLElement, opciones?: Record<string, unknown>) =>
  new MapaFalso(el, opciones)
export const tileLayer = (url: string, opciones?: Record<string, unknown>) =>
  new CapaTeselasFalsa(url, opciones)
export const layerGroup = () => new GrupoFalso()
export const marker = (latlng: LatLng, opciones: MarcadorFalso['opciones']) =>
  new MarcadorFalso(latlng, opciones)
export const divIcon = (opciones: IconoFalso) => ({ ...opciones })
export const polyline = (puntos: LatLng[], opciones?: Record<string, unknown>) =>
  new PolilineaFalsa(puntos, opciones)
export const latLngBounds = (puntos: unknown) => ({ puntos })
export const point = (x: number, y: number) => ({ x, y })

export default { map, tileLayer, layerGroup, marker, divIcon, polyline, latLngBounds, point }
