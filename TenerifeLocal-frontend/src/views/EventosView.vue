<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useEventosStore, type PeriodoEvento, type TipoEvento } from '@/stores/eventos'
import Resenas from '../components/Resenas.vue'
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
  <section class="eventos-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">Descubre Tenerife</p>
        <h1>Eventos</h1>
        <p class="page-subtitle">Encuentra festividades, actividades culturales y eventos locales.</p>
      </div>

      <div v-if="usuarioStore.usuario" class="heading-actions">
        <RouterLink to="/eventos/nuevo" class="btn-proponer">
        + Proponer evento
      </RouterLink>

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
        <button type="button" class="btn-filtros" @click="mostrarFiltros = !mostrarFiltros">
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
            <option value="evento deportivo">Evento deportivo</option>
            <option value="gastronomía">Gastronomía</option>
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
      <!-- FIN DEL BUSCADOR -->
      <p v-if="eventosStore.cargando" class="status-message" role="status">Cargando eventos...</p>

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
                <template v-if="formatearFecha(evento.fechaInicio) !== formatearFecha(evento.fechaFin)">
                  – {{ formatearFecha(evento.fechaFin) }}
                </template>
              </dd>
            </div>
            <div>
              <dt>Lugar</dt>
              <dd>{{ nombreLugar(evento.lugarReferencia) }}</dd>
            </div>
          </dl>
          <RouterLink :to="`/eventos/${evento._id}`" class="event-detail-link">
            Ver detalles del evento →
          </RouterLink>
          <Resenas :referenciaId="evento._id" tipoReferencia="Evento" />
        </li>
      </ul>
    </div>
  </section>
</template>

<style src="../assets/base.css"></style>

<style scoped>
.eventos-page {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
  color: #2c3e50;
}

.page-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  margin-bottom: 2rem;
}
.page-subtitle { margin: 0; color: #555; line-height: 1.6; }
.heading-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.btn-proponer {
  padding: 0.65rem 1.2rem; background: #025497; color: white; border-radius: 0.4rem;
  font-weight: 700; font-size: 0.9rem; text-decoration: none;
}
.btn-proponer:hover { background: #013e70; }
.btn-admin {
  padding: 0.65rem 1.2rem; background: #e3e8eb; color: #2c3e50; border: 1px solid #ccc;
  border-radius: 0.4rem; font-weight: 700; font-size: 0.9rem; text-decoration: none;
}
.btn-admin:hover { background: #d5dde2; }

.eyebrow {
  margin: 0 0 0.5rem;
  color: #025497;
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.page-heading h1 {
  margin: 0 0 0.5rem;
  color: #1a1a1a;
  font-size: 2.25rem;
}

.page-heading > p:last-child,
.description {
  color: #555;
  line-height: 1.6;
}

.status-message {
  padding: 1.5rem;
  border-radius: 0.75rem;
  background: #f4f7f9;
}

.error-message {
  color: #8b1e1e;
}

.error-message button {
  padding: 0.6rem 1rem;
  border: 0;
  border-radius: 0.4rem;
  background: #025497;
  color: white;
  cursor: pointer;
}

.places-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.place-card {
  padding: 1.5rem;
  border: 1px solid #e3e8eb;
  border-radius: 0.75rem;
  background: white;
  box-shadow: 0 4px 16px rgb(20 50 70 / 6%);
}

.event-tag {
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  background: #e1f5f2;
  color: #176f67;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: capitalize;
}

.card-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.card-heading h2 {
  margin: 0;
  color: #1a1a1a;
  font-size: 1.25rem;
}

.place-tag {
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.lugar-categorias {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 0.5rem;
}

.cat-badge {
  background: #e9ecef;
  color: #495057;
  font-size: 0.7rem;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.description {
  margin: 0.5rem 0 1rem;
}

.logistics {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 1.5rem;
  margin: 0 0 1rem 0;
  font-size: 0.875rem;
}

.logistics dt {
  color: #687780;
}

.logistics dd {
  margin: 0.2rem 0 0;
  font-weight: 600;
}

/* Añade esto a tus estilos existentes */
.btn-buscar {
  padding: 0 1.5rem;
  background: #025497;
  color: white;
  border: none;
  border-radius: 0.4rem;
  font-weight: bold;
  cursor: pointer;
}

.btn-filtros {
  padding: 0 1.2rem;
  background: #e3e8eb;
  color: #2c3e50;
  border: 1px solid #ccc;
  border-radius: 0.4rem;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.filtros-panel {
  margin-top: 0.5rem;
  padding-top: 1rem;
  border-top: 1px solid #dce4e8;
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
  align-items: center;
  animation: fadeIn 0.2s ease-in-out;
}

.filtro-grupo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.95rem;
  color: #2c3e50;
}

.filtro-grupo select {
  padding: 0.4rem 0.8rem;
  border-radius: 0.4rem;
  border: 1px solid #ccc;
  font-size: 0.95rem;
  outline: none;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-5px); }
  to { opacity: 1; transform: translateY(0); }
}

.recomendados-section {
  margin-bottom: 2.25rem;
  padding: 1.5rem;
  border: 1px solid #d5e8e4;
  border-radius: 1rem;
  background: linear-gradient(135deg, #f4fbf9 0%, #eef5fb 100%);
}

.recomendados-header h2 {
  margin: 0 0 1rem;
  color: #172c39;
  font-size: 1.4rem;
}

.recomendados-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.rec-card {
  display: flex;
  flex-direction: column;
  padding: 1.15rem;
  border: 1px solid #e1eaee;
  border-radius: 0.75rem;
  background: #fff;
  box-shadow: 0 4px 12px rgb(20 50 70 / 5%);
}

.rec-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.6rem;
}

.afinidad-badge {
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: #e6f4eb;
  color: #1f5c41;
  font-size: 0.75rem;
  font-weight: 700;
}

.rec-card h3 {
  margin: 0 0 0.5rem;
  font-size: 1.05rem;
  color: #1a1a1a;
}

.rec-meta {
  margin: 0 0 0.35rem;
  color: #556670;
  font-size: 0.85rem;
}

.rec-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-top: auto;
  padding-top: 0.65rem;
}

.rec-rating {
  color: #a45b0a;
  font-size: 0.85rem;
  font-weight: 700;
}

.rec-link,
.event-detail-link {
  color: #025497;
  font-size: 0.88rem;
  font-weight: 700;
  text-decoration: none;
}

.rec-link:hover,
.event-detail-link:hover {
  text-decoration: underline;
}

.event-title-link {
  color: inherit;
  text-decoration: none;
}

.event-title-link:hover {
  color: #025497;
}

.event-detail-link {
  display: inline-block;
  margin-bottom: 0.75rem;
}

.afinidad-badge.badge-proximo {
  background: #e6f0fb;
  color: #025497;
}

.btn-filtros:hover {
  background: #d5dde2;
  color: #172c39;
}

.btn-limpiar {
  padding: 0 1rem;
  background: #fff3f1;
  color: #8b1e1e;
  border: 1px solid #f0c2bc;
  border-radius: 0.4rem;
  font-weight: 700;
  cursor: pointer;
}

.btn-limpiar:hover {
  background: #fde2de;
}

.card-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
}

.estado-pasado-tag {
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  background: #eceff1;
  color: #546e7a;
  font-size: 0.75rem;
  font-weight: 700;
}

.place-card.evento-pasado {
  opacity: 0.85;
  background: #fafbfc;
}

</style>