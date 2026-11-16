<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import type { PerfilViajero } from '@/stores/usuario'

// Ahora recibimos y emitimos el perfil completo
const props = defineProps<{ modelValue: PerfilViajero }>()
const emit = defineEmits(['update:modelValue'])

const form = ref({
  entorno: '',
  ocio: '',
  compania: '',
  hijos: '',
  actividades: [] as string[],
  presupuesto: '' as 'bajo' | 'medio' | 'alto' | undefined,
  nivelMovilidad: '' as 'reducida' | 'estandar' | 'alta' | undefined
})

onMounted(() => {
  const perfil = props.modelValue || { gustos: [] }
  const gustos = perfil.gustos || []
  
  if (gustos.includes('Playa')) form.value.entorno = 'Playa'
  else if (gustos.includes('Montaña')) form.value.entorno = 'Montaña'
  
  if (gustos.includes('Ocio Temático')) form.value.ocio = 'Ocio Temático'
  else if (gustos.includes('Monumentos y Naturaleza')) form.value.ocio = 'Monumentos y Naturaleza'

  if (gustos.includes('Soltero')) form.value.compania = 'Soltero'
  else if (gustos.includes('Pareja')) form.value.compania = 'Pareja'

  if (gustos.includes('Sin Hijos')) form.value.hijos = 'Sin Hijos'
  else if (gustos.includes('Con Hijos')) form.value.hijos = 'Con Hijos'

  form.value.actividades = gustos.filter(g => 
    ['Deportes', 'Relax', 'Cultura', 'Gastronomía'].includes(g)
  )

  form.value.presupuesto = perfil.presupuesto
  form.value.nivelMovilidad = perfil.nivelMovilidad
})

watch(form, (newVal) => {
  const gustosAplanados = [
    newVal.entorno,
    newVal.ocio,
    newVal.compania,
    newVal.hijos,
    ...newVal.actividades
  ].filter(Boolean)
  
  // Emitimos el objeto completo que espera el backend
  emit('update:modelValue', {
    gustos: gustosAplanados,
    presupuesto: newVal.presupuesto || undefined,
    nivelMovilidad: newVal.nivelMovilidad || undefined
  })
}, { deep: true })
</script>

<template>
  <div class="cuestionario-card">
    <h3>Cuéntanos sobre ti</h3>
    <p class="subtitle">Esto nos ayudará a crear rutas y recomendaciones únicas para ti.</p>
    
    <!-- (Las 5 preguntas anteriores siguen igual) -->
    <div class="pregunta">
      <label>1. ¿Playa o Montaña?</label>
      <div class="opciones">
        <label><input type="radio" value="Playa" v-model="form.entorno" /> 🏖️ Playa</label>
        <label><input type="radio" value="Montaña" v-model="form.entorno" /> ⛰️ Montaña</label>
      </div>
    </div>

    <div class="pregunta">
      <label>2. ¿Qué tipo de ocio prefieres?</label>
      <div class="opciones">
        <label><input type="radio" value="Ocio Temático" v-model="form.ocio" /> 🎢 Parques acuáticos y cines</label>
        <label><input type="radio" value="Monumentos y Naturaleza" v-model="form.ocio" /> 🏛️ Monumentos y naturaleza</label>
      </div>
    </div>

    <div class="pregunta">
      <label>3. Estado civil / Compañía habitual:</label>
      <div class="opciones">
        <label><input type="radio" value="Soltero" v-model="form.compania" /> 🚶 Soltero/a</label>
        <label><input type="radio" value="Pareja" v-model="form.compania" /> 👫 En pareja</label>
      </div>
    </div>

    <div class="pregunta" v-if="form.compania === 'Pareja' || form.compania === 'Soltero'">
      <label>4. ¿Tienes hijos?</label>
      <div class="opciones">
        <label><input type="radio" value="Sin Hijos" v-model="form.hijos" /> No</label>
        <label><input type="radio" value="Con Hijos" v-model="form.hijos" /> 👶 Sí</label>
      </div>
    </div>

    <div class="pregunta">
      <label>5. ¿Qué te gusta hacer en tu tiempo libre?</label>
      <div class="opciones">
        <label><input type="checkbox" value="Deportes" v-model="form.actividades" /> 🏄 Deportes</label>
        <label><input type="checkbox" value="Relax" v-model="form.actividades" /> 🧘 Relax</label>
        <label><input type="checkbox" value="Cultura" v-model="form.actividades" /> 🎭 Cultura</label>
        <label><input type="checkbox" value="Gastronomía" v-model="form.actividades" /> 🍽️ Gastronomía</label>
      </div>
    </div>

    <!-- NUEVAS PREGUNTAS GLOBALES -->
    <hr class="divisor" />

    <div class="pregunta">
      <label>6. ¿Cuál es tu presupuesto habitual para las salidas?</label>
      <div class="opciones">
        <label><input type="radio" value="bajo" v-model="form.presupuesto" /> 💰 Bajo</label>
        <label><input type="radio" value="medio" v-model="form.presupuesto" /> 💰💰 Medio</label>
        <label><input type="radio" value="alto" v-model="form.presupuesto" /> 💰💰💰 Alto</label>
      </div>
    </div>

    <div class="pregunta">
      <label>7. ¿Necesitas opciones con accesibilidad (nivel de movilidad)?</label>
      <div class="opciones">
        <label><input type="radio" value="alta" v-model="form.nivelMovilidad" /> 🏃 Movilidad Alta (Senderos difíciles)</label>
        <label><input type="radio" value="estandar" v-model="form.nivelMovilidad" /> 🚶 Estándar</label>
        <label><input type="radio" value="reducida" v-model="form.nivelMovilidad" /> 🦽 Movilidad Reducida</label>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cuestionario-card { background: #f4f7f9; padding: 1.5rem; border-radius: 8px; margin: 1.5rem 0; text-align: left; }
.cuestionario-card h3 { margin-top: 0; color: #1a1a1a; }
.subtitle { color: #64748b; font-size: 0.9rem; margin-bottom: 1.5rem; }
.pregunta { margin-bottom: 1.5rem; }
.pregunta > label { font-weight: 600; display: block; margin-bottom: 0.8rem; color: #2c3e50; }
.opciones { display: flex; flex-wrap: wrap; gap: 1rem; }
.opciones label { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.95rem; background: white; padding: 0.5rem 1rem; border-radius: 6px; border: 1px solid #e2e8f0; transition: all 0.2s ease; }
.opciones label:hover { border-color: #025497; background: #f0f7ff; }
.divisor { border: 0; border-top: 1px solid #cbd5e1; margin: 2rem 0; }
</style>