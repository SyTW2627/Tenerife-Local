<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useEventosStore, type PeriodoEvento, type TipoEvento } from '@/stores/eventos'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import ValoracionResumen from '@/components/ValoracionResumen.vue'
import { RouterLink } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'
import api from '@/api'

const usuarioStore = useUsuarioStore()
const eventosStore = useEventosStore()

// Variables reactivas de búsqueda y filtros
const textoBusqueda = ref('')
const mostrarFiltros = ref(false)
const ordenSeleccionado = ref('')
const tipoSeleccionado = ref<TipoEvento | ''>('')
const periodoSeleccionado = ref<PeriodoEvento>('todos')

const buscar = () => {
  eventosStore.obtenerEventos(
    textoBusqueda.value,
    ordenSeleccionado.value,
    tipoSeleccionado.value,
    periodoSeleccionado.value,
  )
}

const limpiarFiltros = () => {
  textoBusqueda.value = ''
  ordenSeleccionado.value = ''
  tipoSeleccionado.value = ''
  periodoSeleccionado.value = 'todos'
  buscar()
}

function esEventoPasado(fechaFin: string) {
  const fin = new Date(fechaFin)
  return !Number.isNaN(fin.getTime()) && fin < new Date()
}

function formatearFecha(fecha: string) {
  const fechaEvento = new Date(fecha)
  if (Number.isNaN(fechaEvento.getTime())) return 'Fecha por confirmar'

  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(fechaEvento)
}

// Día y mes para la portada tipo calendario de cada tarjeta
function partesFecha(fecha: string) {
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return null
  const formato = (opciones: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: 'UTC' }).format(d)
  return { dia: formato({ day: '2-digit' }), mes: formato({ month: 'short', year: 'numeric' }) }
}

function nombreLugar(lugar: string | { _id: string; nombre: string } | null | undefined): string | null {
  return typeof lugar === 'object' && lugar !== null ? lugar.nombre : null
}

onMounted(() => eventosStore.obtenerEventos())

interface EventoRecomendado {
  _id: string
  titulo: string
  tipo?: string
  fechaInicio: string
  fechaFin: string
  lugarReferencia?: { _id: string; nombre: string } | null
  afinidad: number
  promedioValoracion?: number
}

const recomendados = ref<EventoRecomendado[]>([])
const hayFiltrosActivos = computed(
  () =>
    textoBusqueda.value.trim() !== '' ||
    ordenSeleccionado.value !== '' ||
    tipoSeleccionado.value !== '' ||
    periodoSeleccionado.value !== 'todos',
)

async function cargarRecomendados() {
  if (!usuarioStore.usuario) {
    recomendados.value = []
    return
  }

  try {
    const res = await api.get<EventoRecomendado[]>('/eventos/recomendados')
    recomendados.value = Array.isArray(res.data) ? res.data : []
  } catch {
    recomendados.value = []
  }
}

watch(() => usuarioStore.usuario, cargarRecomendados, { immediate: true })
</script>

<template>
  <section class="eventos-page listado-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">
          <span class="section-index" aria-hidden="true">Agenda</span> Descubre Tenerife
        </p>
        <h1>Eventos</h1>
        <p class="page-subtitle">
          Encuentra festividades, actividades culturales y eventos locales.
        </p>
      </div>

      <div v-if="usuarioStore.usuario" class="heading-actions">
        <RouterLink to="/eventos/nuevo" class="btn-proponer"> + Proponer evento </RouterLink>

        <RouterLink
          v-if="usuarioStore.usuario.rol === 'admin'"
          to="/admin/eventos"
          class="btn-admin"
        >
          🛡️ Revisar pendientes
        </RouterLink>
      </div>
    </header>
    <!-- Banner decorativo de sección -->
    <div class="page-banner" aria-hidden="true">
      <span class="banner-contour" />
      <span class="banner-label">📅 Agenda cultural de Tenerife</span>
    </div>
    <!-- SECCIÓN EVENTOS RECOMENDADOS PARA TI -->
    <section
      v-if="usuarioStore.usuario && !hayFiltrosActivos && recomendados.length > 0"
      class="recomendados-section"
      aria-label="Eventos recomendados para ti"
    >
      <div class="recomendados-header">
        <p class="eyebrow">Próximos planes según tus gustos</p>
        <h2>✨ Recomendados para ti</h2>
      </div>

      <ul class="recomendados-grid">
        <li v-for="rec in recomendados" :key="rec._id" class="rec-card">
          <div class="rec-top">
            <span class="afinidad-badge" :class="{ 'badge-proximo': rec.afinidad <= 0 }">
              {{ rec.afinidad > 0 ? `${rec.afinidad}% compatible` : 'Próximo evento' }}
            </span>
            <span v-if="rec.tipo" class="event-tag">{{ rec.tipo }}</span>
          </div>

          <h3>{{ rec.titulo }}</h3>

          <p class="rec-meta">
            📅 {{ formatearFecha(rec.fechaInicio) }}
            <template v-if="formatearFecha(rec.fechaInicio) !== formatearFecha(rec.fechaFin)">
              – {{ formatearFecha(rec.fechaFin) }}
            </template>
          </p>
          <p class="rec-meta">📍 {{ nombreLugar(rec.lugarReferencia) ?? '—' }}</p>

          <div class="rec-footer">
            <span v-if="rec.promedioValoracion" class="rec-rating">
              ★ {{ rec.promedioValoracion.toFixed(1) }}
            </span>
            <RouterLink :to="`/eventos/${rec._id}`" class="rec-link"> Ver detalles → </RouterLink>
          </div>
        </li>
      </ul>
    </section>

    <div class="buscador-container">
      <div class="search-box">
        <input
          v-model="textoBusqueda"
          @keyup.enter="buscar"
          type="text"
          placeholder="Busca eventos locales"
        />
        <button type="button" class="btn-buscar" @click="buscar">Buscar</button>
        <button
          type="button"
          class="btn-filtros"
          :aria-expanded="mostrarFiltros"
          @click="mostrarFiltros = !mostrarFiltros"
        >
          Filtros <span class="icono-flecha">{{ mostrarFiltros ? '▲' : '▼' }}</span>
        </button>
        <button v-if="hayFiltrosActivos" type="button" class="btn-limpiar" @click="limpiarFiltros">
          ✕ Limpiar filtros
        </button>
      </div>

      <div v-if="mostrarFiltros" class="filtros-panel">
        <div class="filtro-grupo">
          <label for="filtro-periodo">Cuándo:</label>
          <select id="filtro-periodo" v-model="periodoSeleccionado" @change="buscar">
            <option value="todos">Todos los eventos</option>
            <option value="proximos">Próximos</option>
            <option value="pasados">Pasados</option>
          </select>
        </div>

        <div class="filtro-grupo">
          <label for="filtro-tipo">Tipo:</label>
          <select id="filtro-tipo" v-model="tipoSeleccionado" @change="buscar">
            <option value="">Todos los tipos</option>
            <option value="festividad">Festividad</option>
            <option value="actividad cultural">Actividad cultural</option>
            <option value="evento local">Evento local</option>
          </select>
        </div>

        <div class="filtro-grupo">
          <label for="filtro-orden">Ordenar por:</label>
          <select id="filtro-orden" v-model="ordenSeleccionado" @change="buscar">
            <option value="">Fecha (Por defecto)</option>
            <option value="valoracion">Mayor valoración (⭐)</option>
            <option value="resenas">Más comentados (💬)</option>
          </select>
        </div>
      </div>
    </div>
    <!-- FIN DEL BUSCADOR -->

    <SkeletonLoader
      v-if="eventosStore.cargando"
      variant="cards"
      :count="6"
      label="Cargando eventos..."
    />

    <div v-else-if="eventosStore.error" class="status-message error-message" role="alert">
      <p>No se pudieron cargar los eventos: {{ eventosStore.error }}</p>
      <button type="button" @click="eventosStore.obtenerEventos()">Intentar de nuevo</button>
    </div>

    <p v-else-if="eventosStore.eventos.length === 0" class="status-message">
      No se encontraron eventos con esos filtros.
    </p>

    <ul v-else class="places-grid">
      <li
        v-for="(evento, indice) in eventosStore.eventos"
        :key="evento._id"
        class="place-card"
        :class="{ 'evento-pasado': esEventoPasado(evento.fechaFin) }"
        :style="{ '--i': Math.min(indice, 8) }"
      >
        <div class="card-cover cover-evento" aria-hidden="true">
          <span class="contour" />
          <span v-if="partesFecha(evento.fechaInicio)" class="cover-fecha">
            <span class="cover-dia">{{ partesFecha(evento.fechaInicio)!.dia }}</span>
            <span class="cover-mes">{{ partesFecha(evento.fechaInicio)!.mes }}</span>
          </span>
        </div>
        <div class="card-badges card-tag">
          <span v-if="esEventoPasado(evento.fechaFin)" class="estado-pasado-tag">Finalizado</span>
          <span v-if="evento.tipo" class="event-tag">{{ evento.tipo }}</span>
        </div>

        <div class="card-body">
          <h2>
            <RouterLink :to="`/eventos/${evento._id}`" class="event-title-link">
              {{ evento.titulo }}
            </RouterLink>
          </h2>
          <dl class="logistics">
            <div>
              <dt>Fecha</dt>
              <dd>
                {{ formatearFecha(evento.fechaInicio) }}
                <template
                  v-if="formatearFecha(evento.fechaInicio) !== formatearFecha(evento.fechaFin)"
                >
                  – {{ formatearFecha(evento.fechaFin) }}
                </template>
              </dd>
            </div>
            <div>
              <dt>Lugar</dt>
              <dd>{{ nombreLugar(evento.lugarReferencia) ?? '—' }}</dd>
            </div>
          </dl>
          <!-- Resumen compacto: el componente completo de reseñas vive en el detalle -->
          <div class="card-footer">
            <ValoracionResumen
              :promedio="evento.promedioValoracion"
              :total="evento.cantidadResenas"
            />
            <RouterLink :to="`/eventos/${evento._id}`" class="event-detail-link">
              Ver detalles del evento <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped src="../assets/buscador.css"></style>
<style scoped src="../assets/listado.css"></style>

<style scoped>
.recomendados-header {
  display: block;
}

.event-title-link {
  color: inherit;
  text-decoration: none;
  transition: color var(--transition-fast);
}

.place-card:hover .event-title-link {
  color: var(--color-primary);
}

.card-badges {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.4rem;
}

.cover-evento {
  display: flex;
  align-items: flex-end;
  padding: 0 1.25rem 0.9rem;
  background:
    radial-gradient(ellipse at 90% 0%, rgb(226 89 43 / 32%), transparent 60%),
    linear-gradient(150deg, var(--color-primary), var(--color-night));
  color: rgb(255 255 255 / 9%);
}

.cover-fecha {
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  color: #ffffff;
}

.cover-dia {
  font-family: var(--font-display);
  font-size: 3.4rem;
  line-height: 0.9;
  letter-spacing: -0.04em;
}

.cover-mes {
  color: rgb(255 255 255 / 82%);
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-style: italic;
}

.card-tag {
  right: 0.9rem;
}

.card-badges.card-tag {
  justify-content: flex-start;
}

.place-card.evento-pasado {
  background: var(--color-surface-muted);
}

.place-card.evento-pasado .cover-evento {
  filter: grayscale(1);
  opacity: 0.7;
}

.place-card.evento-pasado .card-body h2,
.place-card.evento-pasado .logistics dd {
  color: var(--color-muted);
}

/* Banner decorativo */
.page-banner {
  position: relative;
  display: flex;
  align-items: center;
  overflow: hidden;
  margin-bottom: 1.5rem;
  padding: 1.1rem 1.5rem;
  border-radius: var(--radius-xl);
  background:
    radial-gradient(ellipse at 10% 50%, rgb(226 89 43 / 20%), transparent 55%),
    linear-gradient(110deg, var(--color-night), var(--color-primary-hover) 120%);
  color: rgb(255 255 255 / 85%);
  isolation: isolate;
}

.banner-contour {
  position: absolute;
  inset: -30% -5% -30% 50%;
  z-index: -1;
  background-color: rgb(255 255 255 / 6%);
  -webkit-mask: var(--pattern-contour) center / cover no-repeat;
  mask: var(--pattern-contour) center / cover no-repeat;
}

.banner-label {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-style: italic;
  font-weight: 500;
  letter-spacing: 0.01em;
}
</style>
