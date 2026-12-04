<script setup lang="ts">
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import RutaParada from '@/components/RutaParada.vue'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { TIPOS_PARADA } from '@/constants/rutas'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useRutasStore, type DiaRuta } from '@/stores/rutas'

const route = useRoute()
const router = useRouter()
const rutasStore = useRutasStore()
const errorEliminar = ref<string | null>(null)
const confirmandoBorrado = ref(false)
const eliminando = ref(false)

const ruta = computed(() => rutasStore.rutaActual)

const totalParadas = computed(
  () => ruta.value?.dias.reduce((total, dia) => total + dia.actividades.length, 0) ?? 0,
)

function formatearFecha(fecha: string, estilo: 'full' | 'corta' = 'full') {
  return new Intl.DateTimeFormat(
    'es-ES',
    estilo === 'full'
      ? { dateStyle: 'full', timeZone: 'UTC' }
      : { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' },
  ).format(new Date(fecha))
}

function plural(total: number, singular: string, pluralTexto: string) {
  return `${total} ${total === 1 ? singular : pluralTexto}`
}

/** Resumen del día: número de paradas y franja horaria total */
function resumenDia(dia: DiaRuta) {
  const paradas = plural(dia.actividades.length, 'parada', 'paradas')
  const primera = dia.actividades[0]
  const ultima = dia.actividades[dia.actividades.length - 1]
  return primera && ultima ? `${paradas} · ${primera.horaInicio}–${ultima.horaFin}` : paradas
}

function cargar() {
  const id = route.params.id
  // Al navegar a la ficha de una parada cambia params.id: no se debe pedir como ruta
  if (route.name === 'Detalle ruta' && typeof id === 'string') void rutasStore.obtenerRuta(id)
}

watch(() => route.params.id, cargar, { immediate: true })

function pedirConfirmacion() {
  errorEliminar.value = null
  confirmandoBorrado.value = true
}

async function eliminar() {
  const id = route.params.id
  if (typeof id !== 'string' || eliminando.value) return

  eliminando.value = true
  try {
    await rutasStore.eliminarRuta(id)
    confirmandoBorrado.value = false
    await router.push({ name: 'Mis rutas' })
  } catch (e) {
    confirmandoBorrado.value = false
    errorEliminar.value =
      rutasStore.error ?? (e instanceof Error ? e.message : 'No se pudo eliminar la ruta.')
  } finally {
    eliminando.value = false
  }
}
</script>

<template>
  <section class="detail-page">
    <RouterLink :to="{ name: 'Mis rutas' }" class="back-link">← Volver a mis rutas</RouterLink>

    <!-- Solo se muestra el skeleton en la carga inicial; al borrar la ruta sigue visible -->
    <SkeletonLoader
      v-if="rutasStore.cargando && !ruta"
      variant="timeline"
      :count="3"
      label="Cargando ruta..."
    />

    <div v-else-if="!ruta" class="state-card state-error" role="alert">
      <h2>No hemos podido abrir esta ruta</h2>
      <p>{{ rutasStore.error ?? 'La ruta no existe o ya no está disponible.' }}</p>
      <div class="state-actions">
        <button type="button" class="btn btn-primary" @click="cargar">Intentar de nuevo</button>
        <RouterLink :to="{ name: 'Mis rutas' }" class="btn btn-secondary">
          Ver mis rutas
        </RouterLink>
      </div>
    </div>

    <article v-else>
      <header class="detail-heading">
        <div>
          <p class="eyebrow">
            <span class="section-index" aria-hidden="true">Ruta</span> Tu itinerario
          </p>
          <h1>{{ ruta.titulo }}</h1>
          <p class="detail-dates">
            {{ formatearFecha(ruta.fechaInicio) }}
            <template v-if="ruta.fechaInicio !== ruta.fechaFin">
              – {{ formatearFecha(ruta.fechaFin) }}
            </template>
          </p>
          <ul class="route-stats" aria-label="Resumen de la ruta">
            <li>
              <strong>{{ ruta.dias.length }}</strong>
              {{ ruta.dias.length === 1 ? 'día' : 'días' }}
            </li>
            <li>
              <strong>{{ totalParadas }}</strong> {{ totalParadas === 1 ? 'parada' : 'paradas' }}
            </li>
          </ul>
        </div>
        <button
          type="button"
          class="delete-button"
          :disabled="eliminando"
          aria-haspopup="dialog"
          @click="pedirConfirmacion"
        >
          <span aria-hidden="true">🗑</span> Eliminar ruta
        </button>
      </header>

      <p v-if="errorEliminar" class="error" role="alert">{{ errorEliminar }}</p>

      <div class="timeline-toolbar">
        <ul class="stop-legend" aria-label="Tipos de parada">
          <li v-for="(tipo, clave) in TIPOS_PARADA" :key="clave" :class="`stop-chip stop-${clave}`">
            <span aria-hidden="true">{{ tipo.icono }}</span> {{ tipo.etiqueta }}
          </li>
        </ul>
        <p v-if="totalParadas" class="timeline-hint">Pulsa una parada para ver sus detalles.</p>
      </div>

      <nav v-if="ruta.dias.length > 1" class="day-nav" aria-label="Ir a un día">
        <a v-for="dia in ruta.dias" :key="dia.diaNumero" :href="`#dia-${dia.diaNumero}`">
          Día {{ dia.diaNumero }}
          <span class="day-nav-date">{{ formatearFecha(dia.fecha, 'corta') }}</span>
        </a>
      </nav>

      <div v-if="ruta.dias.length" class="days">
        <section
          v-for="dia in ruta.dias"
          :id="`dia-${dia.diaNumero}`"
          :key="dia.diaNumero"
          class="day-card"
          :aria-labelledby="`dia-${dia.diaNumero}-titulo`"
        >
          <header class="day-heading">
            <span class="day-number" aria-hidden="true">{{ dia.diaNumero }}</span>
            <div class="day-heading-text">
              <h2 :id="`dia-${dia.diaNumero}-titulo`">
                Día {{ dia.diaNumero }}
                <span class="day-date">· {{ formatearFecha(dia.fecha) }}</span>
              </h2>
              <p class="day-summary">{{ resumenDia(dia) }}</p>
            </div>
            <span v-if="dia.zona" class="day-zone">
              <span aria-hidden="true">🗺️</span> Zona {{ dia.zona }}
            </span>
          </header>

          <ol v-if="dia.actividades.length" class="timeline">
            <RutaParada
              v-for="(actividad, index) in dia.actividades"
              :key="`${actividad.horaInicio}-${index}`"
              :actividad="actividad"
              :orden="index + 1"
              :siguiente-inicio="dia.actividades[index + 1]?.horaInicio"
            />
          </ol>
          <p v-else class="empty-day">
            No hay actividades planificadas para este día: aprovéchalo para descansar o
            <RouterLink to="/lugares">explorar lugares cercanos</RouterLink>.
          </p>
        </section>
      </div>
      <div v-else class="state-card">
        <p>Esta ruta todavía no tiene días planificados.</p>
        <RouterLink :to="{ name: 'Crear ruta' }" class="btn btn-primary">
          Generar otra ruta <span aria-hidden="true">→</span>
        </RouterLink>
      </div>
    </article>

    <ConfirmDialog
      :open="confirmandoBorrado"
      title="¿Eliminar esta ruta?"
      confirm-label="Eliminar ruta"
      :busy="eliminando"
      @cancel="confirmandoBorrado = false"
      @confirm="eliminar"
    >
      <p>
        Vas a eliminar <strong>{{ ruta?.titulo }}</strong> con
        {{ plural(totalParadas, 'parada', 'paradas') }}.
      </p>
      <p>Esta acción no se puede deshacer.</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.detail-page {
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  padding: 2.5rem var(--page-gutter) 3rem;
  color: var(--color-text);
}

.back-link {
  display: inline-flex;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.back-link:hover {
  color: var(--color-primary);
}

.detail-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin: 1.75rem 0 1.75rem;
  padding-bottom: 1.75rem;
  border-bottom: 1px solid var(--color-border);
}

.detail-heading h1 {
  max-width: 18ch;
  margin: 0 0 0.6rem;
  font-size: clamp(2.4rem, 6vw, 4rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.035em;
}

.detail-dates {
  margin: 0;
  color: var(--color-muted);
}

.detail-dates::first-letter {
  text-transform: uppercase;
}

/* Resumen como cifras editoriales (dato, no botón) */
.route-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 2rem;
  margin: 1.5rem 0 0;
  padding: 0;
  list-style: none;
}

.route-stats li {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.route-stats li + li {
  padding-left: 2rem;
  border-left: 1px solid var(--color-border);
}

.route-stats strong {
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: 2.4rem;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
}

.delete-button {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 44px;
  padding: 0.55rem 1.1rem;
  border: 1px solid var(--color-error-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-error);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

.delete-button:hover:not(:disabled) {
  background: var(--color-error-bg);
}

.delete-button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.stop-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0 0 1.5rem;
  padding: 0;
  list-style: none;
}

/* ---------- Etiquetas por tipo de parada ---------- */
.stop-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.7rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
}

.stop-lugar {
  --stop-color: var(--color-stop-lugar);
  --stop-bg: var(--color-stop-lugar-bg);
}

.stop-comida {
  --stop-color: var(--color-stop-comida);
  --stop-bg: var(--color-stop-comida-bg);
}

.stop-evento {
  --stop-color: var(--color-stop-evento);
  --stop-bg: var(--color-stop-evento-bg);
}

.stop-chip {
  background: var(--stop-bg, var(--color-tag-neutral-bg));
  color: var(--stop-color, var(--color-tag-neutral));
}

/* ---------- Días ---------- */
.day-card {
  margin-bottom: 1.25rem;
  padding: clamp(1.1rem, 3vw, 1.5rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  animation: fade-up 280ms var(--ease-out) both;
}

.day-heading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.day-number {
  display: grid;
  flex: 0 0 auto;
  width: 2.4rem;
  place-items: center;
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: 2.2rem;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
}

.day-heading h2 {
  margin: 0;
  font-size: 1.5rem;
}

.day-date {
  color: var(--color-muted);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: 500;
}

.day-zone {
  margin-left: auto;
  padding: 0.25rem 0.75rem;
  border-radius: var(--radius-pill);
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
  font-size: var(--text-xs);
  font-weight: 700;
}

/* ---------- Línea temporal (las paradas viven en RutaParada.vue) ---------- */
.timeline {
  display: grid;
  gap: 0.85rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 1.25rem;
}

.timeline-toolbar .stop-legend {
  margin: 0;
}

.timeline-hint {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

/* ---------- Navegación entre días ---------- */
.day-nav {
  position: sticky;
  top: calc(var(--header-height) + 0.5rem);
  z-index: 5;
  display: flex;
  gap: 0.5rem;
  margin: 0 0 1.25rem;
  padding: 0.35rem;
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: rgb(255 255 255 / 92%);
  box-shadow: var(--shadow-xs);
  backdrop-filter: blur(6px);
  scrollbar-width: none;
}

.day-nav a {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: baseline;
  gap: 0.4rem;
  min-height: 36px;
  padding: 0.4rem 0.95rem;
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 700;
  white-space: nowrap;
}

.day-nav a:hover {
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
}

.day-nav-date {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 600;
}

.day-card {
  scroll-margin-top: calc(var(--header-height) + 4.5rem);
}

.day-heading-text {
  min-width: 0;
}

.day-summary {
  margin: 0.15rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

/* ---------- Estados ---------- */
.state-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  margin-top: 1.75rem;
  padding: clamp(1.25rem, 4vw, 2rem);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-muted);
}

.state-card h2 {
  margin: 0;
  font-size: var(--text-xl);
}

.state-card p {
  margin: 0;
}

.state-error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

.state-error h2 {
  color: var(--color-error);
}

.state-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.empty-day {
  padding: 1rem;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  color: var(--color-muted);
}

.error {
  margin: 1rem 0;
  padding: 1rem 1.25rem;
  border: 1px solid var(--color-error-border);
  border-radius: var(--radius-md);
  background: var(--color-error-bg);
  color: var(--color-error);
}

@media (max-width: 560px) {
  .day-heading {
    flex-wrap: wrap;
  }

  .day-zone {
    margin-left: 3.15rem;
  }

  .delete-button {
    width: 100%;
    justify-content: center;
  }

  .route-stats li + li {
    padding-left: 1.25rem;
  }
}
</style>
