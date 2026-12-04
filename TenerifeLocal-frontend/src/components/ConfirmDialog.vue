<!-- Diálogo de confirmación accesible: foco atrapado, Escape para cancelar y foco devuelto al cerrar -->
<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    confirmLabel?: string
    cancelLabel?: string
    /** Mientras es true los botones se deshabilitan y no se puede cerrar */
    busy?: boolean
    busyLabel?: string
    tone?: 'danger' | 'primary'
  }>(),
  {
    confirmLabel: 'Eliminar',
    cancelLabel: 'Cancelar',
    busy: false,
    busyLabel: 'Eliminando...',
    tone: 'danger',
  },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const id = useId()
const panel = ref<HTMLElement | null>(null)
const botonCancelar = ref<HTMLButtonElement | null>(null)
let focoPrevio: HTMLElement | null = null
let overflowPrevio = ''

function cancelar() {
  if (!props.busy) emit('cancel')
}

function enfocables() {
  return Array.from(
    panel.value?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ) ?? [],
  )
}

function alPulsarTecla(evento: KeyboardEvent) {
  if (evento.key === 'Escape') {
    evento.preventDefault()
    cancelar()
    return
  }
  if (evento.key !== 'Tab') return
  const elementos = enfocables()
  if (elementos.length === 0) {
    evento.preventDefault()
    return
  }
  const primero = elementos[0]!
  const ultimo = elementos[elementos.length - 1]!
  if (evento.shiftKey && document.activeElement === primero) {
    evento.preventDefault()
    ultimo.focus()
  } else if (!evento.shiftKey && document.activeElement === ultimo) {
    evento.preventDefault()
    primero.focus()
  }
}

function restaurar() {
  document.body.style.overflow = overflowPrevio
  focoPrevio?.focus?.()
  focoPrevio = null
}

watch(
  () => props.open,
  async (abierto) => {
    if (abierto) {
      focoPrevio = document.activeElement instanceof HTMLElement ? document.activeElement : null
      overflowPrevio = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await nextTick()
      // La opción segura (Cancelar) recibe el foco inicial
      botonCancelar.value?.focus()
    } else {
      restaurar()
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (props.open) restaurar()
})
</script>

<template>
  <Transition name="dialog">
    <div v-if="open" class="dialog-backdrop" @click.self="cancelar">
      <div
        ref="panel"
        class="dialog-panel"
        :class="`dialog-${tone}`"
        role="alertdialog"
        aria-modal="true"
        :aria-labelledby="`${id}-titulo`"
        :aria-describedby="`${id}-desc`"
        @keydown="alPulsarTecla"
      >
        <span v-if="tone === 'danger'" class="dialog-icon" aria-hidden="true">!</span>
        <h2 :id="`${id}-titulo`" class="dialog-title">{{ title }}</h2>
        <div :id="`${id}-desc`" class="dialog-body">
          <slot />
        </div>
        <div class="dialog-actions">
          <button
            ref="botonCancelar"
            type="button"
            class="btn btn-secondary dialog-cancel"
            :disabled="busy"
            @click="cancelar"
          >
            {{ cancelLabel }}
          </button>
          <button
            type="button"
            class="btn dialog-confirm"
            :class="tone === 'danger' ? 'btn-danger' : 'btn-primary'"
            :disabled="busy"
            :aria-busy="busy"
            @click="emit('confirm')"
          >
            {{ busy ? busyLabel : confirmLabel }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: var(--page-gutter);
  background: rgb(12 26 33 / 55%);
  backdrop-filter: blur(3px);
}

.dialog-panel {
  width: min(100%, 440px);
  max-height: calc(100vh - 2rem);
  overflow-y: auto;
  padding: clamp(1.4rem, 4vw, 1.9rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
  color: var(--color-text);
}

.dialog-icon {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  margin-bottom: 1rem;
  border-radius: 50%;
  background: var(--color-error-bg);
  color: var(--color-error);
  font-weight: 800;
}

.dialog-title {
  margin: 0 0 0.5rem;
  font-size: var(--text-xl);
}

.dialog-body {
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.dialog-body :deep(p) {
  margin: 0 0 0.5rem;
}

.dialog-body :deep(strong) {
  color: var(--color-ink);
}

.dialog-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 1.4rem;
}

.btn-danger {
  background: var(--color-error);
  color: #ffffff;
  box-shadow: 0 8px 18px -8px rgb(180 35 24 / 55%);
}

.btn-danger:hover:not(:disabled) {
  background: #912018;
  color: #ffffff;
}

.dialog-confirm:disabled {
  cursor: wait;
}

/* Transición de entrada/salida */
.dialog-enter-active,
.dialog-leave-active {
  transition: opacity var(--transition-base);
}

.dialog-enter-active .dialog-panel,
.dialog-leave-active .dialog-panel {
  transition: transform var(--transition-base);
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
}

.dialog-enter-from .dialog-panel,
.dialog-leave-to .dialog-panel {
  transform: translateY(12px) scale(0.98);
}

@media (max-width: 480px) {
  .dialog-backdrop {
    align-items: end;
  }

  .dialog-actions {
    flex-direction: column-reverse;
  }

  .dialog-actions .btn {
    width: 100%;
  }
}
</style>
