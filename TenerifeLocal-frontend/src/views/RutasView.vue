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

onMounted(() => rutasStore.obtenerRutas())
</script>

<template>
  <section class="rutas-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">Tus próximos viajes</p>
        <h1>Mis rutas</h1>
      </div>
      <RouterLink class="btn btn-primary primary-link" :to="{ name: 'Crear ruta' }">
        + Generar una ruta
      </RouterLink>
    </header>

    <SkeletonLoader v-if="rutasStore.cargando" variant="cards" :count="3" label="Cargando tus rutas..." />

    <div v-else-if="rutasStore.error" class="message error" role="alert">
      <p>{{ rutasStore.error }}</p>
      <button type="button" @click="rutasStore.obtenerRutas()">Intentar de nuevo</button>
    </div>

    <p v-else-if="rutasStore.rutas.length === 0" class="message">
      Todavía no tienes rutas guardadas. ¡Crea una para empezar!
    </p>

    <ul v-else class="route-list">
      <li v-for="ruta in rutasStore.rutas" :key="ruta._id" class="route-card">
        <RouterLink :to="{ name: 'Detalle ruta', params: { id: ruta._id } }">
          <span class="route-icon" aria-hidden="true">🗺️</span>
          <h2>{{ ruta.titulo }}</h2>
          <p class="route-dates">
            {{ formatearFecha(ruta.fechaInicio) }} – {{ formatearFecha(ruta.fechaFin) }}
          </p>
          <p class="route-footer">
            <span class="route-days">{{ ruta.dias.length }} {{ ruta.dias.length === 1 ? 'día' : 'días' }}</span>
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
  gap: 1rem;
  margin-bottom: 2rem;
}

.page-heading h1 {
  margin: 0;
  font-size: var(--text-3xl);
}

.eyebrow {
  margin: 0 0 0.5rem;
  color: var(--color-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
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
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  transition:
    transform var(--transition-base),
    box-shadow var(--transition-base);
  animation: fade-up 280ms var(--ease-out) both;
}

.route-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-3px);
}

.route-card a {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1.35rem 1.5rem;
  color: inherit;
  text-decoration: none;
}

.route-icon {
  display: grid;
  width: 2.6rem;
  height: 2.6rem;
  place-items: center;
  margin-bottom: 0.9rem;
  border-radius: var(--radius-md);
  background: var(--color-primary-soft);
  font-size: 1.2rem;
}

.route-card h2 {
  margin: 0 0 0.35rem;
  font-size: 1.15rem;
}

.route-dates {
  margin: 0 0 1rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.route-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin: auto 0 0;
  padding-top: 0.85rem;
  border-top: 1px solid var(--color-border);
  font-size: var(--text-sm);
}

.route-days {
  padding: 0.2rem 0.65rem;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
  color: var(--color-muted);
  font-weight: 600;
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
