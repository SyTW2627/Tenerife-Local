<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { isAxiosError } from 'axios'
import { RouterLink } from 'vue-router'
import api from '@/api'

interface LugarSimple {
  _id: string
  nombre: string
}

const titulo = ref('')
const tipo = ref<'festividad' | 'actividad cultural' | 'evento local' | 'evento deportivo' | 'gastronomía'>('evento local')
const fechaInicio = ref('')
const fechaFin = ref('')
const lugarReferencia = ref('')

const lugares = ref<LugarSimple[]>([])
const enviando = ref(false)
const mensajeExito = ref('')
const mensajeError = ref('')

onMounted(async () => {
  try {
    const res = await api.get<LugarSimple[]>('/lugares')
    lugares.value = res.data
  } catch {
    // Si falla la carga de lugares, el formulario sigue funcionando sin lugarReferencia
  }
})

async function enviarEvento() {
  mensajeError.value = ''
  mensajeExito.value = ''

  if (fechaFin.value < fechaInicio.value) {
    mensajeError.value = 'La fecha de fin no puede ser anterior a la fecha de inicio.'
    return
  }

  enviando.value = true
  try {
    const payload: Record<string, unknown> = {
      titulo: titulo.value.trim(),
      tipo: tipo.value,
      fechaInicio: fechaInicio.value,
      fechaFin: fechaFin.value,
    }

    if (lugarReferencia.value) {
      payload.lugarReferencia = lugarReferencia.value
    }

    const res = await api.post<{ message: string }>('/eventos', payload)
    mensajeExito.value = res.data.message

    titulo.value = ''
    tipo.value = 'evento local'
    fechaInicio.value = ''
    fechaFin.value = ''
    lugarReferencia.value = ''
  } catch (error) {
    mensajeError.value = isAxiosError<{ message?: string }>(error)
      ? (error.response?.data?.message ?? 'No se pudo enviar el evento.')
      : 'No se pudo enviar el evento.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <section class="crear-evento-page">
    <div class="form-card">
      <p class="eyebrow">Colabora con la comunidad</p>
      <h1>Proponer un nuevo evento</h1>
      <p class="subtitle">
        Comparte una festividad o actividad en Tenerife. Un administrador la revisará antes de publicarla.
      </p>

      <div v-if="mensajeExito" class="alert alert-success" role="status">
        <p>{{ mensajeExito }}</p>
        <RouterLink to="/eventos" class="link-volver">Volver a eventos</RouterLink>
      </div>

      <form v-else class="evento-form" @submit.prevent="enviarEvento">
        <div class="field">
          <label for="titulo">Título del evento *</label>
          <input id="titulo" v-model="titulo" type="text" required placeholder="Ej: Romería de San Benito" />
        </div>

        <div class="field">
          <label for="tipo">Tipo de evento *</label>
          <select id="tipo" v-model="tipo" required>
            <option value="festividad">Festividad</option>
            <option value="actividad cultural">Actividad cultural</option>
            <option value="evento local">Evento local</option>
            <option value="evento deportivo">Evento deportivo</option>
            <option value="gastronomía">Gastronomía</option>
          </select>
        </div>

        <div class="row-2">
          <div class="field">
            <label for="fechaInicio">Fecha de inicio *</label>
            <input id="fechaInicio" v-model="fechaInicio" type="date" required />
          </div>
          <div class="field">
            <label for="fechaFin">Fecha de fin *</label>
            <input id="fechaFin" v-model="fechaFin" type="date" required />
          </div>
        </div>

        <div class="field">
          <label for="lugar">Lugar asociado (opcional)</label>
          <select id="lugar" v-model="lugarReferencia">
            <option value="">Sin lugar específico / Por confirmar</option>
            <option v-for="lugar in lugares" :key="lugar._id" :value="lugar._id">
              {{ lugar.nombre }}
            </option>
          </select>
        </div>

        <p v-if="mensajeError" class="alert alert-error" role="alert">{{ mensajeError }}</p>

        <div class="actions">
          <RouterLink to="/eventos" class="btn-secondary">Cancelar</RouterLink>
          <button type="submit" class="btn-primary" :disabled="enviando">
            {{ enviando ? 'Enviando...' : 'Enviar para revisión' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.crear-evento-page { max-width: 720px; margin: 0 auto; padding: 3rem 1.5rem; color: #23332d; }
.form-card { background: #fff; border: 1px solid #e6ece8; border-radius: 16px; padding: 2rem; box-shadow: 0 12px 32px rgb(34 62 49 / 5%); }
.eyebrow { margin: 0 0 0.4rem; color: #287452; font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
h1 { margin: 0 0 0.5rem; font-size: 1.9rem; color: #1d2b26; }
.subtitle { margin: 0 0 1.8rem; color: #65736d; font-size: 0.95rem; }
.evento-form { display: grid; gap: 1.2rem; }
.field { display: flex; flex-direction: column; gap: 0.4rem; }
.field > label { font-size: 0.85rem; font-weight: 600; color: #33453b; }
input[type="text"], input[type="date"], select {
  padding: 0.7rem 0.85rem; border: 1px solid #dce5df; border-radius: 8px; font: inherit; font-size: 0.92rem; background: #fff;
}
.row-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.actions { display: flex; justify-content: flex-end; gap: 0.8rem; margin-top: 0.5rem; }
.btn-primary { background: #287452; color: #fff; border: 0; padding: 0.75rem 1.4rem; border-radius: 9px; font-weight: 700; cursor: pointer; }
.btn-primary:disabled { opacity: 0.7; cursor: wait; }
.btn-secondary { padding: 0.75rem 1.2rem; border: 1px solid #dce5df; border-radius: 9px; color: #65736d; text-decoration: none; font-weight: 600; }
.alert { padding: 1rem; border-radius: 10px; font-size: 0.92rem; }
.alert-success { background: #e6f4eb; color: #1f5c41; }
.alert-error { background: #fde9e7; color: #9c3025; }
.link-volver { display: inline-block; margin-top: 0.75rem; color: #287452; font-weight: 700; }
@media (max-width: 600px) { .row-2 { grid-template-columns: 1fr; } }
</style>