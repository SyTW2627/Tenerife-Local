<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useRutasStore } from '@/stores/rutas'

const route = useRoute()
const router = useRouter()
const rutasStore = useRutasStore()
const errorEliminar = ref<string | null>(null)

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
    <RouterLink :to="{ name: 'Mis rutas' }">← Volver a mis rutas</RouterLink>

    <p v-if="rutasStore.cargando" role="status">Cargando ruta...</p>

    <div v-else-if="rutasStore.error && !rutasStore.rutaActual" class="error" role="alert">
      {{ rutasStore.error }}
    </div>

    <article v-else-if="rutasStore.rutaActual">
      <header class="detail-heading">
        <div>
          <p class="eyebrow">Tu itinerario</p>
          <h1>{{ rutasStore.rutaActual.titulo }}</h1>
          <p>
            {{ formatearFecha(rutasStore.rutaActual.fechaInicio) }}
            – {{ formatearFecha(rutasStore.rutaActual.fechaFin) }}
          </p>
        </div>
        <button type="button" class="delete-button" :disabled="rutasStore.cargando" @click="eliminar">
          Eliminar ruta
        </button>
      </header>

      <p v-if="errorEliminar" class="error" role="alert">{{ errorEliminar }}</p>

      <section v-for="dia in rutasStore.rutaActual.dias" :key="dia.diaNumero" class="day-card">
        <h2>Día {{ dia.diaNumero }} · {{ formatearFecha(dia.fecha) }}</h2>
        <ul v-if="dia.actividades.length">
          <li v-for="(actividad, index) in dia.actividades" :key="`${actividad.horaInicio}-${index}`">
            <time>{{ actividad.horaInicio }}–{{ actividad.horaFin }}</time>
            <div>
              <strong>{{ actividad.titulo }}</strong>
              <p>{{ actividad.tipo }}<template v-if="actividad.ubicacion"> · {{ actividad.ubicacion }}</template></p>
              <p v-if="actividad.descripcion">{{ actividad.descripcion }}</p>
            </div>
          </li>
        </ul>
        <p v-else>No hay actividades planificadas para este día.</p>
      </section>
    </article>
  </section>
</template>

<style scoped>
.detail-page {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
  color: #2c3e50;
}

.detail-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin: 2rem 0;
}

.eyebrow {
  margin-bottom: 0.5rem;
  color: #025497;
  font-weight: 600;
  text-transform: uppercase;
}

.day-card {
  margin-bottom: 1rem;
  padding: 1.25rem;
  border: 1px solid #e3e8eb;
  border-radius: 0.75rem;
  background: white;
}

.day-card ul {
  display: grid;
  gap: 1rem;
  padding: 0;
  list-style: none;
}

.day-card li {
  display: grid;
  grid-template-columns: 7rem 1fr;
  gap: 1rem;
}

.day-card li p {
  margin: 0.25rem 0 0;
}

.delete-button {
  padding: 0.65rem 1rem;
  border: 1px solid #a52a2a;
  border-radius: 0.4rem;
  background: white;
  color: #8b1e1e;
  cursor: pointer;
}

.delete-button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.error {
  color: #8b1e1e;
}
</style>
