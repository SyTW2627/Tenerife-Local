<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import type { PerfilViajero } from '@/stores/usuario'

const props = defineProps<{ modelValue: PerfilViajero }>()
const emit = defineEmits<{
  (e: 'update:modelValue', value: PerfilViajero): void
}>()

const OPCIONES_ENTORNO = ['Playa', 'Montaña'] as const
const OPCIONES_OCIO = ['Ocio Temático', 'Monumentos y Naturaleza'] as const
const OPCIONES_COMPANIA = ['Soltero', 'Pareja', 'Con amigos', 'En familia'] as const
const OPCIONES_ACTIVIDADES = ['Deportes', 'Relax', 'Cultura', 'Gastronomía'] as const

const form = ref({
  entornos: [] as string[],
  ocios: [] as string[],
  compania: '',
  hijos: '',
  actividades: [] as string[],
  presupuesto: undefined as PerfilViajero['presupuesto'],
  nivelMovilidad: undefined as PerfilViajero['nivelMovilidad'],
})

onMounted(() => {
  const perfil = props.modelValue || { gustos: [] }
  const gustos = perfil.gustos || []

  form.value.entornos = gustos.filter((g) =>
    (OPCIONES_ENTORNO as readonly string[]).includes(g),
  )
  form.value.ocios = gustos.filter((g) =>
    (OPCIONES_OCIO as readonly string[]).includes(g),
  )

  const companiaGuardada = gustos.find((g) =>
    (OPCIONES_COMPANIA as readonly string[]).includes(g),
  )
  form.value.compania = companiaGuardada ?? ''

  if (gustos.includes('Sin Hijos')) form.value.hijos = 'Sin Hijos'
  else if (gustos.includes('Con Hijos')) form.value.hijos = 'Con Hijos'

  form.value.actividades = gustos.filter((g) =>
    (OPCIONES_ACTIVIDADES as readonly string[]).includes(g),
  )

  form.value.presupuesto = perfil.presupuesto
  form.value.nivelMovilidad = perfil.nivelMovilidad
})

watch(
  form,
  (newVal) => {
    const gustosAplanados = Array.from(
      new Set(
        [
          ...newVal.entornos,
          ...newVal.ocios,
          newVal.compania,
          newVal.hijos,
          ...newVal.actividades,
        ].filter(Boolean),
      ),
    )

    emit('update:modelValue', {
      gustos: gustosAplanados,
      presupuesto: newVal.presupuesto || undefined,
      nivelMovilidad: newVal.nivelMovilidad || undefined,
    })
  },
  { deep: true },
)
</script>

<template>
  <div class="cuestionario-card">
    <h3>Cuéntanos sobre ti</h3>
    <p class="subtitle">Esto nos ayudará a crear rutas y recomendaciones únicas para ti.</p>

    <div class="pregunta">
      <label>1. ¿Playa o Montaña? <span class="hint">(Puedes elegir varias)</span></label>
      <div class="opciones">
        <label :class="{ seleccionada: form.entornos.includes('Playa') }">
          <input type="checkbox" value="Playa" v-model="form.entornos" /> 🏖️ Playa
        </label>
        <label :class="{ seleccionada: form.entornos.includes('Montaña') }">
          <input type="checkbox" value="Montaña" v-model="form.entornos" /> ⛰️ Montaña
        </label>
      </div>
    </div>

    <div class="pregunta">
      <label>2. ¿Qué tipo de ocio prefieres? <span class="hint">(Puedes elegir varios)</span></label>
      <div class="opciones">
        <label :class="{ seleccionada: form.ocios.includes('Ocio Temático') }">
          <input type="checkbox" value="Ocio Temático" v-model="form.ocios" /> 🎢 Parques acuáticos y ocio
        </label>
        <label :class="{ seleccionada: form.ocios.includes('Monumentos y Naturaleza') }">
          <input type="checkbox" value="Monumentos y Naturaleza" v-model="form.ocios" /> 🏛️ Monumentos y naturaleza
        </label>
      </div>
    </div>

    <div class="pregunta">
      <label>3. Compañía habitual:</label>
      <div class="opciones">
        <label :class="{ seleccionada: form.compania === 'Soltero' }">
          <input type="radio" value="Soltero" v-model="form.compania" /> 🚶 Solo/a
        </label>
        <label :class="{ seleccionada: form.compania === 'Pareja' }">
          <input type="radio" value="Pareja" v-model="form.compania" /> 👫 En pareja
        </label>
        <label :class="{ seleccionada: form.compania === 'Con amigos' }">
          <input type="radio" value="Con amigos" v-model="form.compania" /> 🎉 Con amigos
        </label>
        <label :class="{ seleccionada: form.compania === 'En familia' }">
          <input type="radio" value="En familia" v-model="form.compania" /> 👨‍👩‍👧‍👦 En familia
        </label>
      </div>
    </div>

    <div class="pregunta" v-if="form.compania">
      <label>4. ¿Sueles viajar con hijos?</label>
      <div class="opciones">
        <label :class="{ seleccionada: form.hijos === 'Sin Hijos' }">
          <input type="radio" value="Sin Hijos" v-model="form.hijos" /> No
        </label>
        <label :class="{ seleccionada: form.hijos === 'Con Hijos' }">
          <input type="radio" value="Con Hijos" v-model="form.hijos" /> 👶 Sí
        </label>
      </div>
    </div>

    <div class="pregunta">
      <label>5. ¿Qué te gusta hacer en tu tiempo libre? <span class="hint">(Puedes elegir varios)</span></label>
      <div class="opciones">
        <label :class="{ seleccionada: form.actividades.includes('Deportes') }">
          <input type="checkbox" value="Deportes" v-model="form.actividades" /> 🏄 Deportes
        </label>
        <label :class="{ seleccionada: form.actividades.includes('Relax') }">
          <input type="checkbox" value="Relax" v-model="form.actividades" /> 🧘 Relax
        </label>
        <label :class="{ seleccionada: form.actividades.includes('Cultura') }">
          <input type="checkbox" value="Cultura" v-model="form.actividades" /> 🎭 Cultura
        </label>
        <label :class="{ seleccionada: form.actividades.includes('Gastronomía') }">
          <input type="checkbox" value="Gastronomía" v-model="form.actividades" /> 🍽️ Gastronomía
        </label>
      </div>
    </div>

    <hr class="divisor" />

    <div class="pregunta">
      <label>6. ¿Cuál es tu presupuesto habitual para las salidas?</label>
      <div class="opciones">
        <label :class="{ seleccionada: form.presupuesto === 'bajo' }">
          <input type="radio" value="bajo" v-model="form.presupuesto" /> 💰 Bajo
        </label>
        <label :class="{ seleccionada: form.presupuesto === 'medio' }">
          <input type="radio" value="medio" v-model="form.presupuesto" /> 💰💰 Medio
        </label>
        <label :class="{ seleccionada: form.presupuesto === 'alto' }">
          <input type="radio" value="alto" v-model="form.presupuesto" /> 💰💰💰 Alto
        </label>
      </div>
    </div>

    <div class="pregunta">
      <label>7. ¿Necesitas opciones con accesibilidad (nivel de movilidad)?</label>
      <div class="opciones">
        <label :class="{ seleccionada: form.nivelMovilidad === 'alta' }">
          <input type="radio" value="alta" v-model="form.nivelMovilidad" /> 🏃 Movilidad Alta (Senderos difíciles)
        </label>
        <label :class="{ seleccionada: form.nivelMovilidad === 'estandar' }">
          <input type="radio" value="estandar" v-model="form.nivelMovilidad" /> 🚶 Estándar
        </label>
        <label :class="{ seleccionada: form.nivelMovilidad === 'reducida' }">
          <input type="radio" value="reducida" v-model="form.nivelMovilidad" /> 🦽 Movilidad Reducida
        </label>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cuestionario-card {
  margin: 1.25rem 0;
  padding: clamp(1.25rem, 3vw, 1.75rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  text-align: left;
}

.cuestionario-card h3 {
  margin: 0;
  font-size: var(--text-xl);
}

.subtitle {
  margin: 0.35rem 0 1.5rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.pregunta {
  margin-bottom: 1.5rem;
}

.pregunta > label {
  display: block;
  margin-bottom: 0.75rem;
  color: var(--color-ink);
  font-weight: 700;
}

.hint {
  color: var(--color-subtle);
  font-size: var(--text-sm);
  font-weight: 500;
}

.opciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.opciones label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.opciones label:hover {
  border-color: var(--color-primary);
  transform: translateY(-1px);
}

.opciones input {
  accent-color: var(--color-primary);
}

.opciones label.seleccionada {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
  font-weight: 700;
}

.divisor {
  margin: 2rem 0;
  border: 0;
  border-top: 1px solid var(--color-border);
}
</style>
