<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

export interface OpcionSelect {
  value: string
  label: string
}

const props = defineProps<{
  modelValue: string
  options: OpcionSelect[]
  id?: string
  ariaLabel?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()

const abierto = ref(false)
const contenedorRef = ref<HTMLElement | null>(null)

const opcionActual = computed(
  () => props.options.find((o) => o.value === props.modelValue) ?? props.options[0],
)

function alternar() {
  abierto.value = !abierto.value
}

function seleccionar(valor: string) {
  abierto.value = false
  if (valor !== props.modelValue) {
    emit('update:modelValue', valor)
    emit('change', valor)
  }
}

function manejarClickFuera(e: MouseEvent) {
  if (contenedorRef.value && !contenedorRef.value.contains(e.target as Node)) {
    abierto.value = false
  }
}

function manejarTecla(e: KeyboardEvent) {
  if (e.key === 'Escape' && abierto.value) {
    abierto.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', manejarClickFuera)
  document.addEventListener('keydown', manejarTecla)
})

onUnmounted(() => {
  document.removeEventListener('click', manejarClickFuera)
  document.removeEventListener('keydown', manejarTecla)
})
</script>

<template>
  <div ref="contenedorRef" class="custom-select" :class="{ abierto }">
    <button
      :id="id"
      type="button"
      class="custom-select-trigger"
      :aria-expanded="abierto"
      aria-haspopup="listbox"
      :aria-label="ariaLabel"
      @click="alternar"
    >
      <span class="trigger-label">{{ opcionActual?.label ?? '' }}</span>
      <svg
        class="trigger-chevron"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>

    <Transition name="select-pop">
      <ul v-if="abierto" class="custom-select-menu" role="listbox">
        <li v-for="opcion in options" :key="opcion.value" role="presentation">
          <button
            type="button"
            role="option"
            class="custom-select-option"
            :class="{ selected: opcion.value === modelValue }"
            :aria-selected="opcion.value === modelValue"
            @click="seleccionar(opcion.value)"
          >
            <span>{{ opcion.label }}</span>
            <svg
              v-if="opcion.value === modelValue"
              class="option-check"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </button>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
.custom-select {
  position: relative;
  display: inline-block;
  min-width: 215px;
}

.custom-select-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  min-height: 40px;
  padding: 0.45rem 0.9rem 0.45rem 1rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.custom-select-trigger:hover {
  border-color: var(--color-primary);
  background: var(--color-surface-muted);
}

.custom-select.abierto .custom-select-trigger {
  border-color: var(--color-primary);
  background: var(--color-surface);
  box-shadow: var(--focus-ring);
}

.trigger-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trigger-chevron {
  flex: 0 0 auto;
  color: var(--color-muted);
  transition: transform var(--transition-base), color var(--transition-fast);
}

.custom-select.abierto .trigger-chevron {
  transform: rotate(180deg);
  color: var(--color-primary);
}

.custom-select-menu {
  position: absolute;
  top: calc(100% + 0.45rem);
  left: 0;
  z-index: 40;
  min-width: 100%;
  margin: 0;
  padding: 0.35rem;
  list-style: none;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.custom-select-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  padding: 0.55rem 0.75rem;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.custom-select-option:hover {
  background: var(--color-surface-muted);
  color: var(--color-ink);
}

.custom-select-option.selected {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 700;
}

.option-check {
  flex: 0 0 auto;
  color: var(--color-primary);
}

.select-pop-enter-active {
  transition:
    opacity 160ms var(--ease-out),
    transform 160ms var(--ease-out);
}

.select-pop-leave-active {
  transition:
    opacity 110ms ease-in,
    transform 110ms ease-in;
}

.select-pop-enter-from,
.select-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
</style>