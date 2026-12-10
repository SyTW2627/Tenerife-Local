<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    id?: string
    placeholder?: string
    required?: boolean
    disabled?: boolean
    minuteStep?: number
  }>(),
  {
    placeholder: '--:--',
    required: false,
    disabled: false,
    minuteStep: 5,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const abierto = ref(false)
const rootRef = ref<HTMLElement | null>(null)
const horasColRef = ref<HTMLElement | null>(null)
const minutosColRef = ref<HTMLElement | null>(null)

const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTOS = computed(() => {
  const paso = Math.max(1, Math.min(30, props.minuteStep))
  const lista: string[] = []
  for (let m = 0; m < 60; m += paso) {
    lista.push(String(m).padStart(2, '0'))
  }
  return lista
})

const horaActual = computed(() => {
  const partes = props.modelValue.split(':')
  return partes[0] && /^\d{2}$/.test(partes[0]) ? partes[0] : ''
})

const minutoActual = computed(() => {
  const partes = props.modelValue.split(':')
  return partes[1] && /^\d{2}$/.test(partes[1]) ? partes[1] : ''
})

function centrarSeleccion() {
  nextTick(() => {
    horasColRef.value
      ?.querySelector<HTMLElement>('.time-option.activo')
      ?.scrollIntoView({ block: 'center' })
    minutosColRef.value
      ?.querySelector<HTMLElement>('.time-option.activo')
      ?.scrollIntoView({ block: 'center' })
  })
}

function alternar() {
  if (props.disabled) return
  abierto.value = !abierto.value
  if (abierto.value) centrarSeleccion()
}

function cerrar() {
  abierto.value = false
}

function elegirHora(h: string) {
  const m = minutoActual.value || '00'
  emit('update:modelValue', `${h}:${m}`)
}

function elegirMinuto(m: string) {
  const h = horaActual.value || '09'
  emit('update:modelValue', `${h}:${m}`)
}

function limpiar() {
  emit('update:modelValue', '')
  cerrar()
}

function alClickFuera(event: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
    cerrar()
  }
}

function alTecla(event: KeyboardEvent) {
  if (event.key === 'Escape') cerrar()
}

onMounted(() => {
  document.addEventListener('mousedown', alClickFuera)
  document.addEventListener('keydown', alTecla)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', alClickFuera)
  document.removeEventListener('keydown', alTecla)
})
</script>

<template>
  <div ref="rootRef" class="time-picker" :class="{ abierto, deshabilitado: disabled }">
    <!-- Input auxiliar para mantener validación HTML5 si required=true -->
    <input
      v-if="required"
      type="text"
      class="native-validator"
      tabindex="-1"
      aria-hidden="true"
      :required="required"
      :value="modelValue"
      @invalid.prevent="alternar"
    />

    <button
      :id="id"
      type="button"
      class="picker-trigger"
      :class="{ vacio: !modelValue }"
      :disabled="disabled"
      :aria-expanded="abierto"
      aria-haspopup="dialog"
      @click="alternar"
    >
      <span class="trigger-text">{{ modelValue || placeholder }}</span>
      <svg
        class="trigger-icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    </button>

    <Transition name="popover-fade">
      <div v-if="abierto" class="time-popover" role="dialog" aria-label="Seleccionar hora (formato 24h)">
        <div class="time-columns">
          <div class="time-col-wrap">
            <span class="col-title">Hora</span>
            <div ref="horasColRef" class="time-col">
              <button
                v-for="h in HORAS"
                :key="h"
                type="button"
                class="time-option"
                :class="{ activo: horaActual === h }"
                @click="elegirHora(h)"
              >
                {{ h }}
              </button>
            </div>
          </div>

          <div class="time-col-wrap">
            <span class="col-title">Min</span>
            <div ref="minutosColRef" class="time-col">
              <button
                v-for="m in MINUTOS"
                :key="m"
                type="button"
                class="time-option"
                :class="{ activo: minutoActual === m }"
                @click="elegirMinuto(m)"
              >
                {{ m }}
              </button>
            </div>
          </div>
        </div>

        <div class="popover-footer">
          <button type="button" class="btn-foot btn-clear" @click="limpiar">Borrar</button>
          <button type="button" class="btn-foot btn-done" @click="cerrar">Listo</button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.time-picker {
  position: relative;
  width: 100%;
}

.native-validator {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  pointer-events: none;
}

.picker-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  padding: 0.7rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: #fff;
  color: var(--color-ink);
  font: inherit;
  font-size: 0.92rem;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

.picker-trigger.vacio {
  color: var(--color-muted);
}

.picker-trigger:hover:not(:disabled) {
  border-color: var(--color-primary);
}

.time-picker.abierto .picker-trigger,
.picker-trigger:focus-visible {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 16%, transparent);
}

.trigger-icon {
  flex: 0 0 auto;
  color: var(--color-muted);
}

.time-popover {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 60;
  width: 204px;
  padding: 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 14px 32px rgb(15 35 45 / 14%);
}

.time-columns {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.45rem;
}

.time-col-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.col-title {
  text-align: center;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.time-col {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  max-height: 196px;
  overflow-y: auto;
  padding: 0.15rem;
  border-radius: 8px;
  background: #f8faf9;
  scrollbar-width: thin;
}

.time-option {
  padding: 0.42rem 0.25rem;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--color-ink);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.time-option:hover {
  background: var(--color-primary-soft, #e4f3f2);
  color: var(--color-primary);
}

.time-option.activo {
  background: var(--color-primary);
  color: #fff;
}

.popover-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.6rem;
  padding-top: 0.55rem;
  border-top: 1px solid #eef2f3;
}

.btn-foot {
  padding: 0.3rem 0.6rem;
  border: 0;
  border-radius: 6px;
  background: transparent;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}

.btn-clear {
  color: var(--color-muted);
}

.btn-clear:hover {
  color: var(--color-ink);
  background: #f1f5f6;
}

.btn-done {
  color: var(--color-primary);
  background: var(--color-primary-soft, #e4f3f2);
}

.popover-fade-enter-active,
.popover-fade-leave-active {
  transition: opacity 140ms ease, transform 140ms ease;
}

.popover-fade-enter-from,
.popover-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>