<script setup lang="ts">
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
      <RouterLink class="primary-link" :to="{ name: 'Crear ruta' }">
        Generar una ruta
      </RouterLink>
    </header>

    <p v-if="rutasStore.cargando" role="status">Cargando tus rutas...</p>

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
          <h2>{{ ruta.titulo }}</h2>
          <p>{{ formatearFecha(ruta.fechaInicio) }} – {{ formatearFecha(ruta.fechaFin) }}</p>
          <p>{{ ruta.dias.length }} días</p>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.rutas-page {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
  color: #2c3e50;
}

.page-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 2rem;
}

h1,
h2,
p {
  margin-top: 0;
}

.eyebrow {
  margin-bottom: 0.5rem;
  color: #025497;
  font-weight: 600;
  text-transform: uppercase;
}

.primary-link,
.message button {
  padding: 0.7rem 1rem;
  border: 0;
  border-radius: 0.4rem;
  background: #025497;
  color: white;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}

.route-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.route-card,
.message {
  padding: 1.25rem;
  border: 1px solid #e3e8eb;
  border-radius: 0.75rem;
  background: white;
}

.route-card a {
  color: inherit;
  text-decoration: none;
}

.route-card h2 {
  margin-bottom: 0.75rem;
}

.route-card p {
  margin-bottom: 0.4rem;
}

.error {
  color: #8b1e1e;
}
</style>
