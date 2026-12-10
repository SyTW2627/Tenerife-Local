<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import Resenas from '@/components/Resenas.vue'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import BotonFavorito from '@/components/BotonFavorito.vue'
import { favoritoDeLugar } from '@/stores/favoritos'
import { useLugaresStore } from '@/stores/lugares'
import { useResenasStore } from '@/stores/resenas'
import api from '@/api'
import { ETIQUETAS_ACCESIBILIDAD, ETIQUETAS_PRESUPUESTO } from '@/constants/taxonomia'

interface LugarSimilar {
  _id: string
  nombre: string
  descripcion: string
  etiquetaVisual: 'rojo' | 'turquesa'
  categorias: string[]
  promedioValoracion: number
}

interface EventoRelacionado {
  _id: string
  titulo: string
  tipo?: string
  fechaInicio: string
  fechaFin: string
}

const route = useRoute()
const lugaresStore = useLugaresStore()
const resenasStore = useResenasStore()
const lugarId = computed(() => String(route.params.id ?? ''))
const lugar = ref<Awaited<ReturnType<typeof lugaresStore.obtenerLugar>> | null>(null)
const cargando = ref(false)
const error = ref<string | null>(null)
const indiceImagen = ref(0)
const reintentos = ref(0)
const similares = ref<LugarSimilar[]>([])
const eventosRelacionados = ref<EventoRelacionado[]>([])
const imagenesFallidas = ref<Record<string, boolean>>({})

function marcarImagenFallida(url: string) {
  imagenesFallidas.value = { ...imagenesFallidas.value, [url]: true }
  if (indiceImagen.value >= imagenes.value.length) {
    indiceImagen.value = 0
  }
}

function formatearFechaEvento(fecha: string) {
  const f = new Date(fecha)
  if (Number.isNaN(f.getTime())) return 'Fecha por confirmar'
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' }).format(f)
}

watch(
  [lugarId, reintentos],
  async ([id], _anterior, onCleanup) => {
    let solicitudActiva = true
    onCleanup(() => {
      solicitudActiva = false
    })

    lugar.value = null
    similares.value = []
    eventosRelacionados.value = []
    error.value = null
    indiceImagen.value = 0
    imagenesFallidas.value = {}

    if (!id) {
      error.value = 'No se indicó qué lugar quieres consultar.'
      return
    }

    cargando.value = true
    try {
      const resultado = await lugaresStore.obtenerLugar(id)
      if (!solicitudActiva) return
      lugar.value = resultado

      api
        .get<{ similares: LugarSimilar[]; eventosRelacionados: EventoRelacionado[] }>(
          `/lugares/${id}/similares`,
        )
        .then((res) => {
          if (!solicitudActiva) return
          similares.value = res.data.similares ?? []
          eventosRelacionados.value = res.data.eventosRelacionados ?? []
        })
        .catch(() => {})
    } catch (e) {
      if (solicitudActiva) {
        error.value = e instanceof Error ? e.message : 'No se pudo cargar el lugar.'
      }
    } finally {
      if (solicitudActiva) cargando.value = false
    }
  },
  { immediate: true },
)

const imagenes = computed(() => lugar.value?.imagenes?.filter((imagen) => imagen.trim()) ?? [])
const imagenPrincipalRota = ref(false)
watch(indiceImagen, () => {
  imagenPrincipalRota.value = false
})

function ocultarMiniatura(e: Event) {
  const btn = (e.target as HTMLElement).closest('.thumbnail-button') as HTMLElement | null
  if (btn) btn.style.display = 'none'
}
const claveResenas = computed(() => `Lugar:${lugarId.value}`)
const resenas = computed(() => resenasStore.porReferencia[claveResenas.value] ?? [])
const promedio = computed(() => {
  if (resenas.value.length === 0) return null
  const total = resenas.value.reduce((suma, resena) => suma + resena.puntuacion, 0)
  return (total / resenas.value.length).toFixed(1)
})
const urlMapa = computed(() =>
  lugar.value?.direccion
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugar.value.direccion)}`
    : null,
)
const urlSitioWeb = computed(() => {
  const sitioWeb = lugar.value?.sitioWeb
  if (!sitioWeb) return null

  try {
    const url = new URL(sitioWeb)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
})
</script>

<template>
  <section class="detail-page">
    <nav class="breadcrumbs" aria-label="Ruta de navegación">
      <RouterLink to="/lugares">Lugares</RouterLink>
      <span aria-hidden="true">/</span>
      <span>{{ lugar?.nombre || 'Detalle' }}</span>
    </nav>

    <SkeletonLoader v-if="cargando" variant="detail" label="Cargando información del lugar..." />

    <div v-else-if="error" class="status-card error-card" role="alert">
      <p>{{ error }}</p>
      <button type="button" @click="reintentos++">Intentar de nuevo</button>
      <RouterLink to="/lugares">Volver a lugares</RouterLink>
    </div>

    <template v-else-if="lugar">
      <header class="place-heading">
        <div>
          <p class="eyebrow">Descubre Tenerife</p>
          <h1>{{ lugar.nombre }}</h1>
          <p class="place-description">{{ lugar.descripcion }}</p>
        </div>
        <div class="heading-aside">
          <span class="place-tag" :class="`tag-${lugar.etiquetaVisual}`">
            {{ lugar.etiquetaVisual === 'rojo' ? 'Imprescindible' : 'Joya local' }}
          </span>
          <BotonFavorito class="detalle-fav" variante="completo" :item="favoritoDeLugar(lugar)" />
        </div>
      </header>

      <section class="gallery" aria-label="Galería de imágenes del lugar">
        <div v-if="imagenes.length" class="gallery-main">
          <img
            v-if="!imagenPrincipalRota"
            :src="imagenes[indiceImagen]"
            :alt="`${lugar.nombre}, imagen ${indiceImagen + 1}`"
            class="hero-image"
            @error="imagenPrincipalRota = true"
          />
          <div v-else class="gallery-fallback" aria-hidden="true">
            <span>🌋</span>
          </div>
          <span class="image-count">{{ indiceImagen + 1 }} / {{ imagenes.length }}</span>
        </div>
        <div v-else class="gallery-placeholder">
          <span aria-hidden="true">🌋</span>
          <p>Próximamente, imágenes de {{ lugar.nombre }}</p>
        </div>

        <div v-if="imagenes.length > 1" class="gallery-thumbnails">
          <button
            v-for="(imagen, indice) in imagenes"
            :key="`${imagen}-${indice}`"
            type="button"
            class="thumbnail-button"
            :class="{ selected: indice === indiceImagen }"
            :aria-label="`Ver imagen ${indice + 1}`"
            :aria-pressed="indice === indiceImagen"
            @click="indiceImagen = indice"
          >
            <img
              :src="imagen"
              :alt="`Vista previa ${indice + 1} de ${lugar.nombre}`"
              @error="ocultarMiniatura"
            />
          </button>
        </div>
      </section>

      <div class="detail-layout">
        <div class="main-column">
          <section v-if="lugar.categorias.length" class="detail-section">
            <h2>Sobre este lugar</h2>
            <div class="categories">
              <span v-for="categoria in lugar.categorias" :key="categoria">{{ categoria }}</span>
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
              :referencia-id="lugar._id"
              tipo-referencia="Lugar"
              :limite="3"
              :ver-todas-to="`/lugares/${lugar._id}/resenas`"
            />
          </section>
        </div>

        <aside class="info-card" aria-label="Información práctica">
          <h2>Información práctica</h2>

          <div v-if="lugar.direccion" class="info-item">
            <span class="info-icon" aria-hidden="true">⌖</span>
            <div>
              <h3>Dirección</h3>
              <p>{{ lugar.direccion }}</p>
              <a v-if="urlMapa" :href="urlMapa" target="_blank" rel="noopener noreferrer">
                Cómo llegar
              </a>
            </div>
          </div>

          <div
            v-if="lugar.datosLogisticos?.horarioApertura || lugar.datosLogisticos?.horarioCierre"
            class="info-item"
          >
            <span class="info-icon" aria-hidden="true">◷</span>
            <div>
              <h3>Horario</h3>
              <p>
                {{ lugar.datosLogisticos.horarioApertura || 'No disponible' }} –
                {{ lugar.datosLogisticos.horarioCierre || 'No disponible' }}
              </p>
            </div>
          </div>

          <div v-if="lugar.datosLogisticos?.tiempoEstimadoVisita" class="info-item">
            <span class="info-icon" aria-hidden="true">◴</span>
            <div>
              <h3>Tiempo estimado</h3>
              <p>{{ lugar.datosLogisticos.tiempoEstimadoVisita }} minutos</p>
            </div>
          </div>

          <div v-if="lugar.presupuesto" class="info-item">
            <span class="info-icon" aria-hidden="true">€</span>
            <div>
              <h3>Presupuesto</h3>
              <p>{{ ETIQUETAS_PRESUPUESTO[lugar.presupuesto] }}</p>
            </div>
          </div>

          <div v-if="lugar.accesibilidad" class="info-item">
            <span class="info-icon" aria-hidden="true">♿</span>
            <div>
              <h3>Accesibilidad</h3>
              <p>{{ ETIQUETAS_ACCESIBILIDAD[lugar.accesibilidad] }}</p>
            </div>
          </div>

          <div v-if="urlSitioWeb" class="info-item">
            <span class="info-icon" aria-hidden="true">↗</span>
            <div>
              <h3>Más información</h3>
              <a :href="urlSitioWeb" target="_blank" rel="noopener noreferrer">Visitar sitio web</a>
            </div>
          </div>

          <p
            v-if="
              !lugar.direccion &&
              !lugar.datosLogisticos?.horarioApertura &&
              !lugar.datosLogisticos?.horarioCierre &&
              !lugar.datosLogisticos?.tiempoEstimadoVisita &&
              !lugar.presupuesto &&
              !lugar.accesibilidad &&
              !urlSitioWeb
            "
            class="info-empty"
          >
            Pronto añadiremos más información práctica sobre este lugar.
          </p>
        </aside>
      </div>

      <!-- PRÓXIMOS EVENTOS EN ESTE LUGAR -->
      <section v-if="eventosRelacionados.length" class="related-section">
        <h2>Próximos eventos en {{ lugar.nombre }}</h2>
        <ul class="events-mini-grid">
          <li v-for="ev in eventosRelacionados" :key="ev._id" class="event-mini-card">
            <span v-if="ev.tipo" class="event-mini-tag">{{ ev.tipo }}</span>
            <h3>{{ ev.titulo }}</h3>
            <p>
              📅 {{ formatearFechaEvento(ev.fechaInicio) }}
              <template
                v-if="formatearFechaEvento(ev.fechaInicio) !== formatearFechaEvento(ev.fechaFin)"
              >
                – {{ formatearFechaEvento(ev.fechaFin) }}
              </template>
            </p>
            <RouterLink :to="`/eventos/${ev._id}`" class="similar-link">
              Ver evento <span aria-hidden="true">→</span>
            </RouterLink>
          </li>
        </ul>
      </section>

      <!-- TAMBIÉN TE PODRÍA INTERESAR -->
      <section v-if="similares.length" class="related-section">
        <h2>También te podría interesar</h2>
        <ul class="similar-grid">
          <li v-for="sim in similares" :key="sim._id" class="similar-card">
            <div class="similar-top">
              <span class="place-tag-sm" :class="`tag-${sim.etiquetaVisual}`">
                {{ sim.etiquetaVisual === 'rojo' ? 'Imprescindible' : 'Joya local' }}
              </span>
              <span v-if="sim.promedioValoracion > 0" class="similar-rating">
                ★ {{ sim.promedioValoracion.toFixed(1) }}
              </span>
            </div>

            <h3>{{ sim.nombre }}</h3>
            <p class="similar-desc">{{ sim.descripcion }}</p>

            <RouterLink :to="`/lugares/${sim._id}`" class="similar-link">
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

.place-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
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

.place-description {
  max-width: 700px;
  margin-bottom: 0;
  color: #53636c;
  font-size: 1.05rem;
  line-height: 1.65;
}

.heading-aside {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.5rem;
}

.place-tag {
  flex: 0 0 auto;
  padding: 0.45rem 0.8rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
}

.tag-rojo {
  background: #fde9e7;
  color: #9c3025;
}

.tag-turquesa {
  background: #e1f5f2;
  color: #176f67;
}

.gallery {
  margin-bottom: 2rem;
}

.gallery-main,
.gallery-placeholder {
  position: relative;
  display: grid;
  min-height: 260px;
  overflow: hidden;
  place-items: center;
  border-radius: 1.1rem;
  background: linear-gradient(130deg, #dceee9, #b9d8d1 48%, #8bb9b4);
}

.hero-image {
  width: 100%;
  max-height: 500px;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}

.gallery-fallback {
  display: grid;
  place-items: center;
  min-height: 340px;
  border-radius: 1.1rem;
  background: linear-gradient(130deg, #dceee9, #b9d8d1 48%, #8bb9b4);
  color: #315a5b;
  font-size: 3.5rem;
}

.gallery-placeholder {
  min-height: 340px;
  color: #315a5b;
  text-align: center;
}

.gallery-placeholder span {
  font-size: 3.5rem;
}

.gallery-placeholder p {
  margin: 0.5rem 1rem 0;
  font-weight: 650;
}

.image-count {
  position: absolute;
  right: 1rem;
  bottom: 1rem;
  padding: 0.35rem 0.65rem;
  border-radius: 999px;
  background: rgb(20 35 42 / 72%);
  color: white;
  font-size: 0.8rem;
}

.gallery-thumbnails {
  display: flex;
  gap: 0.65rem;
  margin-top: 0.75rem;
  overflow-x: auto;
}

.thumbnail-button {
  width: 82px;
  height: 62px;
  flex: 0 0 auto;
  padding: 0;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: 0.55rem;
  background: none;
  cursor: pointer;
}

.thumbnail-button.selected {
  border-color: var(--color-primary);
}

.thumbnail-button img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 310px;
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

.reviews-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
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
  color: var(--color-primary);
  font-size: 1.25rem;
  text-align: center;
}

.info-item h3 {
  margin-bottom: 0.3rem;
  color: #52636b;
  font-size: 0.82rem;
  font-weight: 700;
}

.info-item p {
  margin-bottom: 0.35rem;
  color: #243b47;
  line-height: 1.45;
}

.info-empty {
  margin: 0;
  color: #65747c;
  line-height: 1.55;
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

@media (max-width: 760px) {
  .detail-layout {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .info-card {
    grid-row: 1;
    margin-bottom: 1.5rem;
  }

  .hero-image {
    aspect-ratio: 4 / 3;
  }
}

@media (max-width: 520px) {
  .detail-page {
    padding: 1.25rem 1rem 3rem;
  }

  .place-heading {
    flex-direction: column-reverse;
    gap: 0.65rem;
  }

  .heading-aside {
    justify-content: flex-start;
    margin-top: 0;
  }

  .gallery-main,
  .gallery-placeholder {
    min-height: 240px;
  }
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

.similar-grid,
.events-mini-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 1.15rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.similar-card,
.event-mini-card {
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

.place-tag-sm {
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
}

.similar-rating {
  color: #a45b0a;
  font-size: 0.82rem;
  font-weight: 700;
}

.similar-card h3,
.event-mini-card h3 {
  margin: 0 0 0.45rem;
  color: #172c39;
  font-size: 1.1rem;
}

.similar-desc {
  margin: 0 0 1rem;
  color: #53636c;
  font-size: 0.9rem;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.similar-link {
  margin-top: auto;
  color: var(--color-primary);
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
}

.similar-link:hover {
  text-decoration: underline;
}

.event-mini-tag {
  align-self: flex-start;
  margin-bottom: 0.5rem;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: #e1f5f2;
  color: #176f67;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: capitalize;
}

.event-mini-card p {
  margin: 0;
  color: #52636b;
  font-size: 0.88rem;
}
</style>
