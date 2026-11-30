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

function nombreLugar(lugar: string | { _id: string; nombre: string } | null | undefined) {
  return typeof lugar === 'object' && lugar !== null ? lugar.nombre : 'Lugar por confirmar'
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
        <p class="eyebrow">Descubre Tenerife</p>
        <h1>Eventos</h1>
        <p class="page-subtitle">Encuentra festividades, actividades culturales y eventos locales.</p>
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
            <span
              class="afinidad-badge"
              :class="{ 'badge-proximo': rec.afinidad <= 0 }"
            >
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
          <p class="rec-meta">📍 {{ nombreLugar(rec.lugarReferencia) }}</p>

          <div class="rec-footer">
            <span v-if="rec.promedioValoracion" class="rec-rating">
              ★ {{ rec.promedioValoracion.toFixed(1) }}
            </span>
            <RouterLink :to="`/eventos/${rec._id}`" class="rec-link">
              Ver detalles →
            </RouterLink>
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
        <button
          v-if="hayFiltrosActivos"
          type="button"
          class="btn-limpiar"
          @click="limpiarFiltros"
        >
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

    <SkeletonLoader v-if="eventosStore.cargando" variant="cards" :count="6" label="Cargando eventos..." />

    <div v-else-if="eventosStore.error" class="status-message error-message" role="alert">
      <p>No se pudieron cargar los eventos: {{ eventosStore.error }}</p>
      <button type="button" @click="eventosStore.obtenerEventos()">Intentar de nuevo</button>
    </div>

    <p v-else-if="eventosStore.eventos.length === 0" class="status-message">
      No se encontraron eventos con esos filtros.
    </p>

    <ul v-else class="places-grid">
      <li
        v-for="evento in eventosStore.eventos"
        :key="evento._id"
        class="place-card"
        :class="{ 'evento-pasado': esEventoPasado(evento.fechaFin) }"
      >
        <div class="card-heading">
          <h2>
            <RouterLink :to="`/eventos/${evento._id}`" class="event-title-link">
              {{ evento.titulo }}
            </RouterLink>
          </h2>
          <div class="card-badges">
            <span v-if="esEventoPasado(evento.fechaFin)" class="estado-pasado-tag">
              Finalizado
            </span>
            <span v-if="evento.tipo" class="event-tag">{{ evento.tipo }}</span>
          </div>
        </div>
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
            <dd>{{ nombreLugar(evento.lugarReferencia) }}</dd>
          </div>
        </dl>
        <!-- Resumen compacto: el componente completo de reseñas vive en el detalle -->
        <div class="card-footer">
          <ValoracionResumen :promedio="evento.promedioValoracion" :total="evento.cantidadResenas" />
          <RouterLink :to="`/eventos/${evento._id}`" class="event-detail-link">
            Ver detalles del evento <span aria-hidden="true">→</span>
          </RouterLink>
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

.place-card.evento-pasado {
  background: var(--color-surface-muted);
}

.place-card.evento-pasado .card-heading h2,
.place-card.evento-pasado .logistics dd {
  color: var(--color-muted);
}
</style>
