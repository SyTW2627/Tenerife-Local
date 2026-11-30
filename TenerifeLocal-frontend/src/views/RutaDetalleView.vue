<script setup lang="ts">
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useRutasStore, type TipoActividadRuta } from '@/stores/rutas'

const route = useRoute()
const router = useRouter()
const rutasStore = useRutasStore()
const errorEliminar = ref<string | null>(null)

const TIPOS_PARADA: Record<TipoActividadRuta, { etiqueta: string; icono: string }> = {
  lugar: { etiqueta: 'Lugar', icono: '📍' },
  comida: { etiqueta: 'Comida', icono: '🍽️' },
  evento: { etiqueta: 'Evento', icono: '🎉' },
}

function tipoParada(tipo: string) {
  return TIPOS_PARADA[tipo as TipoActividadRuta] ?? { etiqueta: tipo, icono: '•' }
}

const totalParadas = computed(
  () => rutasStore.rutaActual?.dias.reduce((total, dia) => total + dia.actividades.length, 0) ?? 0,
)

function formatearFecha(fecha: string) {
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'full',
    timeZone: 'UTC',
  }).format(new Date(fecha))
}

watch(
  () => route.params.id,
  (id) => {
    if (typeof id === 'string') void rutasStore.obtenerRuta(id)
  },
  { immediate: true },
)

async function eliminar() {
  const id = route.params.id
  if (typeof id !== 'string' || !window.confirm('¿Quieres eliminar esta ruta?')) return

  errorEliminar.value = null
  try {
    await rutasStore.eliminarRuta(id)
    await router.push({ name: 'Mis rutas' })
  } catch (e) {
    errorEliminar.value =
      rutasStore.error ?? (e instanceof Error ? e.message : 'No se pudo eliminar la ruta.')
  }
}
</script>

<template>
  <section class="detail-page">
    <RouterLink :to="{ name: 'Mis rutas' }" class="back-link">← Volver a mis rutas</RouterLink>

    <SkeletonLoader v-if="rutasStore.cargando" variant="timeline" :count="3" label="Cargando ruta..." />

    <div v-else-if="rutasStore.error && !rutasStore.rutaActual" class="error" role="alert">
      {{ rutasStore.error }}
    </div>

    <article v-else-if="rutasStore.rutaActual">
      <header class="detail-heading">
        <div>
          <p class="eyebrow">Tu itinerario</p>
          <h1>{{ rutasStore.rutaActual.titulo }}</h1>
          <p class="detail-dates">
            {{ formatearFecha(rutasStore.rutaActual.fechaInicio) }}
            – {{ formatearFecha(rutasStore.rutaActual.fechaFin) }}
          </p>
          <ul class="route-stats" aria-label="Resumen de la ruta">
            <li>
              <strong>{{ rutasStore.rutaActual.dias.length }}</strong>
              {{ rutasStore.rutaActual.dias.length === 1 ? 'día' : 'días' }}
            </li>
            <li>
              <strong>{{ totalParadas }}</strong> {{ totalParadas === 1 ? 'parada' : 'paradas' }}
            </li>
          </ul>
        </div>
        <button
          type="button"
          class="delete-button"
          :disabled="rutasStore.cargando"
          @click="eliminar"
        >
          Eliminar ruta
        </button>
      </header>

      <p v-if="errorEliminar" class="error" role="alert">{{ errorEliminar }}</p>

      <ul class="stop-legend" aria-label="Tipos de parada">
        <li v-for="(tipo, clave) in TIPOS_PARADA" :key="clave" :class="`stop-chip stop-${clave}`">
          <span aria-hidden="true">{{ tipo.icono }}</span> {{ tipo.etiqueta }}
        </li>
      </ul>

      <section v-for="dia in rutasStore.rutaActual.dias" :key="dia.diaNumero" class="day-card">
        <header class="day-heading">
          <span class="day-number" aria-hidden="true">{{ dia.diaNumero }}</span>
          <h2>
            Día {{ dia.diaNumero }} <span class="day-date">· {{ formatearFecha(dia.fecha) }}</span>
          </h2>
        </header>

        <ol v-if="dia.actividades.length" class="timeline">
          <li
            v-for="(actividad, index) in dia.actividades"
            :key="`${actividad.horaInicio}-${index}`"
            class="stop"
            :class="`stop-${actividad.tipo}`"
          >
            <span class="stop-marker" aria-hidden="true">{{ tipoParada(actividad.tipo).icono }}</span>
            <div class="stop-card">
              <div class="stop-meta">
                <time>{{ actividad.horaInicio }}–{{ actividad.horaFin }}</time>
                <span class="stop-chip" :class="`stop-${actividad.tipo}`">
                  {{ tipoParada(actividad.tipo).etiqueta }}
                </span>
              </div>
              <strong class="stop-title">{{ actividad.titulo }}</strong>
              <p v-if="actividad.ubicacion" class="stop-location">📍 {{ actividad.ubicacion }}</p>
              <p v-if="actividad.descripcion" class="stop-description">
                {{ actividad.descripcion }}
              </p>
            </div>
          </li>
        </ol>
        <p v-else class="empty-day">No hay actividades planificadas para este día.</p>
      </section>
    </article>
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
  margin: 1.5rem 0 1.25rem;
  padding: clamp(1.25rem, 4vw, 2rem);
  border-radius: var(--radius-xl);
  background:
    radial-gradient(ellipse at top right, rgb(240 138 60 / 14%), transparent 55%),
    linear-gradient(135deg, var(--color-primary-soft), var(--color-surface));
  border: 1px solid rgb(14 116 144 / 15%);
}

.eyebrow {
  margin: 0 0 0.5rem;
  color: var(--color-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.detail-heading h1 {
  margin: 0 0 0.35rem;
  font-size: var(--text-3xl);
}

.detail-dates {
  margin: 0;
  color: var(--color-muted);
}

.detail-dates::first-letter {
  text-transform: uppercase;
}

.route-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0 0;
  padding: 0;
  list-style: none;
}

.route-stats li {
  padding: 0.35rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.route-stats strong {
  color: var(--color-ink);
}

.delete-button {
  min-height: 42px;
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
  height: 2.4rem;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-family: var(--font-display);
  font-weight: 700;
}

.day-heading h2 {
  margin: 0;
  font-size: var(--text-lg);
}

.day-date {
  color: var(--color-muted);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: 500;
}

/* ---------- Línea temporal ---------- */
.timeline {
  position: relative;
  display: grid;
  gap: 0.85rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline::before {
  content: '';
  position: absolute;
  top: 1.2rem;
  bottom: 1.2rem;
  left: 1.2rem;
  width: 2px;
  background: repeating-linear-gradient(
    to bottom,
    var(--color-border-strong) 0 6px,
    transparent 6px 12px
  );
}

.stop {
  position: relative;
  display: grid;
  grid-template-columns: 2.4rem 1fr;
  gap: 0.9rem;
  align-items: start;
}

.stop-marker {
  position: relative;
  z-index: 1;
  display: grid;
  width: 2.4rem;
  height: 2.4rem;
  place-items: center;
  border: 2px solid var(--stop-color);
  border-radius: 50%;
  background: var(--stop-bg);
  font-size: 1rem;
}

.stop-card {
  padding: 0.85rem 1rem;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--stop-color);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition:
    box-shadow var(--transition-base),
    transform var(--transition-base);
}

.stop-card:hover {
  box-shadow: var(--shadow-sm);
  transform: translateX(2px);
}

.stop-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.3rem;
}

.stop-meta time {
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}

.stop-title {
  display: block;
  color: var(--color-ink);
  font-size: var(--text-base);
}

.stop-location,
.stop-description {
  margin: 0.25rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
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
</style>
