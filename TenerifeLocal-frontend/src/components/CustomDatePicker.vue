<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    id?: string
    placeholder?: string
    min?: string
    max?: string
    required?: boolean
    disabled?: boolean
  }>(),
  {
    placeholder: 'dd/mm/aaaa',
    required: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']

const abierto = ref(false)
const rootRef = ref<HTMLElement | null>(null)

const hoyDate = new Date()
const hoyISO = aISO(hoyDate.getFullYear(), hoyDate.getMonth(), hoyDate.getDate())

const mesVista = ref(hoyDate.getMonth())
const anioVista = ref(hoyDate.getFullYear())

function aISO(anio: number, mes: number, dia: number): string {
  return `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

function parsearISO(valor?: string): { anio: number; mes: number; dia: number } | null {
  if (!valor) return null
  const [yStr, mStr, dStr] = valor.split('-')
  if (!yStr || !mStr || !dStr) return null
  const anio = Number(yStr)
  const mes = Number(mStr) - 1
  const dia = Number(dStr)
  if (!Number.isInteger(anio) || !Number.isInteger(mes) || !Number.isInteger(dia)) return null
  return { anio, mes, dia }
}

const fechaFormateada = computed(() => {
  const p = parsearISO(props.modelValue)
  if (!p) return ''
  return `${String(p.dia).padStart(2, '0')}/${String(p.mes + 1).padStart(2, '0')}/${p.anio}`
})

const tituloMes = computed(() => `${MESES[mesVista.value]} ${anioVista.value}`)

interface CeldaDia {
  iso: string
  dia: number
  esDelMes: boolean
  esHoy: boolean
  seleccionado: boolean
  deshabilitado: boolean
}

function estaDeshabilitado(iso: string): boolean {
  if (props.min && iso < props.min) return true
  if (props.max && iso > props.max) return true
  return false
}

const celdasCalendario = computed<CeldaDia[]>(() => {
  const anio = anioVista.value
  const mes = mesVista.value

  // Día de la semana del día 1 convertido a lunes=0 ... domingo=6
  const primerDiaSemana = (new Date(anio, mes, 1).getDay() + 6) % 7
  const diasEnMes = new Date(anio, mes + 1, 0).getDate()
  const diasMesAnterior = new Date(anio, mes, 0).getDate()

  const totalCeldas = Math.ceil((primerDiaSemana + diasEnMes) / 7) * 7
  const celdas: CeldaDia[] = []

  for (let i = 0; i < totalCeldas; i++) {
    let dAnio = anio
    let dMes = mes
    let dDia: number
    let esDelMes = true

    if (i < primerDiaSemana) {
      esDelMes = false
      dDia = diasMesAnterior - primerDiaSemana + i + 1
      dMes = mes - 1
      if (dMes < 0) {
        dMes = 11
        dAnio--
      }
    } else if (i >= primerDiaSemana + diasEnMes) {
      esDelMes = false
      dDia = i - (primerDiaSemana + diasEnMes) + 1
      dMes = mes + 1
      if (dMes > 11) {
        dMes = 0
        dAnio++
      }
    } else {
      dDia = i - primerDiaSemana + 1
    }

    const iso = aISO(dAnio, dMes, dDia)
    celdas.push({
      iso,
      dia: dDia,
      esDelMes,
      esHoy: iso === hoyISO,
      seleccionado: iso === props.modelValue,
      deshabilitado: estaDeshabilitado(iso),
    })
  }

  return celdas
})

const hoyDeshabilitado = computed(() => estaDeshabilitado(hoyISO))

function sincronizarVista() {
  const refFecha = parsearISO(props.modelValue) ?? parsearISO(props.min)
  if (refFecha) {
    anioVista.value = refFecha.anio
    mesVista.value = refFecha.mes
  } else {
    anioVista.value = hoyDate.getFullYear()
    mesVista.value = hoyDate.getMonth()
  }
}

function alternar() {
  if (props.disabled) return
  if (!abierto.value) sincronizarVista()
  abierto.value = !abierto.value
}

function cerrar() {
  abierto.value = false
}

function cambiarMes(delta: number) {
  let nuevoMes = mesVista.value + delta
  let nuevoAnio = anioVista.value
  if (nuevoMes < 0) {
    nuevoMes = 11
    nuevoAnio--
  } else if (nuevoMes > 11) {
    nuevoMes = 0
    nuevoAnio++
  }
  mesVista.value = nuevoMes
  anioVista.value = nuevoAnio
}

function seleccionarDia(celda: CeldaDia) {
  if (celda.deshabilitado) return
  emit('update:modelValue', celda.iso)
  cerrar()
}

function seleccionarHoy() {
  if (hoyDeshabilitado.value) return
  emit('update:modelValue', hoyISO)
  cerrar()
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
  <div ref="rootRef" class="date-picker" :class="{ abierto, deshabilitado: disabled }">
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
      :class="{ vacio: !fechaFormateada }"
      :disabled="disabled"
      :aria-expanded="abierto"
      aria-haspopup="dialog"
      @click="alternar"
    >
      <span class="trigger-text">{{ fechaFormateada || placeholder }}</span>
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
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    </button>

    <Transition name="popover-fade">
      <div v-if="abierto" class="date-popover" role="dialog" aria-label="Seleccionar fecha">
        <div class="cal-header">
          <button
            type="button"
            class="cal-nav"
            aria-label="Mes anterior"
            @click="cambiarMes(-1)"
          >
            ‹
          </button>
          <span class="cal-title">{{ tituloMes }}</span>
          <button
            type="button"
            class="cal-nav"
            aria-label="Mes siguiente"
            @click="cambiarMes(1)"
          >
            ›
          </button>
        </div>

        <div class="cal-weekdays" aria-hidden="true">
          <span v-for="dia in DIAS_SEMANA" :key="dia">{{ dia }}</span>
        </div>

        <div class="cal-grid">
          <button
            v-for="celda in celdasCalendario"
            :key="celda.iso"
            type="button"
            class="cal-day"
            :class="{
              fuera: !celda.esDelMes,
              hoy: celda.esHoy,
              seleccionado: celda.seleccionado,
            }"
            :disabled="celda.deshabilitado"
            :aria-pressed="celda.seleccionado"
            @click="seleccionarDia(celda)"
          >
            {{ celda.dia }}
          </button>
        </div>

        <div class="cal-footer">
          <button type="button" class="btn-foot btn-clear" @click="limpiar">Borrar</button>
          <button
            type="button"
            class="btn-foot btn-today"
            :disabled="hoyDeshabilitado"
            @click="seleccionarHoy"
          >
            Hoy
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.date-picker {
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

.date-picker.abierto .picker-trigger,
.picker-trigger:focus-visible {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 16%, transparent);
}

.trigger-icon {
  flex: 0 0 auto;
  color: var(--color-muted);
}

.date-popover {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 60;
  width: 296px;
  padding: 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 16px 38px rgb(15 35 45 / 14%);
}

.cal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.cal-title {
  color: var(--color-ink);
  font-family: var(--font-display, inherit);
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.cal-nav {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: #fff;
  color: var(--color-ink);
  font-size: 1.15rem;
  line-height: 1;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease, color 140ms ease;
}

.cal-nav:hover {
  border-color: var(--color-primary);
  background: var(--color-primary-soft, #e4f3f2);
  color: var(--color-primary);
}

.cal-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin-bottom: 0.35rem;
  text-align: center;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.2rem;
}

.cal-day {
  display: grid;
  place-items: center;
  height: 34px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--color-ink);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}

.cal-day.fuera {
  color: #b4c0c5;
  font-weight: 500;
}

.cal-day.hoy {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.cal-day:hover:not(:disabled):not(.seleccionado) {
  background: var(--color-primary-soft, #e4f3f2);
  color: var(--color-primary);
}

.cal-day.seleccionado {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: #fff;
  font-weight: 700;
}

.cal-day:disabled {
  color: #d2dbde;
  cursor: not-allowed;
  text-decoration: line-through;
}

.cal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.7rem;
  padding-top: 0.6rem;
  border-top: 1px solid #eef2f3;
}

.btn-foot {
  padding: 0.32rem 0.65rem;
  border: 0;
  border-radius: 7px;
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
  background: #f1f5f6;
  color: var(--color-ink);
}

.btn-today {
  background: var(--color-primary-soft, #e4f3f2);
  color: var(--color-primary);
}

.btn-today:disabled {
  opacity: 0.45;
  cursor: not-allowed;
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