<!-- Resumen compacto de valoración para tarjetas de listado -->
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  promedio?: number | null
  total?: number | null
}>()

const total = computed(() => (Number.isFinite(props.total) ? Number(props.total) : 0))
const promedio = computed(() =>
  Number.isFinite(props.promedio) && Number(props.promedio) > 0 ? Number(props.promedio) : 0,
)
</script>

<template>
  <p v-if="total > 0 && promedio > 0" class="valoracion-resumen">
    <span class="valoracion-estrella" aria-hidden="true">★</span>
    <strong :aria-label="`Valoración media ${promedio.toFixed(1)} de 5`">{{
      promedio.toFixed(1)
    }}</strong>
    <span class="valoracion-total">· {{ total }} {{ total === 1 ? 'reseña' : 'reseñas' }}</span>
  </p>
  <p v-else class="valoracion-resumen valoracion-resumen--vacia">
    <span class="valoracion-estrella" aria-hidden="true">☆</span>
    Sin reseñas todavía
  </p>
</template>

<style scoped>
.valoracion-resumen {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin: 0;
  color: var(--color-ink);
  font-size: var(--text-sm);
}

.valoracion-estrella {
  color: var(--color-star);
  font-size: 1rem;
  line-height: 1;
}

.valoracion-total,
.valoracion-resumen--vacia {
  color: var(--color-muted);
  font-weight: 500;
}
</style>
