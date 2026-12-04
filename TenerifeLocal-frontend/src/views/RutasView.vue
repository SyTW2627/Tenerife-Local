<script setup lang="ts">
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useRutasStore, type Ruta, type TipoActividadRuta } from '@/stores/rutas'

type EstadoRuta = 'en-curso' | 'proxima' | 'pasada'
type FiltroRutas = 'todas' | 'proximas' | 'pasadas'

const rutasStore = useRutasStore()
const filtro = ref<FiltroRutas>('todas')

const ETIQUETAS_ESTADO: Record<EstadoRuta, string> = {
  'en-curso': 'En curso',
  proxima: 'Próxima',
  pasada: 'Finalizada',
}

const TIPOS_PARADA: Record<TipoActividadRuta, { singular: string; plural: string }> = {
  lugar: { singular: 'lugar', plural: 'lugares' },
  comida: { singular: 'comida', plural: 'comidas' },
  evento: { singular: 'evento', plural: 'eventos' },
}

const MAX_ETIQUETAS = 3

/** Fecha en formato AAAA-MM-DD; las rutas se guardan en UTC a mediodía. */
function diaUtc(fecha: string) {
  return new Date(fecha).toISOString().slice(0, 10)
}

function hoyLocal() {
  const ahora = new Date()
  const mes = String(ahora.getMonth() + 1).padStart(2, '0')
  const dia = String(ahora.getDate()).padStart(2, '0')
  return `${ahora.getFullYear()}-${mes}-${dia}`
}

function estadoRuta(ruta: Ruta): EstadoRuta {
  const hoy = hoyLocal()
  if (diaUtc(ruta.fechaFin) < hoy) return 'pasada'
  if (diaUtc(ruta.fechaInicio) > hoy) return 'proxima'
  return 'en-curso'
}

function formatearFecha(fecha: string, conAnio = true) {
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    ...(conAnio ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(new Date(fecha))
}

function rangoFechas(ruta: Ruta) {
  if (diaUtc(ruta.fechaInicio) === diaUtc(ruta.fechaFin)) return formatearFecha(ruta.fechaInicio)
  const mismoAnio = ruta.fechaInicio.slice(0, 4) === ruta.fechaFin.slice(0, 4)
  return `${formatearFecha(ruta.fechaInicio, !mismoAnio)} – ${formatearFecha(ruta.fechaFin)}`
}

function contarParadas(ruta: Pick<Ruta, 'dias'>) {
  return ruta.dias.reduce((total, dia) => total + (dia.actividades?.length ?? 0), 0)
}

function desglosePorTipo(ruta: Ruta) {
  const cuenta: Record<string, number> = {}
  for (const dia of ruta.dias) {
    for (const actividad of dia.actividades ?? []) {
      cuenta[actividad.tipo] = (cuenta[actividad.tipo] ?? 0) + 1
    }
  }
  return (Object.keys(TIPOS_PARADA) as TipoActividadRuta[])
    .filter((tipo) => cuenta[tipo])
    .map((tipo) => {
      const total = cuenta[tipo]!
      const nombres = TIPOS_PARADA[tipo]
      return { tipo, total, etiqueta: total === 1 ? nombres.singular : nombres.plural }
    })
}

function zonasRuta(ruta: Ruta) {
  return [...new Set(ruta.dias.map((dia) => dia.zona?.trim()).filter((z): z is string => !!z))]
}

function gustosRuta(ruta: Ruta) {
  return ruta.gustosAplicados ?? []
}

function plural(total: number, singular: string, pluralTexto: string) {
  return `${total} ${total === 1 ? singular : pluralTexto}`
}

/** Próximas y en curso primero (la más cercana arriba); después las pasadas, la más reciente arriba. */
const rutasOrdenadas = computed(() =>
  rutasStore.rutas
    .map((ruta) => ({ ruta, estado: estadoRuta(ruta) }))
    .sort((a, b) => {
      const aPasada = a.estado === 'pasada'
      const bPasada = b.estado === 'pasada'
      if (aPasada !== bPasada) return aPasada ? 1 : -1
      const diferencia = a.ruta.fechaInicio.localeCompare(b.ruta.fechaInicio)
      return aPasada ? -diferencia : diferencia
    }),
)

const totales = computed(() => ({
  todas: rutasOrdenadas.value.length,
  proximas: rutasOrdenadas.value.filter((r) => r.estado !== 'pasada').length,
  pasadas: rutasOrdenadas.value.filter((r) => r.estado === 'pasada').length,
}))

const resumen = computed(() => ({
  dias: rutasStore.rutas.reduce((total, ruta) => total + ruta.dias.length, 0),
  paradas: rutasStore.rutas.reduce((total, ruta) => total + contarParadas(ruta), 0),
}))

const rutasVisibles = computed(() => {
  if (filtro.value === 'proximas') return rutasOrdenadas.value.filter((r) => r.estado !== 'pasada')
  if (filtro.value === 'pasadas') return rutasOrdenadas.value.filter((r) => r.estado === 'pasada')
  return rutasOrdenadas.value
})

const FILTROS: { valor: FiltroRutas; etiqueta: string }[] = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'proximas', etiqueta: 'Próximas' },
  { valor: 'pasadas', etiqueta: 'Pasadas' },
]

const mensajeFiltroVacio = computed(() =>
  filtro.value === 'proximas'
    ? 'No tienes ninguna ruta próxima. ¿Planificamos la siguiente escapada?'
    : 'Aún no has completado ninguna ruta.',
)

onMounted(() => rutasStore.obtenerRutas())
</script>

<template>
  <section class="rutas-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">
          <span class="section-index" aria-hidden="true">Viajes</span> Tus próximos viajes
        </p>
        <h1>Mis <em>rutas</em></h1>
        <p class="page-subtitle">
          Itinerarios día a día creados con tus gustos: lugares, comidas y eventos en orden.
        </p>
      </div>
      <RouterLink class="btn btn-primary primary-link" :to="{ name: 'Crear ruta' }">
        Generar una ruta <span aria-hidden="true">→</span>
      </RouterLink>
    </header>

    <SkeletonLoader
      v-if="rutasStore.cargando"
      variant="cards"
      :count="3"
      label="Cargando tus rutas..."
    />

    <div v-else-if="rutasStore.error" class="state-card state-error" role="alert">
      <span class="state-icon" aria-hidden="true">!</span>
      <div class="state-body">
        <h2>No hemos podido cargar tus rutas</h2>
        <p>{{ rutasStore.error }}</p>
        <div class="state-actions">
          <button type="button" class="btn btn-primary" @click="rutasStore.obtenerRutas()">
            Intentar de nuevo
          </button>
        </div>
      </div>
    </div>

    <div v-else-if="rutasStore.rutas.length === 0" class="state-card state-empty">
      <span class="contour" aria-hidden="true" />
      <div class="state-body">
        <p class="eyebrow">Empieza a planificar</p>
        <h2>Todavía no tienes rutas guardadas.</h2>
        <p>
          Elige las fechas de tu viaje y te proponemos un itinerario personalizado con paradas
          ordenadas por horas. Se guardará aquí para consultarlo cuando quieras.
        </p>
        <ol class="empty-steps">
          <li><span aria-hidden="true">1</span> Indica las fechas</li>
          <li><span aria-hidden="true">2</span> Generamos tu itinerario</li>
          <li><span aria-hidden="true">3</span> Consúltalo día a día</li>
        </ol>
        <div class="state-actions">
          <RouterLink class="btn btn-primary" :to="{ name: 'Crear ruta' }">
            Crear mi primera ruta <span aria-hidden="true">→</span>
          </RouterLink>
          <RouterLink class="btn btn-secondary" to="/lugares">Explorar lugares</RouterLink>
        </div>
      </div>
    </div>

    <template v-else>
      <div class="toolbar">
        <p class="resumen" aria-live="polite">
          <strong>{{ plural(totales.todas, 'ruta guardada', 'rutas guardadas') }}</strong>
          <span aria-hidden="true"> · </span>{{ plural(resumen.dias, 'día', 'días') }}
          <span aria-hidden="true"> · </span>{{ plural(resumen.paradas, 'parada', 'paradas') }}
        </p>
        <div class="filtros" role="group" aria-label="Filtrar rutas">
          <button
            v-for="opcion in FILTROS"
            :key="opcion.valor"
            type="button"
            class="filtro"
            :class="{ activo: filtro === opcion.valor }"
            :aria-pressed="filtro === opcion.valor"
            @click="filtro = opcion.valor"
          >
            {{ opcion.etiqueta }}
            <span class="filtro-count">{{ totales[opcion.valor] }}</span>
          </button>
        </div>
      </div>

      <div v-if="rutasVisibles.length === 0" class="state-card state-filtro">
        <div class="state-body">
          <p>{{ mensajeFiltroVacio }}</p>
          <div class="state-actions">
            <RouterLink
              v-if="filtro === 'proximas'"
              class="btn btn-primary"
              :to="{ name: 'Crear ruta' }"
            >
              Generar una ruta <span aria-hidden="true">→</span>
            </RouterLink>
            <button type="button" class="btn btn-secondary" @click="filtro = 'todas'">
              Ver todas las rutas
            </button>
          </div>
        </div>
      </div>

      <ul v-else class="route-list">
        <li
          v-for="({ ruta, estado }, indice) in rutasVisibles"
          :key="ruta._id"
          class="route-card"
          :class="`route-${estado}`"
          :style="{ '--i': Math.min(indice, 8) }"
        >
          <RouterLink :to="{ name: 'Detalle ruta', params: { id: ruta._id } }">
            <span class="route-cover">
              <span class="contour" aria-hidden="true" />
              <span class="route-status" :class="`status-${estado}`">
                {{ ETIQUETAS_ESTADO[estado] }}
              </span>
              <span class="route-cover-duracion" aria-hidden="true">
                <span class="route-cover-dias">{{ ruta.dias.length }}</span>
                <span class="route-cover-label">{{ ruta.dias.length === 1 ? 'día' : 'días' }}</span>
              </span>
            </span>

            <div class="route-body">
              <h2 class="route-title">{{ ruta.titulo }}</h2>
              <p class="route-dates">
                <span aria-hidden="true">📅</span>
                <time :datetime="diaUtc(ruta.fechaInicio)">{{ rangoFechas(ruta) }}</time>
              </p>

              <span v-if="desglosePorTipo(ruta).length" class="route-breakdown">
                <span
                  v-for="item in desglosePorTipo(ruta)"
                  :key="item.tipo"
                  class="breakdown-chip"
                  :class="`chip-${item.tipo}`"
                >
                  {{ item.total }} {{ item.etiqueta }}
                </span>
              </span>

              <span v-if="zonasRuta(ruta).length || gustosRuta(ruta).length" class="route-tags">
                <span v-for="zona in zonasRuta(ruta)" :key="`zona-${zona}`" class="tag tag-zona">
                  <span aria-hidden="true">🗺️</span> {{ zona }}
                </span>
                <span
                  v-for="gusto in gustosRuta(ruta).slice(0, MAX_ETIQUETAS)"
                  :key="`gusto-${gusto}`"
                  class="tag"
                >
                  {{ gusto }}
                </span>
                <span v-if="gustosRuta(ruta).length > MAX_ETIQUETAS" class="tag tag-more">
                  +{{ gustosRuta(ruta).length - MAX_ETIQUETAS }}
                </span>
              </span>
            </div>

            <span class="route-footer">
              <span class="route-days">{{ plural(contarParadas(ruta), 'parada', 'paradas') }}</span>
              <span class="route-open">Ver itinerario <span aria-hidden="true">→</span></span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.rutas-page {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: clamp(2.5rem, 6vw, 4rem) var(--page-gutter) 3rem;
  color: var(--color-text);
}

/* ---------- Cabecera ---------- */
.page-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1.25rem 2rem;
  margin-bottom: clamp(1.5rem, 3.5vw, 2rem);
  padding-bottom: clamp(1.5rem, 3vw, 2rem);
  border-bottom: 1px solid var(--color-border);
}

.page-heading h1 {
  margin: 0 0 0.75rem;
  font-size: clamp(3rem, 8vw, 5.25rem);
  font-weight: 500;
  line-height: 0.95;
  letter-spacing: -0.04em;
}

.page-heading h1 em {
  color: var(--color-primary);
}

.page-subtitle {
  max-width: 48ch;
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-lg);
}

/* ---------- Barra de resumen y filtros ---------- */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  margin-bottom: 1.25rem;
}

.resumen {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.resumen strong {
  color: var(--color-ink);
}

.filtros {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
}

.filtro {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 36px;
  padding: 0.35rem 0.9rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.filtro:hover {
  color: var(--color-primary);
}

.filtro.activo {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.filtro-count {
  min-width: 1.4rem;
  padding: 0 0.35rem;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font-size: var(--text-xs);
  text-align: center;
}

.filtro.activo .filtro-count {
  background: rgb(255 255 255 / 22%);
  color: var(--color-on-primary);
}

/* ---------- Tarjetas ---------- */
.route-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.route-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  transition:
    transform var(--transition-base),
    box-shadow var(--transition-base),
    border-color var(--transition-base);
  animation: fade-up 420ms var(--ease-out) both;
  animation-delay: calc(var(--i, 0) * 45ms);
}

.route-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
  transform: translateY(-4px);
}

.route-card:focus-within {
  box-shadow: var(--shadow-md), var(--focus-ring);
}

.route-card a {
  display: flex;
  flex-direction: column;
  height: 100%;
  color: inherit;
  text-decoration: none;
}

.route-card a:focus-visible {
  box-shadow: none;
}

/* Portada: número de días en serif sobre tinta atlántica con curvas de nivel */
.route-cover {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
  height: 128px;
  padding: 0.9rem 1.4rem;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(ellipse at 90% 0%, rgb(226 89 43 / 32%), transparent 60%),
    linear-gradient(150deg, var(--color-primary), var(--color-night));
  color: rgb(255 255 255 / 9%);
}

.route-pasada .route-cover {
  background:
    radial-gradient(ellipse at 90% 0%, rgb(226 89 43 / 14%), transparent 60%),
    linear-gradient(150deg, #3d5560, var(--color-night));
}

.route-cover .contour {
  inset: -60% -20% -40% -20%;
  z-index: -1;
  transition: transform 900ms var(--ease-out);
}

.route-card:hover .route-cover .contour {
  transform: scale(1.08) rotate(-2deg);
}

.route-status {
  padding: 0.2rem 0.65rem;
  border-radius: var(--radius-pill);
  background: rgb(255 255 255 / 92%);
  color: var(--color-ink);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.04em;
}

.status-en-curso {
  background: var(--color-success-bg);
  color: var(--color-success);
}

.status-proxima {
  color: var(--color-primary-active);
}

.status-pasada {
  background: rgb(255 255 255 / 18%);
  color: #ffffff;
}

.route-cover-duracion {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
}

.route-cover-dias {
  color: #ffffff;
  font-family: var(--font-display);
  font-size: 3.4rem;
  line-height: 0.9;
  letter-spacing: -0.04em;
}

.route-cover-label {
  color: rgb(255 255 255 / 85%);
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-style: italic;
}

.route-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.2rem 1.4rem 1rem;
}

.route-title {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  font-size: 1.45rem;
  font-weight: 600;
  line-height: 1.15;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.route-dates {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.route-breakdown,
.route-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.breakdown-chip,
.tag {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  max-width: 100%;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.chip-lugar {
  background: var(--color-stop-lugar-bg);
  color: var(--color-stop-lugar);
}

.chip-comida {
  background: var(--color-stop-comida-bg);
  color: var(--color-stop-comida);
}

.chip-evento {
  background: var(--color-stop-evento-bg);
  color: var(--color-stop-evento);
}

.tag {
  border: 1px solid var(--color-border);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font-weight: 600;
}

.tag-zona {
  border-color: var(--color-accent-light);
  background: var(--color-accent-soft);
  color: var(--color-tag-must);
}

.tag-more {
  color: var(--color-muted);
}

.route-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin: auto 1.4rem 0;
  padding: 0.9rem 0 1.2rem;
  border-top: 1px dashed var(--color-border-strong);
  font-size: var(--text-sm);
}

.route-days {
  color: var(--color-subtle);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.route-open {
  color: var(--color-primary);
  font-weight: 700;
  white-space: nowrap;
}

.route-open span {
  display: inline-block;
  transition: transform var(--transition-base);
}

.route-card:hover .route-open span {
  transform: translateX(4px);
}

/* ---------- Estados: vacío, error y filtro sin resultados ---------- */
.state-card {
  position: relative;
  display: flex;
  gap: 1rem;
  padding: clamp(1.5rem, 4vw, 2.5rem);
  overflow: hidden;
  isolation: isolate;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  color: var(--color-muted);
}

.state-card .contour {
  inset: -30% -40% -30% 45%;
  z-index: -1;
  color: var(--color-primary-soft);
}

.state-body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  max-width: 60ch;
}

.state-body h2 {
  margin: 0;
  font-size: var(--text-2xl);
}

.state-body p {
  margin: 0;
}

.state-body .eyebrow {
  margin: 0;
}

.state-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.empty-steps {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
  margin: 0.25rem 0 0;
  padding: 0;
  list-style: none;
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 600;
}

.empty-steps li {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.empty-steps li span {
  display: inline-grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;
  background: var(--color-accent-soft);
  color: var(--color-tag-must);
  font-family: var(--font-display);
  font-style: italic;
}

.state-error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

.state-error h2 {
  color: var(--color-error);
  font-size: var(--text-xl);
}

.state-icon {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  background: var(--color-error);
  color: #ffffff;
  font-weight: 800;
}

.state-filtro {
  padding: 1.5rem;
  border-radius: var(--radius-lg);
}

@media (max-width: 560px) {
  .page-heading .primary-link,
  .state-actions .btn {
    width: 100%;
  }

  .state-actions {
    width: 100%;
  }

  .filtros {
    width: 100%;
  }

  .filtro {
    flex: 1;
    justify-content: center;
  }

  .state-card {
    flex-direction: column;
  }
}
</style>
