<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useRutasStore } from '@/stores/rutas'

const router = useRouter()
const rutasStore = useRutasStore()
const fechaInicio = ref('')
const fechaFin = ref('')
const titulo = ref('')

async function generar() {
  rutasStore.error = null
  try {
    const ruta = await rutasStore.generarRuta({
      fechaInicio: fechaInicio.value,
      fechaFin: fechaFin.value,
      titulo: titulo.value.trim() || undefined,
    })
    await router.push({ name: 'Detalle ruta', params: { id: ruta._id } })
  } catch (e) {
    rutasStore.error ??= e instanceof Error ? e.message : 'No se pudo generar la ruta.'
  }
}
</script>

<template>
  <section class="create-page">
    <RouterLink :to="{ name: 'Mis rutas' }">← Volver a mis rutas</RouterLink>
    <h1>Generar una ruta</h1>
    <p>El itinerario se personalizará con tus preferencias y se guardará en tu cuenta.</p>

    <form class="route-form" @submit.prevent="generar">
      <label>
        Título (opcional)
        <input v-model="titulo" type="text" maxlength="100" placeholder="Ej. Fin de semana en Tenerife" />
      </label>

      <label>
        Fecha de inicio
        <input v-model="fechaInicio" type="date" required />
      </label>

      <label>
        Fecha de fin
        <input v-model="fechaFin" type="date" required />
      </label>

      <p v-if="rutasStore.error" class="error" role="alert">{{ rutasStore.error }}</p>

      <button type="submit" :disabled="rutasStore.cargando">
        {{ rutasStore.cargando ? 'Generando...' : 'Generar y guardar ruta' }}
      </button>
    </form>
  </section>
</template>

<style scoped>
.create-page {
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
  color: #2c3e50;
}

.route-form {
  display: grid;
  gap: 1rem;
  margin-top: 2rem;
}

.route-form label {
  display: grid;
  gap: 0.4rem;
  font-weight: 600;
}

.route-form input {
  padding: 0.7rem;
  border: 1px solid #bcc8ce;
  border-radius: 0.4rem;
  font: inherit;
}

.route-form button {
  justify-self: start;
  padding: 0.75rem 1.1rem;
  border: 0;
  border-radius: 0.4rem;
  background: #025497;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

.route-form button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.error {
  color: #8b1e1e;
}
</style>
