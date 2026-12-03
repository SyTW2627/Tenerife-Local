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
    <RouterLink :to="{ name: 'Mis rutas' }" class="back-link">← Volver a mis rutas</RouterLink>
    <p class="eyebrow">Planifica tu viaje</p>
    <h1>Generar una ruta</h1>
    <p class="intro">
      El itinerario se personalizará con tus preferencias y se guardará en tu cuenta.
    </p>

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

      <button type="submit" class="btn btn-primary" :disabled="rutasStore.cargando">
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
  padding: 2.5rem var(--page-gutter) 3rem;
  color: var(--color-text);
}

.back-link {
  display: flex;
  width: fit-content;
  margin-bottom: 2.25rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.back-link:hover {
  color: var(--color-primary);
}

.eyebrow {
  margin: 0 0 0.5rem;
  color: var(--color-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

h1 {
  margin: 0 0 0.4rem;
  font-size: var(--text-3xl);
}

.intro {
  margin: 0;
  color: var(--color-muted);
}

.route-form {
  display: grid;
  gap: 1.1rem;
  margin-top: 1.75rem;
  padding: clamp(1.25rem, 4vw, 2rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.route-form label {
  display: grid;
  gap: 0.4rem;
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 700;
}

.route-form input {
  min-height: 46px;
  padding: 0.65rem 0.9rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: var(--text-base);
  font-weight: 500;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.route-form input:focus {
  border-color: var(--color-primary);
  outline: none;
  box-shadow: var(--focus-ring);
}

.route-form button {
  justify-self: start;
  min-height: 48px;
  padding: 0.75rem 1.5rem;
  font-size: var(--text-base);
}

.route-form button:disabled {
  cursor: wait;
}

.error {
  margin: 0;
  padding: 0.85rem 1rem;
  border: 1px solid var(--color-error-border);
  border-radius: var(--radius-md);
  background: var(--color-error-bg);
  color: var(--color-error);
}
</style>
