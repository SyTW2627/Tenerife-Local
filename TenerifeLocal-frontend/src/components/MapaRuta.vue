<!--
  Mapa de una ruta con Leaflet y mapas de calles libres (CartoDB Voyager, con OpenStreetMap
  de reserva; sin API key). Paradas numeradas en orden con el color de su tipo, recorrido
  entre ellas y selección sincronizada con la lista, la ficha y el itinerario.

  Si no hay conexión o no carga ningún mapa de calles, se muestra el mapa esquemático
  (MapaEsquematico.vue) con un aviso, un botón para reintentar y el enlace a Google Maps.
  Las coordenadas de cada parada se resuelven en utils/geoTenerife.ts.
-->
<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import type * as Leaflet from 'leaflet'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import MapaEsquematico from '@/components/MapaEsquematico.vue'
import { TIPOS_PARADA } from '@/constants/rutas'
import type { DiaRuta } from '@/stores/rutas'
import { consultaParada, enlacesMapsDia } from '@/utils/exportarRuta'
import {
  LIMITES_TENERIFE,
  resolverParada,
  separarSolapados,
  type ParadaMapa,
} from '@/utils/geoTenerife'
import {
  formatearResumenCarretera,
  obtenerRutaCarretera,
  type RutaCarretera,
} from '@/utils/rutaCarretera'

const props = defineProps<{ dias: DiaRuta[] }>()

/** Índice del día que se muestra */
const dia = defineModel<number>('dia', { default: 0 })
/** Índice de la parada seleccionada dentro del día (null si ninguna) */
const parada = defineModel<number | null>('parada', { default: null })

const emit = defineEmits<{ 'ir-a-parada': [dia: number, indice: number] }>()

// ------------------------------------------------------------------- Datos del día

const indiceDia = computed(() =>
  Math.min(Math.max(dia.value, 0), Math.max(props.dias.length - 1, 0)),
)
const diaActual = computed(() => props.dias[indiceDia.value] ?? null)

const paradas = computed<ParadaMapa[]>(() => {
  const actual = diaActual.value
  if (!actual) return []
  return actual.actividades.map((actividad, indice) => ({
    indice,
    actividad,
    ubicacion: resolverParada(actividad, actual.zona),
  }))
})

const situables = computed(() => paradas.value.filter((p) => p.ubicacion))
const sinUbicacion = computed(() => paradas.value.length - situables.value.length)
const aproximadas = computed(
  () => paradas.value.filter((p) => p.ubicacion?.precision === 'zona').length,
)

const seleccionada = computed(() =>
  parada.value === null ? null : (paradas.value[parada.value] ?? null),
)

const enlacesDia = computed(() => (diaActual.value ? enlacesMapsDia(diaActual.value) : []))

// Si el itinerario cambia (edición) y la selección ya no existe, se limpia
watch(
  () => paradas.value.length,
  (total) => {
    if (parada.value !== null && parada.value >= total) parada.value = null
  },
)

function elegirDia(indice: number) {
  dia.value = indice
  parada.value = null
}

function seleccionar(indice: number) {
  parada.value = parada.value === indice ? null : indice
}

function tipoDe(tipo: string) {
  return (
    (TIPOS_PARADA as Record<string, { etiqueta: string; icono: string }>)[tipo] ?? {
      etiqueta: tipo,
      icono: '•',
    }
  )
}

function descripcionUbicacion(p: ParadaMapa) {
  const u = p.ubicacion
  if (!u) return 'Sin ubicación en el mapa'
  if (u.precision === 'zona') return `Ubicación aproximada (${u.referencia})`
  return u.precision === 'municipio' ? `En ${u.referencia}` : u.referencia
}

function etiquetaMarcador(p: ParadaMapa) {
  const aprox = p.ubicacion?.precision === 'zona' ? ', ubicación aproximada' : ''
  return `Parada ${p.indice + 1}: ${p.actividad.titulo}, ${p.actividad.horaInicio}${aprox}`
}

function enlaceComoLlegar(p: ParadaMapa) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    consultaParada(p.actividad, diaActual.value?.zona),
  )}`
}

// ------------------------------------------------------------------------ Leaflet

/**
 * Mapas de calles libres y sin API key, por orden de preferencia. (CartoDB Voyager ya no
 * sirve sin clave: devuelve teselas con la marca de agua «API KEY REQUIRED».)
 * Política de uso de OSM: https://operations.osmfoundation.org/policies/tiles/
 */
const ATRIBUCION_OSM =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const FUENTES_TESELAS = [
  {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    opciones: { maxZoom: 19, attribution: ATRIBUCION_OSM },
  },
  {
    url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    opciones: {
      subdomains: 'abc',
      maxZoom: 19,
      attribution: `${ATRIBUCION_OSM}, estilo <a href="https://www.hotosm.org/">HOT</a> alojado por <a href="https://openstreetmap.fr/">OSM France</a>`,
    },
  },
] as const

/** Errores seguidos sin ninguna tesela cargada para pasar a la siguiente fuente */
const ERRORES_PARA_CAMBIAR = 3
/** Si en este tiempo no ha cargado ninguna tesela, se da la fuente por caída */
const TIEMPO_MAXIMO_TESELAS = 10_000

/**
 * cargando: creando el mapa o esperando las primeras teselas · listo: mapa de calles visible
 * sin-conexion: el navegador está sin red · sin-teselas: ninguna fuente responde
 * error: Leaflet no se ha podido iniciar
 */
type EstadoMapa = 'cargando' | 'listo' | 'sin-conexion' | 'sin-teselas' | 'error'
const estado = ref<EstadoMapa>(
  typeof navigator !== 'undefined' && navigator.onLine === false ? 'sin-conexion' : 'cargando',
)
const usaEsquema = computed(() => !['cargando', 'listo'].includes(estado.value))

const MENSAJES_RESPALDO: Partial<Record<EstadoMapa, string>> = {
  'sin-conexion': 'Sin conexión: mostramos un mapa esquemático de la isla.',
  'sin-teselas': 'No se ha podido cargar el mapa de calles; mostramos un mapa esquemático.',
  error: 'Tu navegador no ha podido abrir el mapa interactivo; mostramos un mapa esquemático.',
}

const contenedor = ref<HTMLElement | null>(null)

let L: typeof Leaflet | null = null
let mapa: Leaflet.Map | null = null
let capaParadas: Leaflet.LayerGroup | null = null
let capaTeselas: Leaflet.TileLayer | null = null
let marcadores = new Map<number, Leaflet.Marker>()
/** Posición real de cada parada (los marcadores pueden desplazarse para no taparse) */
let posicionesReales: { indice: number; latlng: [number, number] }[] = []
let lineaRecorrido: Leaflet.Polyline | null = null
const resumenCarretera = ref<string | null>(null)
let rutaCarreteraActiva = false
let controladorRuta: AbortController | null = null
let solicitudRuta = 0
let temporizadorTeselas: ReturnType<typeof setTimeout> | undefined
let observador: ResizeObserver | null = null
let desmontado = false
/** Cada intento de carga invalida los eventos tardíos de los anteriores */
let intento = 0

function reducirMovimiento() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function destruirMapa() {
  controladorRuta?.abort()
  controladorRuta = null
  rutaCarreteraActiva = false
  resumenCarretera.value = null
  clearTimeout(temporizadorTeselas)
  observador?.disconnect()
  observador = null
  marcadores = new Map()
  posicionesReales = []
  lineaRecorrido = null
  capaTeselas = null
  capaParadas = null
  mapa?.remove()
  mapa = null
}

async function iniciarMapa() {
  destruirMapa()
  const miIntento = ++intento
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    estado.value = 'sin-conexion'
    return
  }
  estado.value = 'cargando'

  try {
    const modulo = (await import('leaflet')) as typeof Leaflet & { default?: typeof Leaflet }
    L = modulo.default ?? modulo
  } catch {
    if (miIntento === intento) estado.value = 'error'
    return
  }

  await nextTick()
  if (desmontado || miIntento !== intento || !contenedor.value) return

  const animar = !reducirMovimiento()
  try {
    mapa = L.map(contenedor.value, {
      scrollWheelZoom: false,
      zoomAnimation: animar,
      fadeAnimation: animar,
      markerZoomAnimation: animar,
    })
  } catch {
    estado.value = 'error'
    return
  }
  mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')
  capaParadas = L.layerGroup().addTo(mapa)
  mapa.on('zoomend', separarMarcadores)

  if (typeof ResizeObserver !== 'undefined') {
    observador = new ResizeObserver(() => mapa?.invalidateSize())
    observador.observe(contenedor.value)
  }

  cargarTeselas(0, miIntento)
  pintarParadas()
}

function cargarTeselas(indiceFuente: number, miIntento: number) {
  if (!L || !mapa || miIntento !== intento) return
  clearTimeout(temporizadorTeselas)
  capaTeselas?.remove()
  capaTeselas = null

  const fuente = FUENTES_TESELAS[indiceFuente]
  if (!fuente) {
    // Ninguna fuente responde: se pasa al mapa esquemático
    destruirMapa()
    estado.value = 'sin-teselas'
    return
  }

  let cargadas = 0
  let errores = 0
  const siguiente = () => cargarTeselas(indiceFuente + 1, miIntento)
  const capa = L.tileLayer(fuente.url, { ...fuente.opciones })
  capa.on('tileload', () => {
    if (capa !== capaTeselas) return
    cargadas++
    errores = 0
    clearTimeout(temporizadorTeselas)
    estado.value = 'listo'
  })
  capa.on('tileerror', () => {
    if (capa !== capaTeselas || cargadas) return
    errores++
    if (errores >= ERRORES_PARA_CAMBIAR) siguiente()
  })
  capaTeselas = capa
  capa.addTo(mapa)
  temporizadorTeselas = setTimeout(() => {
    if (capa === capaTeselas && !cargadas) siguiente()
  }, TIEMPO_MAXIMO_TESELAS)
}

function iconoParada(p: ParadaMapa) {
  const clases = [
    'mapa-pin',
    `pin-${p.actividad.tipo}`,
    p.ubicacion?.precision === 'zona' ? 'pin-aprox' : '',
    parada.value === p.indice ? 'pin-activo' : '',
  ]
    .filter(Boolean)
    .join(' ')
  return L!.divIcon({
    className: 'mapa-pin-contenedor',
    html: `<span class="${clases}" data-marcador="${p.indice}">${p.indice + 1}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

/** El elemento del marcador es el foco de teclado (role="button"): se describe y se marca */
function describirMarcador(marcador: Leaflet.Marker, p: ParadaMapa) {
  const elemento = marcador.getElement()
  if (!elemento) return
  elemento.setAttribute('aria-label', etiquetaMarcador(p))
  elemento.setAttribute('aria-pressed', String(parada.value === p.indice))
}

async function cargarRutaCarretera(puntos: [number, number][], miSolicitud: number) {
  controladorRuta?.abort()
  controladorRuta = new AbortController()

  const resultado: RutaCarretera | null = await obtenerRutaCarretera(
    puntos.map(([lat, lng]) => ({ lat, lng })),
    controladorRuta.signal,
  )

  if (desmontado || miSolicitud !== solicitudRuta || !L || !mapa || !capaParadas || !resultado) {
    return
  }

  rutaCarreteraActiva = true
  resumenCarretera.value = formatearResumenCarretera(resultado)

  lineaRecorrido?.remove()
  lineaRecorrido = L.polyline(resultado.puntos, {
    className: 'mapa-recorrido mapa-recorrido--carretera',
    weight: 4,
    interactive: false,
  }).addTo(capaParadas)

  const animate = !reducirMovimiento()
  const limites = L.latLngBounds([...puntos, ...resultado.puntos])
  mapa.fitBounds(limites, { padding: [36, 36], maxZoom: 14, animate })
}

/** Dibuja las paradas del día y ajusta la vista al recorrido (o a la isla si no hay) */
function pintarParadas() {
  if (!L || !mapa || !capaParadas) return
  controladorRuta?.abort()
  const miSolicitud = ++solicitudRuta
  rutaCarreteraActiva = false
  resumenCarretera.value = null

  capaParadas.clearLayers()
  marcadores = new Map()
  lineaRecorrido = null
  posicionesReales = situables.value.map((p) => ({
    indice: p.indice,
    latlng: [p.ubicacion!.lat, p.ubicacion!.lng] as [number, number],
  }))

  for (const p of situables.value) {
    const marcador = L.marker([p.ubicacion!.lat, p.ubicacion!.lng], {
      icon: iconoParada(p),
      title: p.actividad.titulo,
      keyboard: true,
      riseOnHover: true,
      zIndexOffset: parada.value === p.indice ? 1000 : 0,
    })
    marcador.on('click', () => seleccionar(p.indice))
    marcador.addTo(capaParadas)
    describirMarcador(marcador, p)
    marcadores.set(p.indice, marcador)
  }

  const recorrido = posicionesReales.map((r) => r.latlng)
  if (recorrido.length > 1) {
    lineaRecorrido = L.polyline(recorrido, {
      className: 'mapa-recorrido',
      weight: 3,
      dashArray: '6 7',
      interactive: false,
    }).addTo(capaParadas)
    void cargarRutaCarretera(recorrido, miSolicitud)
  }

  const animate = !reducirMovimiento()
  if (recorrido.length > 1) {
    mapa.fitBounds(L.latLngBounds(recorrido), { padding: [40, 40], maxZoom: 14, animate })
  } else if (recorrido.length === 1) {
    mapa.setView(recorrido[0]!, 13, { animate })
  } else {
    mapa.fitBounds(L.latLngBounds(LIMITES_TENERIFE), { animate })
  }
  separarMarcadores()
}

/**
 * Paradas cercanas (p. ej. Loro Parque y el centro de la zona Norte) se tapan al ver el día
 * entero: se separan según su distancia EN PANTALLA y se recalcula con cada zoom, de modo
 * que al acercarse vuelven a su posición real. Si aún se usa la línea recta de respaldo,
 * sigue a los marcadores; si ya hay ruta por carretera, se mantiene intacta.
 */
function separarMarcadores() {
  if (!L || !mapa || !posicionesReales.length) return
  const enPantalla = posicionesReales.map((r) => {
    const punto = mapa!.latLngToLayerPoint(r.latlng)
    return { indice: r.indice, x: punto.x, y: punto.y }
  })
  const separados = separarSolapados(enPantalla, { distancia: 30, radio: 20 })
  const nuevas = separados.map((s) => mapa!.layerPointToLatLng(L!.point(s.x, s.y)))
  separados.forEach((s, i) => marcadores.get(s.indice)?.setLatLng(nuevas[i]!))
  if (!rutaCarreteraActiva) {
    lineaRecorrido?.setLatLngs(nuevas)
  }
}

/** Refleja la selección en los marcadores y la acerca si quedaba fuera de la vista */
function actualizarSeleccion(anterior: number | null, actual: number | null) {
  for (const indice of [anterior, actual]) {
    if (indice === null) continue
    const marcador = marcadores.get(indice)
    const p = paradas.value[indice]
    if (!marcador || !p) continue
    marcador.setIcon(iconoParada(p))
    marcador.setZIndexOffset(indice === actual ? 1000 : 0)
    describirMarcador(marcador, p)
  }
  const marcador = actual === null ? null : marcadores.get(actual)
  if (mapa && marcador && !mapa.getBounds().contains(marcador.getLatLng())) {
    mapa.panTo(marcador.getLatLng(), { animate: !reducirMovimiento() })
  }
}

// Cambio de día o de paradas (edición): se limpian y se vuelven a pintar las capas
watch(paradas, () => pintarParadas())
watch(parada, (actual, anterior) => actualizarSeleccion(anterior, actual))

function alRecuperarConexion() {
  if (usaEsquema.value) void iniciarMapa()
}

function alPerderConexion() {
  // Con el mapa ya cargado se mantiene (las teselas vistas siguen en caché)
  if (estado.value === 'cargando') {
    destruirMapa()
    intento++
    estado.value = 'sin-conexion'
  }
}

onMounted(() => {
  window.addEventListener('online', alRecuperarConexion)
  window.addEventListener('offline', alPerderConexion)
  void iniciarMapa()
})

onBeforeUnmount(() => {
  desmontado = true
  intento++
  window.removeEventListener('online', alRecuperarConexion)
  window.removeEventListener('offline', alPerderConexion)
  destruirMapa()
})
</script>

<template>
  <section class="mapa-ruta" aria-labelledby="mapa-ruta-titulo">
    <header class="mapa-cabecera">
      <div>
        <h2 id="mapa-ruta-titulo">Mapa del recorrido</h2>
        <p v-if="diaActual" class="mapa-subtitulo">
          Día {{ diaActual.diaNumero }}
          <template v-if="diaActual.zona"> · Zona {{ diaActual.zona }}</template>
          · {{ paradas.length }} {{ paradas.length === 1 ? 'parada' : 'paradas' }}
          <template v-if="resumenCarretera"> · {{ resumenCarretera }}</template>
        </p>
      </div>
      <div v-if="dias.length > 1" class="mapa-dias" role="group" aria-label="Día del mapa">
        <button
          v-for="(d, i) in dias"
          :key="d.diaNumero"
          type="button"
          class="mapa-dia"
          :aria-pressed="i === indiceDia"
          @click="elegirDia(i)"
        >
          Día {{ d.diaNumero }}
        </button>
      </div>
    </header>

    <div v-if="diaActual" class="mapa-cuerpo">
      <div class="mapa-lienzo-contenedor">
        <div class="mapa-lienzo" :class="{ 'mapa-lienzo--esquema': usaEsquema }">
          <MapaEsquematico
            v-if="usaEsquema"
            :paradas="paradas"
            :zona="diaActual.zona"
            :seleccionada="parada"
            :etiqueta="etiquetaMarcador"
            @seleccionar="seleccionar"
          />
          <template v-else>
            <div
              ref="contenedor"
              class="mapa-leaflet"
              role="region"
              :aria-label="`Mapa de calles del día ${diaActual.diaNumero}`"
              :aria-busy="estado === 'cargando'"
            ></div>
            <p v-if="estado === 'cargando'" class="mapa-cargando" aria-hidden="true">
              Cargando mapa…
            </p>
          </template>

          <!-- Respaldo: ninguna parada situada, o día sin paradas -->
          <div v-if="!paradas.length" class="mapa-aviso" role="note">
            <p>Día libre: no hay paradas que mostrar en el mapa.</p>
          </div>
          <div v-else-if="!situables.length" class="mapa-aviso" role="note">
            <p>No hemos podido situar las paradas de este día en el mapa.</p>
            <a
              v-for="enlace in enlacesDia"
              :key="enlace.url"
              :href="enlace.url"
              class="btn btn-primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver el día en Google Maps
              <span class="sr-only">(se abre en una pestaña nueva)</span>
            </a>
          </div>
        </div>

        <div v-if="usaEsquema" class="mapa-respaldo" role="status">
          <p>{{ MENSAJES_RESPALDO[estado] }}</p>
          <div class="mapa-respaldo-acciones">
            <button type="button" class="link-boton mapa-reintentar" @click="iniciarMapa">
              Reintentar
            </button>
            <a
              v-if="enlacesDia[0]"
              :href="enlacesDia[0].url"
              class="link-boton"
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir en Google Maps <span class="sr-only">(se abre en una pestaña nueva)</span>
            </a>
          </div>
        </div>

        <p class="mapa-nota">
          Las ubicaciones son orientativas; usa «Cómo llegar» para navegar.
          <template v-if="aproximadas">
            {{ aproximadas }}
            {{ aproximadas === 1 ? 'parada se sitúa' : 'paradas se sitúan' }} en el centro de su
            zona (borde discontinuo).
          </template>
          <template v-if="sinUbicacion && situables.length">
            {{ sinUbicacion }}
            {{ sinUbicacion === 1 ? 'parada no aparece' : 'paradas no aparecen' }} en el mapa.
          </template>
        </p>
      </div>

      <div class="mapa-lateral">
        <div v-if="seleccionada" class="mapa-ficha" aria-live="polite">
          <p class="ficha-meta">
            <span class="ficha-num" :class="`num-${seleccionada.actividad.tipo}`">
              {{ seleccionada.indice + 1 }}
            </span>
            {{ seleccionada.actividad.horaInicio }}–{{ seleccionada.actividad.horaFin }} ·
            {{ tipoDe(seleccionada.actividad.tipo).etiqueta }}
          </p>
          <h3 class="ficha-titulo">{{ seleccionada.actividad.titulo }}</h3>
          <p class="ficha-ubicacion">
            <span aria-hidden="true">📍</span>
            {{ seleccionada.actividad.ubicacion ?? descripcionUbicacion(seleccionada) }}
          </p>
          <div class="ficha-acciones">
            <button
              type="button"
              class="btn btn-soft ficha-itinerario"
              @click="emit('ir-a-parada', indiceDia, seleccionada.indice)"
            >
              Ver en el itinerario
            </button>
            <a
              :href="enlaceComoLlegar(seleccionada)"
              class="btn btn-secondary ficha-llegar"
              target="_blank"
              rel="noopener noreferrer"
            >
              Cómo llegar <span class="sr-only">(se abre en una pestaña nueva)</span>
            </a>
          </div>
        </div>

        <ol v-if="paradas.length" class="mapa-lista" aria-label="Paradas del día">
          <li v-for="p in paradas" :key="p.indice">
            <button
              type="button"
              class="mapa-lista-item"
              :class="{ activa: parada === p.indice, 'sin-ubicacion': !p.ubicacion }"
              :aria-pressed="parada === p.indice"
              @click="seleccionar(p.indice)"
            >
              <span class="lista-num" :class="`num-${p.actividad.tipo}`">{{ p.indice + 1 }}</span>
              <span class="lista-texto">
                <span class="lista-titulo">{{ p.actividad.titulo }}</span>
                <span class="lista-ubicacion">
                  {{ p.actividad.horaInicio }} · {{ descripcionUbicacion(p) }}
                </span>
              </span>
            </button>
          </li>
        </ol>
      </div>
    </div>

    <p v-else class="mapa-aviso mapa-aviso--bloque" role="note">
      Esta ruta todavía no tiene días que mostrar en el mapa.
    </p>
  </section>
</template>

<style scoped>
.mapa-ruta {
  margin-bottom: 1.5rem;
  padding: clamp(1.1rem, 3vw, 1.5rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  isolation: isolate;
}

.mapa-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-bottom: 1rem;
}

.mapa-cabecera h2 {
  margin: 0;
  font-size: 1.5rem;
}

.mapa-subtitulo {
  margin: 0.2rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.mapa-dias {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.mapa-dia {
  min-height: 36px;
  padding: 0 0.85rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
}

.mapa-dia:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.mapa-dia[aria-pressed='true'] {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.mapa-cuerpo {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 1.25rem;
  align-items: start;
}

/* ---------- Lienzo ---------- */
.mapa-lienzo {
  position: relative;
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-primary-soft);
}

.mapa-leaflet {
  width: 100%;
  height: clamp(300px, 48vh, 440px);
  background: var(--color-primary-soft);
  font-family: var(--font-sans);
}

.mapa-cargando {
  position: absolute;
  top: 0.75rem;
  left: 50%;
  z-index: 500;
  margin: 0;
  padding: 0.35rem 0.85rem;
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 700;
  transform: translateX(-50%);
}

/* Marcadores de Leaflet: los crea Leaflet fuera de la plantilla, de ahí :deep */
.mapa-leaflet :deep(.mapa-pin-contenedor) {
  border-radius: 50%;
}

.mapa-leaflet :deep(.mapa-pin-contenedor:focus-visible) {
  outline: none;
  box-shadow: var(--focus-ring);
}

.mapa-leaflet :deep(.mapa-pin) {
  --pin: var(--color-stop-lugar);
  display: grid;
  width: 30px;
  height: 30px;
  box-sizing: border-box;
  place-items: center;
  border: 2px solid var(--color-surface);
  border-radius: 50%;
  background: var(--pin);
  box-shadow: var(--shadow-sm);
  color: var(--color-on-primary);
  font-size: 0.8rem;
  font-weight: 800;
  line-height: 1;
  transition: transform var(--transition-fast);
}

.mapa-leaflet :deep(.pin-comida) {
  --pin: var(--color-stop-comida);
}

.mapa-leaflet :deep(.pin-evento) {
  --pin: var(--color-stop-evento);
}

/* Ubicación aproximada: contorno discontinuo */
.mapa-leaflet :deep(.pin-aprox) {
  border: 2px dashed var(--pin);
  background: var(--color-surface);
  color: var(--pin);
}

.mapa-leaflet :deep(.mapa-pin-contenedor:hover .mapa-pin),
.mapa-leaflet :deep(.pin-activo) {
  transform: scale(1.2);
}

.mapa-leaflet :deep(.pin-activo) {
  box-shadow:
    0 0 0 3px var(--color-surface),
    0 0 0 6px var(--color-ink);
}

.mapa-leaflet :deep(.mapa-recorrido) {
  stroke: var(--color-primary);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-opacity: 0.9;
}

.mapa-leaflet :deep(.mapa-recorrido--carretera) {
  stroke: var(--color-primary);
  stroke-opacity: 0.92;
  filter: drop-shadow(0 1px 2px rgb(15 30 38 / 28%));
}

/* Teselas algo desaturadas para que destaquen las paradas y encajen con la paleta */
.mapa-leaflet :deep(.leaflet-tile-pane) {
  filter: saturate(0.7) contrast(0.95);
}

.mapa-leaflet :deep(.leaflet-control-attribution) {
  font-size: 0.68rem;
}

.mapa-leaflet :deep(.leaflet-control-zoom a) {
  color: var(--color-ink);
}

.mapa-respaldo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 1rem;
  margin-top: 0.6rem;
  padding: 0.6rem 0.9rem;
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-md);
  background: var(--color-warning-bg);
  color: var(--color-warning);
  font-size: var(--text-sm);
  font-weight: 600;
}

.mapa-respaldo p {
  margin: 0;
}

.mapa-respaldo-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1rem;
}

.link-boton {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-warning);
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.mapa-aviso {
  position: absolute;
  inset: auto 0.75rem 0.75rem;
  z-index: 3;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1rem;
  padding: 0.8rem 1rem;
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-md);
  background: var(--color-warning-bg);
  color: var(--color-warning);
  font-size: var(--text-sm);
  font-weight: 600;
}

.mapa-aviso p {
  margin: 0;
}

.mapa-aviso--bloque {
  position: static;
}

.mapa-nota {
  margin: 0.5rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-xs);
}

/* ---------- Ficha y lista ---------- */
.mapa-lateral {
  display: grid;
  gap: 1rem;
  min-width: 0;
}

.mapa-ficha {
  padding: 1rem 1.1rem;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-primary);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  animation: fade-up 220ms var(--ease-out) both;
}

.ficha-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.ficha-titulo {
  margin: 0.4rem 0 0.2rem;
  font-family: var(--font-display);
  font-size: 1.3rem;
  font-weight: 600;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.ficha-ubicacion {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.ficha-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.85rem;
}

.mapa-lista {
  display: grid;
  gap: 0.3rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.mapa-lista-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.65rem;
  padding: 0.5rem 0.6rem;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: none;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.mapa-lista-item:hover {
  background: var(--color-surface-muted);
}

.mapa-lista-item.activa {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
}

.lista-num,
.ficha-num {
  display: grid;
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  place-items: center;
  border-radius: 50%;
  background: var(--color-stop-lugar);
  color: var(--color-on-primary);
  font-size: 0.75rem;
  font-weight: 800;
}

.num-comida {
  background: var(--color-stop-comida);
}

.num-evento {
  background: var(--color-stop-evento);
}

.sin-ubicacion .lista-num {
  border: 2px dashed var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-muted);
}

.lista-texto {
  display: grid;
  min-width: 0;
}

.lista-titulo {
  overflow: hidden;
  color: var(--color-ink);
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lista-ubicacion {
  color: var(--color-muted);
  font-size: var(--text-xs);
}

@media (max-width: 760px) {
  .mapa-cuerpo {
    grid-template-columns: minmax(0, 1fr);
  }

  .mapa-dias {
    width: 100%;
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .mapa-dia {
    flex: 0 0 auto;
  }

  .mapa-leaflet {
    height: 300px;
  }

  .ficha-acciones .btn {
    flex: 1 1 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mapa-leaflet :deep(.mapa-pin),
  .mapa-ficha {
    animation: none;
    transition: none;
  }
}
</style>
