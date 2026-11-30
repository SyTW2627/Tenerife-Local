<script setup lang="ts">
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useRutasStore } from '@/stores/rutas'

const rutasStore = useRutasStore()

function formatearFecha(fecha: string) {
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(fecha))
}

function contarParadas(ruta: { dias: { actividades: unknown[] }[] }) {
  return ruta.dias.reduce((total, dia) => total + (dia.actividades?.length ?? 0), 0)
}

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
      </div>
      <RouterLink class="btn btn-primary primary-link" :to="{ name: 'Crear ruta' }">
        + Generar una ruta
      </RouterLink>
    </header>

    <SkeletonLoader
      v-if="rutasStore.cargando"
      variant="cards"
      :count="3"
      label="Cargando tus rutas..."
    />

    <div v-else-if="rutasStore.error" class="message error" role="alert">
      <p>{{ rutasStore.error }}</p>
      <button type="button" @click="rutasStore.obtenerRutas()">Intentar de nuevo</button>
    </div>

    <p v-else-if="rutasStore.rutas.length === 0" class="message">
      Todavía no tienes rutas guardadas. ¡Crea una para empezar!
    </p>

    <ul v-else class="route-list">
      <li
        v-for="(ruta, indice) in rutasStore.rutas"
        :key="ruta._id"
        class="route-card"
        :style="{ '--i': Math.min(indice, 8) }"
      >
        <RouterLink :to="{ name: 'Detalle ruta', params: { id: ruta._id } }">
          <span class="route-cover" aria-hidden="true">
            <span class="contour" />
            <span class="route-cover-dias">{{ ruta.dias.length }}</span>
            <span class="route-cover-label">{{ ruta.dias.length === 1 ? 'día' : 'días' }}</span>
          </span>
          <h2>{{ ruta.titulo }}</h2>
          <p class="route-dates">
            {{ formatearFecha(ruta.fechaInicio) }} – {{ formatearFecha(ruta.fechaFin) }}
          </p>
          <p class="route-footer">
            <span class="route-days"
              >{{ contarParadas(ruta) }}
              {{ contarParadas(ruta) === 1 ? 'parada' : 'paradas' }}</span
            >
            <span class="route-open">Ver itinerario <span aria-hidden="true">→</span></span>
          </p>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.rutas-page {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 2.5rem var(--page-gutter) 3rem;
  color: var(--color-text);
}

.page-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1.25rem 2rem;
  margin-bottom: clamp(1.75rem, 4vw, 2.5rem);
  padding-bottom: clamp(1.5rem, 3vw, 2rem);
  border-bottom: 1px solid var(--color-border);
}

.page-heading h1 {
  margin: 0;
  font-size: clamp(3rem, 8vw, 5.25rem);
  font-weight: 500;
  line-height: 0.95;
  letter-spacing: -0.04em;
}

.page-heading h1 em {
  color: var(--color-primary);
}

.route-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.route-card {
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

.route-card a:focus-visible {
  box-shadow: none;
}

.route-card a {
  display: flex;
  flex-direction: column;
  height: 100%;
  color: inherit;
  text-decoration: none;
}

/* Portada: número de días en serif sobre tinta atlántica con curvas de nivel */
.route-cover {
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
  height: 120px;
  padding: 0 1.4rem 0.9rem;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(ellipse at 90% 0%, rgb(226 89 43 / 32%), transparent 60%),
    linear-gradient(150deg, var(--color-primary), var(--color-night));
  color: rgb(255 255 255 / 9%);
  align-content: flex-end;
  flex-wrap: wrap;
}

.route-cover .contour {
  inset: -60% -20% -40% -20%;
  z-index: -1;
  transition: transform 900ms var(--ease-out);
}

.route-card:hover .route-cover .contour {
  transform: scale(1.08) rotate(-2deg);
}

.route-cover-dias {
  color: #ffffff;
  font-family: var(--font-display);
  font-size: 3.4rem;
  line-height: 0.9;
  letter-spacing: -0.04em;
}

.route-cover-label {
  color: rgb(255 255 255 / 82%);
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-style: italic;
}

.route-card h2 {
  margin: 1.2rem 1.4rem 0.35rem;
  font-size: 1.45rem;
  font-weight: 600;
  line-height: 1.15;
}

.route-dates {
  margin: 0 1.4rem 1rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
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

.route-open span {
  display: inline-block;
  transition: transform var(--transition-base);
}

.route-card:hover .route-open span {
  transform: translateX(4px);
}

.route-open {
  color: var(--color-primary);
  font-weight: 700;
}

.message {
  padding: 1.5rem;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-muted);
}

.message p {
  margin: 0;
}

.message button {
  margin-top: 0.85rem;
  padding: 0.6rem 1.1rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-weight: 700;
  cursor: pointer;
}

.error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}
</style>
