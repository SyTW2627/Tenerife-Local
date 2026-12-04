<!-- Botón "Guardar para después": interruptor accesible (aria-pressed) con feedback visual -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useFavoritosStore, type NuevoFavorito } from '@/stores/favoritos'

const props = withDefaults(
  defineProps<{
    item: NuevoFavorito
    /** icono: botón redondo sobre tarjetas; completo: botón con texto para fichas */
    variante?: 'icono' | 'completo'
  }>(),
  { variante: 'icono' },
)

const emit = defineEmits<{ cambio: [guardado: boolean] }>()

const favoritos = useFavoritosStore()
const guardado = computed(() => favoritos.esFavorito(props.item.tipo, props.item.id))
const animando = ref(false)

// Nombre accesible constante; el estado lo comunica aria-pressed
const etiqueta = computed(() => `Guardar «${props.item.titulo}» para después`)

function alternar() {
  const ahora = favoritos.alternar(props.item)
  animando.value = ahora
  emit('cambio', ahora)
}
</script>

<template>
  <button
    type="button"
    class="boton-favorito"
    :class="[`boton-favorito--${variante}`, { guardado, animando }]"
    :aria-pressed="guardado"
    :aria-label="variante === 'icono' ? etiqueta : undefined"
    :title="guardado ? 'Quitar de guardados' : 'Guardar para después'"
    @click.stop.prevent="alternar"
    @animationend="animando = false"
  >
    <svg class="icono" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M6.5 3.5h11a1 1 0 0 1 1 1v15.2a.6.6 0 0 1-.95.49L12 16.3l-5.55 3.89a.6.6 0 0 1-.95-.49V4.5a1 1 0 0 1 1-1Z"
      />
    </svg>
    <span v-if="variante === 'completo'" class="textos">
      <!-- Ambos textos ocupan la misma celda: el botón no cambia de ancho -->
      <span :class="{ oculto: guardado }" :aria-hidden="guardado">Guardar para después</span>
      <span :class="{ oculto: !guardado }" :aria-hidden="!guardado">Guardado</span>
    </span>
  </button>
</template>

<style scoped>
.boton-favorito {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.boton-favorito:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.boton-favorito:active {
  transform: scale(0.94);
}

.boton-favorito:focus-visible {
  border-color: var(--color-primary);
}

.icono {
  width: 1.15rem;
  height: 1.15rem;
  flex: 0 0 auto;
  fill: transparent;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linejoin: round;
  transition: fill var(--transition-fast);
}

/* Estado guardado: relleno con el azul de acción */
.guardado {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
}

.guardado .icono {
  fill: currentColor;
}

.guardado:hover {
  background: var(--color-primary-soft-hover);
  color: var(--color-primary-active);
}

.animando .icono {
  animation: pop 360ms var(--ease-out);
}

@keyframes pop {
  0% {
    transform: scale(1);
  }
  45% {
    transform: scale(1.35);
  }
  100% {
    transform: scale(1);
  }
}

/* ---------- Variante icono (sobre tarjetas) ---------- */
.boton-favorito--icono {
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border-color: transparent;
  border-radius: 50%;
  background: rgb(255 255 255 / 92%);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(6px);
}

.boton-favorito--icono.guardado {
  border-color: transparent;
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.boton-favorito--icono.guardado:hover {
  background: var(--color-primary-hover);
  color: var(--color-on-primary);
}

.boton-favorito--icono:focus-visible {
  border-radius: 50%;
}

/* ---------- Variante completa (fichas) ---------- */
.boton-favorito--completo {
  min-height: 44px;
  padding: 0.55rem 1.1rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  white-space: nowrap;
}

.textos {
  display: inline-grid;
}

.textos > span {
  grid-area: 1 / 1;
  text-align: left;
}

.textos .oculto {
  visibility: hidden;
}
</style>
