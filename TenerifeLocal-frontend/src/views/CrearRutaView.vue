<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useRutasStore } from '@/stores/rutas'
import { MAX_DIAS_RUTA, limitesFechas, validarRangoRuta } from '@/utils/fechasRuta'
import CustomDatePicker from '@/components/CustomDatePicker.vue'
import PrevisionTrafico from '@/components/PrevisionTrafico.vue'

const router = useRouter()
const rutasStore = useRutasStore()
const fechaInicio = ref('')
const fechaFin = ref('')
const titulo = ref('')

// Los selectores no ofrecen días pasados ni rutas de más de MAX_DIAS_RUTA días
const limites = computed(() => limitesFechas(fechaInicio.value))

// La previsión de tráfico solo se pide cuando el rango ya es válido
const rangoValido = computed(() =>
  validarRangoRuta(fechaInicio.value, fechaFin.value) === null
    ? { inicio: fechaInicio.value, fin: fechaFin.value }
    : { inicio: '', fin: '' },
)

// Si la fecha de fin queda fuera del rango al cambiar el inicio, se ajusta sola
watch(fechaInicio, () => {
  if (!fechaFin.value) return
  const { minFin, maxFin } = limites.value
  if (fechaFin.value < minFin) fechaFin.value = minFin
  else if (fechaFin.value > maxFin) fechaFin.value = maxFin
})

async function generar() {
  rutasStore.error = null
  // Validamos igualmente antes de enviar
  const errorFechas = validarRangoRuta(fechaInicio.value, fechaFin.value)
  if (errorFechas) {
    rutasStore.error = errorFechas
    return
  }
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
      <div class="field">
        <label for="ruta-titulo">Título (opcional)</label>
        <input
          id="ruta-titulo"
          v-model="titulo"
          type="text"
          maxlength="100"
          placeholder="Ej. Fin de semana en Tenerife"
        />
      </div>

      <div class="field">
        <label for="ruta-fecha-inicio">Fecha de inicio</label>
        <CustomDatePicker
          id="ruta-fecha-inicio"
          v-model="fechaInicio"
          :min="limites.minInicio"
          required
          aria-describedby="ayuda-fechas"
        />
      </div>

      <div class="field">
        <label for="ruta-fecha-fin">Fecha de fin</label>
        <CustomDatePicker
          id="ruta-fecha-fin"
          v-model="fechaFin"
          :min="limites.minFin"
          :max="limites.maxFin"
          required
          aria-describedby="ayuda-fechas"
        />
      </div>

      <p id="ayuda-fechas" class="ayuda">
        Desde hoy (hora de Canarias) y hasta {{ MAX_DIAS_RUTA }} días de duración.
      </p>

      <PrevisionTrafico :fecha-inicio="rangoValido.inicio" :fecha-fin="rangoValido.fin" />

      <p v-if="rutasStore.error" class="error" role="alert">{{ rutasStore.error }}</p>

      <button type="submit" class="btn btn-primary btn-submit" :disabled="rutasStore.cargando">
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

.field {
  display: grid;
  gap: 0.4rem;
}

.field label {
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 700;
}

.route-form input,
.field :deep(.picker-trigger) {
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

.field :deep(.picker-trigger.vacio) {
  color: var(--color-muted);
}

.route-form input:focus,
.field :deep(.date-picker.abierto .picker-trigger),
.field :deep(.picker-trigger:focus-visible) {
  border-color: var(--color-primary);
  outline: none;
  box-shadow: var(--focus-ring);
}

.btn-submit {
  justify-self: start;
  min-height: 48px;
  padding: 0.75rem 1.5rem;
  font-size: var(--text-base);
}

.btn-submit:disabled {
  cursor: wait;
}

.ayuda {
  margin: -0.4rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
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
