<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useEventosStore, type PeriodoEvento, type TipoEvento } from '@/stores/eventos'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import BotonFavorito from '@/components/BotonFavorito.vue'
import { favoritoDeEvento } from '@/stores/favoritos'
import ValoracionResumen from '@/components/ValoracionResumen.vue'
import CustomSelect, { type OpcionSelect } from '@/components/CustomSelect.vue'
import { RouterLink } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'
import { useLugaresStore } from '@/stores/lugares'
import api from '@/api'

const OPCIONES_PERIODO: { value: PeriodoEvento; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'proximos', label: 'Próximos' },
  { value: 'pasados', label: 'Pasados' },
]

const OPCIONES_TIPO: { value: TipoEvento | ''; label: string }[] = [
  { value: '', label: 'Todos los tipos' },
  { value: 'festividad', label: 'Festividad' },
  { value: 'actividad cultural', label: 'Actividad cultural' },
  { value: 'evento local', label: 'Evento local' },
  { value: 'evento deportivo', label: 'Evento deportivo' },
  { value: 'gastronomía', label: 'Gastronomía' },
]

const OPCIONES_ORDEN: OpcionSelect[] = [
  { value: '', label: 'Fecha (Por defecto)' },
  { value: 'valoracion', label: 'Mayor valoración ★' },
  { value: 'resenas', label: 'Más comentados' },
]

const usuarioStore = useUsuarioStore()
const eventosStore = useEventosStore()
const lugaresStore = useLugaresStore()

const lugarNombresCache = ref(new Map<string, string>())
const lugarPorEventoReactivo = ref<Record<string, string>>({})

const textoBusqueda = ref('')
const mostrarFiltros = ref(false)
const ordenSeleccionado = ref('')
const tipoSeleccionado = ref<TipoEvento | ''>('')
const periodoSeleccionado = ref<PeriodoEvento>('todos')

let debounceTimer: ReturnType<typeof setTimeout> | null = null

const cantidadFiltrosPanel = computed(() => {
  let total = 0
  if (periodoSeleccionado.value !== 'todos') total++
  if (tipoSeleccionado.value) total++
  if (ordenSeleccionado.value) total++
  return total
})

const hayFiltrosActivos = computed(
  () => textoBusqueda.value.trim() !== '' || cantidadFiltrosPanel.value > 0,
)

const chipsActivos = computed(() => {
  const chips: { key: string; label: string; quitar: () => void }[] = []
  if (periodoSeleccionado.value !== 'todos') {
    const opt = OPCIONES_PERIODO.find((o) => o.value === periodoSeleccionado.value)
    if (opt) {
      chips.push({
        key: 'periodo',
        label: `Cuándo: ${opt.label}`,
        quitar: () => {
          periodoSeleccionado.value = 'todos'
          buscar()
        },
      })
    }
  }
  if (tipoSeleccionado.value) {
    const opt = OPCIONES_TIPO.find((o) => o.value === tipoSeleccionado.value)
    if (opt) {
      chips.push({
        key: 'tipo',
        label: opt.label,
        quitar: () => {
          tipoSeleccionado.value = ''
          buscar()
        },
      })
    }
  }
  if (ordenSeleccionado.value) {
    const opt = OPCIONES_ORDEN.find((o) => o.value === ordenSeleccionado.value)
    if (opt) {
      chips.push({
        key: 'orden',
        label: `Orden: ${opt.label}`,
        quitar: () => {
          ordenSeleccionado.value = ''
          buscar()
        },
      })
    }
  }
  return chips
})

const buscar = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  eventosStore.obtenerEventos(
    textoBusqueda.value.trim(),
    ordenSeleccionado.value,
    tipoSeleccionado.value,
    periodoSeleccionado.value,
  )
}

function seleccionarPeriodo(p: PeriodoEvento) {
  periodoSeleccionado.value = p
  buscar()
}

function seleccionarTipo(t: TipoEvento | '') {
  tipoSeleccionado.value = tipoSeleccionado.value === t ? '' : t
  buscar()
}

watch(textoBusqueda, () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    buscar()
  }, 300)
})

const limpiarFiltros = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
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

function partesFecha(fecha: string) {
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return null
  const formato = (opciones: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: 'UTC' }).format(d)
  return { dia: formato({ day: '2-digit' }), mes: formato({ month: 'short', year: 'numeric' }) }
}

function nombreLugar(
  lugar: string | { _id: string; nombre: string } | null | undefined,
): string | null {
  if (typeof lugar === 'object' && lugar !== null) return lugar.nombre
  if (typeof lugar === 'string' && lugar) {
    const desdeStore = lugaresStore.lugares.find((l) => l._id === lugar)
    if (desdeStore) return desdeStore.nombre
    return lugarNombresCache.value.get(lugar) ?? null
  }
  return null
}

async function resolverIdsLugar(ids: string[]) {
  const pendientes = [...new Set(ids)].filter(
    (id) => !lugaresStore.lugares.some((l) => l._id === id) && !lugarNombresCache.value.has(id),
  )
  if (pendientes.length === 0) return
  await Promise.all(
    pendientes.map(async (id) => {
      try {
        const res = await api.get<{ nombre: string }>(`/lugares/${id}`)
        if (res.data?.nombre) lugarNombresCache.value.set(id, res.data.nombre)
      } catch {
        // Si el lugar no existe o hay error, se mostrará '—'
      }
    }),
  )
}

async function completarLugaresAusentes(eventIds: string[]) {
  const pendientes = [...new Set(eventIds)].filter((id) => !(id in lugarPorEventoReactivo.value))
  if (pendientes.length === 0) return
  await Promise.all(
    pendientes.map(async (id) => {
      try {
        const res = await api.get<{
          lugarReferencia?: { _id: string; nombre: string } | string | null
        }>(`/eventos/${id}`)
        const ref = res.data?.lugarReferencia
        if (typeof ref === 'object' && ref !== null && ref.nombre) {
          lugarPorEventoReactivo.value = { ...lugarPorEventoReactivo.value, [id]: ref.nombre }
        }
      } catch {
        // lugar no encontrado o error de red — se mantiene '—'
      }
    }),
  )
}

onMounted(() => eventosStore.obtenerEventos())

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})

watch(
  () => eventosStore.eventos,
  (eventos) => {
    const idsString = eventos
      .map((e) => e.lugarReferencia)
      .filter((l): l is string => typeof l === 'string' && Boolean(l))
    if (idsString.length > 0) resolverIdsLugar(idsString)

    const idsNulos = eventos.filter((e) => !e.lugarReferencia).map((e) => e._id)
    if (idsNulos.length > 0) completarLugaresAusentes(idsNulos)
  },
  { deep: false },
)

interface EventoRecomendado {
  _id: string
  titulo: string
  tipo?: string
  fechaInicio: string
  fechaFin: string
  imagenes?: string[]
  lugarReferencia?: { _id: string; nombre: string } | string | null
  afinidad: number
  promedioValoracion?: number
}

const imagenesFallidas = ref<Record<string, boolean>>({})

function imagenPrincipal(imagenes?: string[]) {
  if (!imagenes?.length) return null
  return imagenes.find((url) => url.trim() && !imagenesFallidas.value[url]) ?? null
}

function marcarImagenFallida(url: string) {
  imagenesFallidas.value = { ...imagenesFallidas.value, [url]: true }
}

const recomendados = ref<EventoRecomendado[]>([])

async function cargarRecomendados() {
  if (!usuarioStore.usuario) {
    recomendados.value = []
    return
  }

  try {
    const res = await api.get<EventoRecomendado[]>('/eventos/recomendados')
    recomendados.value = Array.isArray(res.data) ? res.data : []
    const idsString = recomendados.value
      .map((r) => r.lugarReferencia)
      .filter((l): l is string => typeof l === 'string' && Boolean(l))
    if (idsString.length > 0) resolverIdsLugar(idsString)
    const idsNulos = recomendados.value.filter((r) => !r.lugarReferencia).map((r) => r._id)
    if (idsNulos.length > 0) completarLugaresAusentes(idsNulos)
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
          <RouterLink
            v-if="imagenPrincipal(rec.imagenes)"
            :to="`/eventos/${rec._id}`"
            class="card-media rec-media"
          >
            <img
              :src="imagenPrincipal(rec.imagenes)!"
              :alt="rec.titulo"
              loading="lazy"
              @error="marcarImagenFallida(imagenPrincipal(rec.imagenes)!)"
            />
          </RouterLink>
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
          <p class="rec-meta">
            📍 {{ nombreLugar(rec.lugarReferencia) ?? lugarPorEventoReactivo[rec._id] ?? '—' }}
          </p>

          <div class="rec-footer">
            <span v-if="rec.promedioValoracion" class="rec-rating">
              ★ {{ rec.promedioValoracion.toFixed(1) }}
            </span>
            <RouterLink :to="`/eventos/${rec._id}`" class="rec-link"> Ver detalles → </RouterLink>
          </div>
        </li>
      </ul>
    </section>

    <!-- BUSCADOR Y FILTROS -->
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
          :class="{ 'con-activos': cantidadFiltrosPanel > 0 }"
          :aria-expanded="mostrarFiltros"
          @click="mostrarFiltros = !mostrarFiltros"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          <span>Filtros</span>
          <span v-if="cantidadFiltrosPanel > 0" class="filtros-badge">
            {{ cantidadFiltrosPanel }}
          </span>
          <svg
            class="icono-flecha"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.3"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      <!-- CHIPS DE FILTROS ACTIVOS -->
      <div v-if="!mostrarFiltros && chipsActivos.length > 0" class="filtros-activos-bar">
        <button
          v-for="chip in chipsActivos"
          :key="chip.key"
          type="button"
          class="active-filter-chip"
          @click="chip.quitar"
        >
          <span>{{ chip.label }}</span>
          <span class="active-chip-x" aria-hidden="true">✕</span>
        </button>
      </div>

      <!-- PANEL DESPLEGABLE MODERNO -->
      <Transition name="panel-reveal">
        <div v-if="mostrarFiltros" class="filtros-panel">
          <div class="filtros-secciones">
            <!-- Cuándo -->
            <div class="filtro-bloque">
              <span class="filtro-titulo">Cuándo</span>
              <div class="chips-row" role="group" aria-label="Filtrar por periodo">
                <button
                  v-for="p in OPCIONES_PERIODO"
                  :key="p.value"
                  type="button"
                  class="filter-chip"
                  :class="{ activo: periodoSeleccionado === p.value }"
                  :aria-pressed="periodoSeleccionado === p.value"
                  @click="seleccionarPeriodo(p.value)"
                >
                  {{ p.label }}
                </button>
              </div>
            </div>

            <!-- Tipo -->
            <div class="filtro-bloque filtro-bloque--ancho">
              <span class="filtro-titulo">Tipo de evento</span>
              <div class="chips-row" role="group" aria-label="Filtrar por tipo de evento">
                <button
                  v-for="t in OPCIONES_TIPO"
                  :key="t.value"
                  type="button"
                  class="filter-chip"
                  :class="{ activo: tipoSeleccionado === t.value }"
                  :aria-pressed="tipoSeleccionado === t.value"
                  @click="seleccionarTipo(t.value)"
                >
                  {{ t.label }}
                </button>
              </div>
            </div>
          </div>

          <div class="filtros-footer-row">
            <div class="filtros-footer-left">
              <div class="filtro-orden">
                <span class="filtro-titulo">Ordenar por</span>
                <CustomSelect
                  id="filtro-orden"
                  v-model="ordenSeleccionado"
                  :options="OPCIONES_ORDEN"
                  aria-label="Ordenar eventos por"
                  @change="buscar"
                />
              </div>
            </div>

            <button
              v-if="hayFiltrosActivos"
              type="button"
              class="btn-restablecer-panel"
              @click="limpiarFiltros"
            >
              Restablecer todo
            </button>
          </div>
        </div>
      </Transition>
    </div>
    <!-- FIN DEL BUSCADOR -->

    <!-- BARRA DE RESUMEN Y LIMPIAR FILTROS -->
    <div v-if="!eventosStore.cargando && !eventosStore.error" class="resultados-bar">
      <p class="resultados-count">
        {{ eventosStore.eventos.length }}
        {{ eventosStore.eventos.length === 1 ? 'evento encontrado' : 'eventos encontrados' }}
      </p>

      <button v-if="hayFiltrosActivos" type="button" class="btn-limpiar" @click="limpiarFiltros">
        ✕ Limpiar filtros
      </button>
    </div>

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

    <div v-else-if="eventosStore.eventos.length === 0" class="status-message empty-state">
      <p>No se encontraron eventos con esos filtros.</p>
      <button v-if="hayFiltrosActivos" type="button" class="btn-limpiar" @click="limpiarFiltros">
        Ver todos los eventos
      </button>
    </div>

    <ul v-else class="places-grid">
      <li
        v-for="(evento, indice) in eventosStore.eventos"
        :key="evento._id"
        class="place-card"
        :class="{ 'evento-pasado': esEventoPasado(evento.fechaFin) }"
        :style="{ '--i': Math.min(indice, 8) }"
      >
        <div
          class="card-cover cover-evento"
          :class="{ 'con-imagen': Boolean(imagenPrincipal(evento.imagenes)) }"
          aria-hidden="true"
        >
          <img
            v-if="imagenPrincipal(evento.imagenes)"
            :src="imagenPrincipal(evento.imagenes)!"
            alt=""
            loading="lazy"
            @error="marcarImagenFallida(imagenPrincipal(evento.imagenes)!)"
          />
          <span v-else class="contour" />
          <span v-if="partesFecha(evento.fechaInicio)" class="cover-fecha">
            <span class="cover-dia">{{ partesFecha(evento.fechaInicio)!.dia }}</span>
            <span class="cover-mes">{{ partesFecha(evento.fechaInicio)!.mes }}</span>
          </span>
        </div>
        <BotonFavorito
          class="card-fav"
          :item="{
            ...favoritoDeEvento(evento),
            lugarNombre:
              nombreLugar(evento.lugarReferencia) ??
              lugarPorEventoReactivo[evento._id] ??
              undefined,
          }"
        />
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
              <dd>
                {{
                  nombreLugar(evento.lugarReferencia) ?? lugarPorEventoReactivo[evento._id] ?? '—'
                }}
              </dd>
            </div>
          </dl>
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
  position: relative;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
  padding: 0 1.25rem 0.9rem;
  background:
    radial-gradient(ellipse at 90% 0%, rgb(226 89 43 / 32%), transparent 60%),
    linear-gradient(150deg, var(--color-primary), var(--color-night));
  color: rgb(255 255 255 / 9%);
}

.cover-evento img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--transition-slow);
}

.place-card:hover .cover-evento img {
  transform: scale(1.04);
}

.cover-evento.con-imagen::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(
    to top,
    rgb(12 26 33 / 82%) 0%,
    rgb(12 26 33 / 28%) 55%,
    rgb(12 26 33 / 22%) 100%
  );
}

.cover-fecha {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  color: #ffffff;
  text-shadow: 0 2px 10px rgb(0 0 0 / 35%);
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