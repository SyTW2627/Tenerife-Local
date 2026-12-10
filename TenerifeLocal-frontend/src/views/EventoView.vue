<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import Resenas from '@/components/Resenas.vue'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import BotonFavorito from '@/components/BotonFavorito.vue'
import { favoritoDeEvento } from '@/stores/favoritos'
import { useResenasStore } from '@/stores/resenas'
import api from '@/api'

interface LugarAsociado {
  _id: string
  nombre: string
  direccion?: string
  categorias?: string[]
  etiquetaVisual?: 'rojo' | 'turquesa'
}

interface EventoDetalle {
  _id: string
  titulo: string
  descripcion?: string
  tipo?: 'festividad' | 'actividad cultural' | 'evento local' | 'evento deportivo' | 'gastronomía'
  fechaInicio: string
  fechaFin: string
  imagenes?: string[]
  lugarReferencia?: LugarAsociado | string | null
}

interface EventoSimilar {
  _id: string
  titulo: string
  tipo?: string
  fechaInicio: string
  fechaFin: string
  imagenes?: string[]
  lugarReferencia?: { _id: string; nombre: string } | null
  promedioValoracion?: number
}

const imagenesFallidas = ref<Record<string, boolean>>({})
const indiceImagenActiva = ref(0)

function imagenPrincipal(imagenes?: string[]) {
  if (!imagenes?.length) return null
  return imagenes.find((url) => url.trim() && !imagenesFallidas.value[url]) ?? null
}

const imagenesEvento = computed(() => {
  const lista = evento.value?.imagenes
  if (!Array.isArray(lista)) return []
  return lista.filter((url) => typeof url === 'string' && url.trim() !== '' && !imagenesFallidas.value[url])
})

const imagenActiva = computed(
  () => imagenesEvento.value[indiceImagenActiva.value] ?? imagenesEvento.value[0] ?? null,
)

function marcarImagenFallida(url: string) {
  imagenesFallidas.value = { ...imagenesFallidas.value, [url]: true }
  if (indiceImagenActiva.value >= imagenesEvento.value.length) {
    indiceImagenActiva.value = 0
  }
}

function seleccionarImagen(indice: number) {
  indiceImagenActiva.value = indice
}

function anteriorImagen() {
  const total = imagenesEvento.value.length
  if (total <= 1) return
  indiceImagenActiva.value = (indiceImagenActiva.value - 1 + total) % total
}

function siguienteImagen() {
  const total = imagenesEvento.value.length
  if (total <= 1) return
  indiceImagenActiva.value = (indiceImagenActiva.value + 1) % total
}

const route = useRoute()
const resenasStore = useResenasStore()

const eventoId = computed(() => String(route.params.id ?? ''))
const evento = ref<EventoDetalle | null>(null)
const similares = ref<EventoSimilar[]>([])
const cargando = ref(false)
const error = ref<string | null>(null)
const reintentos = ref(0)

function formatearFecha(fecha: string) {
  const f = new Date(fecha)
  if (Number.isNaN(f.getTime())) return 'Fecha por confirmar'
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' }).format(f)
}

function formatearFechaCorta(fecha: string) {
  const f = new Date(fecha)
  if (Number.isNaN(f.getTime())) return 'Fecha por confirmar'
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' }).format(f)
}

watch(
  [eventoId, reintentos],
  async ([id], _anterior, onCleanup) => {
    let solicitudActiva = true
    onCleanup(() => {
      solicitudActiva = false
    })

    evento.value = null
    similares.value = []
    error.value = null

    if (!id) {
      error.value = 'No se indicó qué evento quieres consultar.'
      return
    }

    cargando.value = true
    try {
      const res = await api.get<EventoDetalle>(`/eventos/${id}`)
      if (!solicitudActiva) return
      evento.value = res.data

      api
        .get<EventoSimilar[]>(`/eventos/${id}/similares`)
        .then((resSim) => {
          if (!solicitudActiva) return
          similares.value = Array.isArray(resSim.data) ? resSim.data : []
        })
        .catch(() => {})
    } catch (e) {
      if (solicitudActiva) {
        error.value = e instanceof Error ? e.message : 'No se pudo cargar el evento.'
      }
    } finally {
      if (solicitudActiva) cargando.value = false
    }
  },
  { immediate: true },
)

const lugarAsociado = computed<LugarAsociado | null>(() => {
  const refLugar = evento.value?.lugarReferencia
  return typeof refLugar === 'object' && refLugar !== null ? refLugar : null
})

const estadoTemporal = computed(() => {
  if (!evento.value) return null
  const ahora = new Date()
  const inicio = new Date(evento.value.fechaInicio)
  const fin = new Date(evento.value.fechaFin)
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) return null

  if (fin < ahora) return { texto: 'Finalizado', clase: 'estado-pasado' }
  if (inicio <= ahora && fin >= ahora) return { texto: 'En curso', clase: 'estado-activo' }
  return { texto: 'Próximamente', clase: 'estado-proximo' }
})

const duracionDias = computed(() => {
  if (!evento.value) return null
  const inicio = new Date(evento.value.fechaInicio)
  const fin = new Date(evento.value.fechaFin)
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) return null
  const diff = Math.round((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1
  return diff > 0 ? diff : 1
})

const urlMapa = computed(() =>
  lugarAsociado.value?.direccion
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugarAsociado.value.direccion)}`
    : null,
)

const claveResenas = computed(() => `Evento:${eventoId.value}`)
const resenas = computed(() => resenasStore.porReferencia[claveResenas.value] ?? [])
const promedio = computed(() => {
  if (resenas.value.length === 0) return null
  const total = resenas.value.reduce((suma, r) => suma + r.puntuacion, 0)
  return (total / resenas.value.length).toFixed(1)
})
</script>

<template>
  <section class="detail-page">
    <nav class="breadcrumbs" aria-label="Ruta de navegación">
      <RouterLink to="/eventos">Eventos</RouterLink>
      <span aria-hidden="true">/</span>
      <span>{{ evento?.titulo || 'Detalle' }}</span>
    </nav>

    <SkeletonLoader v-if="cargando" variant="detail" label="Cargando información del evento..." />

    <div v-else-if="error" class="status-card error-card" role="alert">
      <p>{{ error }}</p>
      <button type="button" @click="reintentos++">Intentar de nuevo</button>
      <RouterLink to="/eventos">Volver a eventos</RouterLink>
    </div>

    <template v-else-if="evento">
      <header class="event-heading">
        <div>
          <p class="eyebrow">Agenda Tenerife</p>
          <h1>{{ evento.titulo }}</h1>
          <p v-if="evento.descripcion" class="event-description">{{ evento.descripcion }}</p>
          <p v-else class="event-description">
            Descubre los detalles, fechas y opiniones de la comunidad sobre este evento local en
            Tenerife.
          </p>
        </div>

        <div class="heading-badges">
          <span v-if="evento.tipo" class="event-tag">{{ evento.tipo }}</span>
          <span v-if="estadoTemporal" class="estado-badge" :class="estadoTemporal.clase">
            {{ estadoTemporal.texto }}
          </span>
          <BotonFavorito class="detalle-fav" variante="completo" :item="favoritoDeEvento(evento)" />
        </div>
      </header>

      <div class="detail-layout">
        <div class="main-column">
          <div v-if="imagenActiva" class="event-gallery">
            <figure class="event-hero-media">
              <img
                :src="imagenActiva"
                :alt="`${evento.titulo} (${indiceImagenActiva + 1} de ${imagenesEvento.length})`"
                @error="marcarImagenFallida(imagenActiva)"
              />

              <template v-if="imagenesEvento.length > 1">
                <button
                  type="button"
                  class="gallery-nav gallery-prev"
                  aria-label="Imagen anterior"
                  @click="anteriorImagen"
                >
                  ‹
                </button>
                <button
                  type="button"
                  class="gallery-nav gallery-next"
                  aria-label="Imagen siguiente"
                  @click="siguienteImagen"
                >
                  ›
                </button>
                <span class="gallery-counter" aria-live="polite">
                  {{ indiceImagenActiva + 1 }} / {{ imagenesEvento.length }}
                </span>
              </template>
            </figure>

            <div
              v-if="imagenesEvento.length > 1"
              class="gallery-thumbs"
              role="group"
              aria-label="Galería de imágenes del evento"
            >
              <button
                v-for="(url, idx) in imagenesEvento"
                :key="`${evento._id}-thumb-${idx}`"
                type="button"
                class="gallery-thumb"
                :class="{ activa: idx === indiceImagenActiva }"
                :aria-label="`Ver imagen ${idx + 1} de ${imagenesEvento.length}`"
                :aria-pressed="idx === indiceImagenActiva"
                @click="seleccionarImagen(idx)"
              >
                <img :src="url" alt="" loading="lazy" @error="marcarImagenFallida(url)" />
              </button>
            </div>
          </div>
          <section v-if="lugarAsociado?.categorias?.length" class="detail-section">
            <h2>Temática relacionada</h2>
            <div class="categories">
              <span v-for="categoria in lugarAsociado.categorias" :key="categoria">
                {{ categoria }}
              </span>
            </div>
          </section>

          <section class="detail-section reviews-section">
            <div class="reviews-heading">
              <div>
                <h2>Opiniones de la comunidad</h2>
                <p v-if="promedio" class="rating-summary">
                  <span aria-label="Valoración media">★ {{ promedio }}</span>
                  · {{ resenas.length }} {{ resenas.length === 1 ? 'reseña' : 'reseñas' }}
                </p>
                <p v-else class="rating-summary">Todavía no hay valoraciones</p>
              </div>
            </div>
            <Resenas
              :referencia-id="evento._id"
              tipo-referencia="Evento"
              :limite="3"
              :ver-todas-to="`/eventos/${evento._id}/resenas`"
            />
          </section>
        </div>

        <aside class="info-card" aria-label="Información práctica del evento">
          <h2>Información práctica</h2>

          <div class="info-item">
            <span class="info-icon" aria-hidden="true">📅</span>
            <div>
              <h3>Fechas</h3>
              <p>
                {{ formatearFecha(evento.fechaInicio) }}
                <template
                  v-if="formatearFecha(evento.fechaInicio) !== formatearFecha(evento.fechaFin)"
                >
                  – {{ formatearFecha(evento.fechaFin) }}
                </template>
              </p>
              <p v-if="duracionDias" class="info-sub">
                Duración: {{ duracionDias }} {{ duracionDias === 1 ? 'día' : 'días' }}
              </p>
            </div>
          </div>

          <div class="info-item">
            <span class="info-icon" aria-hidden="true">📍</span>
            <div>
              <h3>Ubicación</h3>
              <template v-if="lugarAsociado">
                <p class="lugar-nombre">{{ lugarAsociado.nombre }}</p>
                <p v-if="lugarAsociado.direccion" class="info-sub">
                  {{ lugarAsociado.direccion }}
                </p>
                <div class="info-links">
                  <RouterLink :to="`/lugares/${lugarAsociado._id}`">
                    Ver ficha del lugar →
                  </RouterLink>
                  <a v-if="urlMapa" :href="urlMapa" target="_blank" rel="noopener noreferrer">
                    Cómo llegar ↗
                  </a>
                </div>
              </template>
              <p v-else>Lugar por confirmar</p>
            </div>
          </div>

          <div v-if="evento.tipo" class="info-item">
            <span class="info-icon" aria-hidden="true">🏷️</span>
            <div>
              <h3>Tipo de evento</h3>
              <p class="capitalize">{{ evento.tipo }}</p>
            </div>
          </div>
        </aside>
      </div>

      <!-- EVENTOS SIMILARES -->
      <section v-if="similares.length" class="related-section">
        <h2>Eventos similares</h2>
        <ul class="similar-grid">
          <li v-for="sim in similares" :key="sim._id" class="similar-card">
            <RouterLink
              v-if="imagenPrincipal(sim.imagenes)"
              :to="`/eventos/${sim._id}`"
              class="similar-media"
            >
              <img
                :src="imagenPrincipal(sim.imagenes)!"
                :alt="sim.titulo"
                loading="lazy"
                @error="marcarImagenFallida(imagenPrincipal(sim.imagenes)!)"
              />
            </RouterLink>
            <div class="similar-top">
              <span v-if="sim.tipo" class="event-tag-sm">{{ sim.tipo }}</span>
              <span
                v-if="sim.promedioValoracion && sim.promedioValoracion > 0"
                class="similar-rating"
              >
                ★ {{ sim.promedioValoracion.toFixed(1) }}
              </span>
            </div>

            <h3>{{ sim.titulo }}</h3>

            <p class="similar-meta">
              📅 {{ formatearFechaCorta(sim.fechaInicio) }}
              <template
                v-if="formatearFechaCorta(sim.fechaInicio) !== formatearFechaCorta(sim.fechaFin)"
              >
                – {{ formatearFechaCorta(sim.fechaFin) }}
              </template>
            </p>
            <p class="similar-meta">
              📍 {{ sim.lugarReferencia?.nombre || 'Lugar por confirmar' }}
            </p>

            <RouterLink :to="`/eventos/${sim._id}`" class="similar-link">
              Ver detalles <span aria-hidden="true">→</span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </template>
  </section>
</template>

<style scoped>
.detail-page {
  width: min(1120px, 100%);
  margin: 0 auto;
  padding: 2rem 1.5rem 4rem;
  color: #233746;
}

.breadcrumbs {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 1.75rem;
  color: #70808a;
  font-size: 0.9rem;
}

.breadcrumbs a,
.info-item a {
  color: var(--color-primary);
  font-weight: 650;
  text-decoration: none;
}

.breadcrumbs a:hover,
.info-item a:hover {
  text-decoration: underline;
}

.event-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2rem;
}

.eyebrow {
  margin-bottom: 0.4rem;
  color: var(--color-primary);
  font-size: 0.8rem;
  font-weight: 750;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

h1,
h2,
h3,
p {
  margin-top: 0;
}

h1 {
  margin-bottom: 0.5rem;
  color: #172c39;
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 750;
  line-height: 1.1;
}

.event-description {
  max-width: 700px;
  margin-bottom: 0;
  color: #53636c;
  font-size: 1.05rem;
  line-height: 1.65;
}

.heading-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.25rem;
  flex: 0 0 auto;
}

.event-tag,
.estado-badge {
  padding: 0.45rem 0.85rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
}

.event-tag {
  background: #e1f5f2;
  color: #176f67;
  text-transform: capitalize;
}

.estado-proximo {
  background: #e6f0fb;
  color: var(--color-primary);
}

.estado-activo {
  background: var(--color-success-bg);
  color: var(--color-success);
}

.estado-pasado {
  background: #eceff1;
  color: #546e7a;
}

.detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 330px;
  align-items: start;
  gap: 2rem;
}

.detail-section {
  margin-bottom: 2rem;
}

.detail-section h2,
.info-card h2 {
  margin-bottom: 1rem;
  color: #1d3441;
  font-size: 1.35rem;
  font-weight: 700;
}

.categories {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.categories span {
  padding: 0.4rem 0.75rem;
  border-radius: 999px;
  background: #edf4f3;
  color: #315c5a;
  font-size: 0.85rem;
  font-weight: 600;
}

.rating-summary {
  margin-bottom: 0;
  color: #65747c;
}

.rating-summary span {
  color: #a45b0a;
  font-weight: 750;
}

.reviews-section :deep(.resenas-section) {
  margin-top: 1rem;
  border-top: 1px solid #e3e9eb;
}

.info-card {
  padding: 1.4rem;
  border: 1px solid #e4eaec;
  border-radius: 1rem;
  background: #fbfdfd;
  box-shadow: 0 8px 24px rgb(27 55 68 / 5%);
}

.info-item {
  display: flex;
  gap: 0.8rem;
  padding: 1rem 0;
  border-top: 1px solid #e9eeee;
}

.info-icon {
  width: 1.5rem;
  flex: 0 0 auto;
  font-size: 1.15rem;
  text-align: center;
}

.info-item h3 {
  margin-bottom: 0.3rem;
  color: #52636b;
  font-size: 0.82rem;
  font-weight: 700;
}

.info-item p {
  margin-bottom: 0.3rem;
  color: #243b47;
  line-height: 1.45;
}

.lugar-nombre {
  font-weight: 650;
}

.info-sub {
  color: #65747c !important;
  font-size: 0.88rem;
}

.info-links {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-top: 0.5rem;
  font-size: 0.9rem;
}

.capitalize {
  text-transform: capitalize;
}

.status-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem;
  border-radius: 0.8rem;
  background: #f2f7f7;
  color: #344f5c;
}

.status-card p {
  width: 100%;
  margin: 0;
}

.error-card {
  background: #fff3f1;
  color: #8b3028;
}

.error-card button {
  padding: 0.6rem 0.9rem;
  border: 0;
  border-radius: 0.45rem;
  background: var(--color-primary);
  color: white;
  font: inherit;
  cursor: pointer;
}

.error-card a {
  color: var(--color-primary);
}

.related-section {
  margin-top: 2.5rem;
  padding-top: 2rem;
  border-top: 1px solid #e4eaec;
}

.related-section h2 {
  margin-bottom: 1.15rem;
  color: #1d3441;
  font-size: 1.4rem;
  font-weight: 700;
}

.similar-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: 1.15rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.similar-card {
  display: flex;
  flex-direction: column;
  padding: 1.25rem;
  border: 1px solid #e4eaec;
  border-radius: 0.9rem;
  background: #fbfdfd;
  box-shadow: 0 6px 18px rgb(27 55 68 / 4%);
}

.similar-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.65rem;
}

.event-tag-sm {
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: #e1f5f2;
  color: #176f67;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: capitalize;
}

.similar-rating {
  color: #a45b0a;
  font-size: 0.82rem;
  font-weight: 700;
}

.similar-card h3 {
  margin: 0 0 0.5rem;
  color: #172c39;
  font-size: 1.1rem;
}

.similar-meta {
  margin: 0 0 0.35rem;
  color: #53636c;
  font-size: 0.88rem;
}

.similar-link {
  margin-top: auto;
  padding-top: 0.65rem;
  color: var(--color-primary);
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
}

.similar-link:hover {
  text-decoration: underline;
}

@media (max-width: 760px) {
  .detail-layout {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .info-card {
    grid-row: 1;
    margin-bottom: 1.5rem;
  }
}

@media (max-width: 520px) {
  .detail-page {
    padding: 1.25rem 1rem 3rem;
  }

  .event-heading {
    flex-direction: column-reverse;
    gap: 0.65rem;
  }

  .heading-badges {
    margin-top: 0;
  }
}

.event-gallery {
  margin-bottom: 1.75rem;
}

.event-hero-media {
  position: relative;
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface-muted);
  box-shadow: var(--shadow-sm);
}

.event-hero-media img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: 420px;
  object-fit: cover;
}

.gallery-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: rgb(15 23 42 / 58%);
  color: #fff;
  font-size: 1.6rem;
  line-height: 1;
  cursor: pointer;
  backdrop-filter: blur(4px);
  transition: background-color 150ms ease, transform 150ms ease;
}

.gallery-nav:hover {
  background: rgb(15 23 42 / 82%);
}

.gallery-prev {
  left: 0.75rem;
}

.gallery-next {
  right: 0.75rem;
}

.gallery-counter {
  position: absolute;
  right: 0.75rem;
  bottom: 0.75rem;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background: rgb(15 23 42 / 68%);
  color: #fff;
  font-size: 0.78rem;
  font-weight: 700;
  backdrop-filter: blur(4px);
}

.gallery-thumbs {
  display: flex;
  gap: 0.6rem;
  margin-top: 0.7rem;
  overflow-x: auto;
  padding-bottom: 0.2rem;
}

.gallery-thumb {
  flex: 0 0 88px;
  height: 58px;
  padding: 0;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: 8px;
  background: var(--color-surface-muted);
  cursor: pointer;
  opacity: 0.72;
  transition: opacity 150ms ease, border-color 150ms ease, transform 150ms ease;
}

.gallery-thumb:hover {
  opacity: 0.95;
}

.gallery-thumb.activa {
  border-color: var(--color-primary);
  opacity: 1;
}

.gallery-thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.similar-media {
  display: block;
  margin: -1.25rem -1.25rem 0.9rem;
  overflow: hidden;
  border-radius: 0.9rem 0.9rem 0 0;
  background: var(--color-surface-muted);
}

.similar-media img {
  width: 100%;
  height: 150px;
  object-fit: cover;
  transition: transform var(--transition-slow);
}

.similar-card:hover .similar-media img {
  transform: scale(1.04);
}
</style>
