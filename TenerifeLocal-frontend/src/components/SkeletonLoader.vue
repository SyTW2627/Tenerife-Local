<!-- Skeleton loader reutilizable para los estados de carga -->
<script setup lang="ts">
withDefaults(
  defineProps<{
    /** Texto accesible que anuncia la carga a lectores de pantalla */
    label: string
    variant?: 'cards' | 'carousel' | 'detail' | 'timeline' | 'list'
    count?: number
  }>(),
  { variant: 'cards', count: 3 },
)
</script>

<template>
  <div
    class="skeleton-loader"
    :class="`skeleton-loader--${variant}`"
    role="status"
    aria-live="polite"
  >
    <span class="sr-only">{{ label }}</span>

    <div v-if="variant === 'cards'" class="sk-grid" aria-hidden="true">
      <div v-for="n in count" :key="n" class="sk-card sk-card--cover">
        <span class="skeleton sk-cover" />
        <span class="skeleton sk-line sk-w-60 sk-h-lg" />
        <span class="skeleton sk-line sk-w-35 sk-h-xs" />
        <span class="skeleton sk-line" />
        <span class="skeleton sk-line sk-w-85" />
        <div class="sk-row sk-mt">
          <span class="skeleton sk-line sk-w-30" />
          <span class="skeleton sk-line sk-w-25" />
        </div>
      </div>
    </div>

    <div v-else-if="variant === 'carousel'" class="sk-carousel" aria-hidden="true">
      <span class="skeleton sk-line sk-w-25 sk-h-xs" />
      <span class="skeleton sk-line sk-w-50 sk-h-lg" />
      <span class="skeleton sk-line" />
      <span class="skeleton sk-line sk-w-70" />
      <span class="skeleton sk-button" />
    </div>

    <div v-else-if="variant === 'detail'" class="sk-detail" aria-hidden="true">
      <span class="skeleton sk-line sk-w-20 sk-h-xs" />
      <span class="skeleton sk-line sk-w-60 sk-h-xl" />
      <span class="skeleton sk-line sk-w-85" />
      <div class="sk-detail-grid">
        <div class="sk-card">
          <span class="skeleton sk-line sk-w-40 sk-h-lg" />
          <span class="skeleton sk-line" />
          <span class="skeleton sk-line sk-w-85" />
          <span class="skeleton sk-line sk-w-70" />
        </div>
        <div class="sk-card">
          <span class="skeleton sk-line sk-w-50 sk-h-lg" />
          <span class="skeleton sk-line sk-w-70" />
          <span class="skeleton sk-line sk-w-60" />
        </div>
      </div>
    </div>

    <div v-else-if="variant === 'list'" class="sk-list" aria-hidden="true">
      <div v-for="n in count" :key="n" class="sk-card sk-list-item">
        <div class="sk-row">
          <span class="skeleton sk-pill" />
          <span class="skeleton sk-line sk-w-20 sk-h-xs" />
        </div>
        <span class="skeleton sk-line sk-w-50 sk-h-lg" />
        <span class="skeleton sk-line sk-w-85" />
      </div>
    </div>

    <div v-else class="sk-timeline" aria-hidden="true">
      <div v-for="n in count" :key="n" class="sk-stop">
        <span class="skeleton sk-dot" />
        <div class="sk-card sk-stop-card">
          <span class="skeleton sk-line sk-w-20 sk-h-xs" />
          <span class="skeleton sk-line sk-w-50 sk-h-lg" />
          <span class="skeleton sk-line sk-w-70" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Tarjeta con portada: replica la proporción real de las tarjetas de listado */
.sk-card--cover {
  overflow: hidden;
  padding-top: 0;
}

.sk-cover {
  height: 128px;
  margin: 0 -1.5rem 0.5rem;
  border-radius: 0;
}

.skeleton-loader {
  width: 100%;
  animation: fade-up 240ms var(--ease-out) both;
}

.sk-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 1.25rem;
}

.sk-card,
.sk-carousel,
.sk-detail {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding: 1.5rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.sk-carousel {
  max-width: 720px;
  margin: 0 auto;
  min-height: 210px;
}

.sk-detail {
  border: 0;
  background: transparent;
  box-shadow: none;
  padding: 0;
}

.sk-detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 1.25rem;
  margin-top: 1rem;
}

.sk-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.sk-mt {
  margin-top: 0.5rem;
}

.sk-line {
  display: block;
  width: 100%;
  height: 0.8rem;
  border-radius: var(--radius-pill);
}

.sk-h-xs {
  height: 0.6rem;
}

.sk-h-lg {
  height: 1.15rem;
}

.sk-h-xl {
  height: 2rem;
}

.sk-w-20 {
  width: 20%;
}
.sk-w-25 {
  width: 25%;
}
.sk-w-30 {
  width: 30%;
}
.sk-w-35 {
  width: 35%;
}
.sk-w-40 {
  width: 40%;
}
.sk-w-50 {
  width: 50%;
}
.sk-w-60 {
  width: 60%;
}
.sk-w-70 {
  width: 70%;
}
.sk-w-85 {
  width: 85%;
}

.sk-pill {
  flex: 0 0 auto;
  width: 5.5rem;
  height: 1.5rem;
  border-radius: var(--radius-pill);
}

.sk-button {
  width: 9rem;
  height: 2.5rem;
  margin-top: 0.5rem;
  border-radius: var(--radius-pill);
}

.sk-timeline {
  display: grid;
  gap: 1rem;
}

.sk-stop {
  display: grid;
  grid-template-columns: 1.25rem 1fr;
  gap: 1rem;
  align-items: start;
}

.sk-dot {
  width: 1.1rem;
  height: 1.1rem;
  margin-top: 1.4rem;
  border-radius: 50%;
}

.sk-list {
  display: grid;
  gap: 0.75rem;
}

.sk-list-item {
  padding: 1.1rem 1.25rem;
}

@media (max-width: 720px) {
  .sk-detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
