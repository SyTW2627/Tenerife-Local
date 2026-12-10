<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { isAxiosError } from 'axios'
import { RouterLink } from 'vue-router'
import api from '@/api'
import SelectorImagen from '@/components/SelectorImagen.vue'
import CustomDatePicker from '@/components/CustomDatePicker.vue'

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
const archivosImagen = ref<File[]>([])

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

    if (archivosImagen.value.length > 0) {
      const formData = new FormData()
      for (const archivo of archivosImagen.value) {
        formData.append('imagenes', archivo)
      }
      const uploadRes = await api.post<{ urls: string[] }>('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      payload.imagenes = uploadRes.data.urls
    }

    const res = await api.post<{ message: string }>('/eventos', payload)
    mensajeExito.value = res.data.message

    titulo.value = ''
    tipo.value = 'evento local'
    fechaInicio.value = ''
    fechaFin.value = ''
    lugarReferencia.value = ''
    archivosImagen.value = []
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
            <CustomDatePicker id="fechaInicio" v-model="fechaInicio" required />
          </div>
          <div class="field">
            <label for="fechaFin">Fecha de fin *</label>
            <CustomDatePicker
              id="fechaFin"
              v-model="fechaFin"
              :min="fechaInicio || undefined"
              required
            />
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

        <SelectorImagen v-model="archivosImagen" :max="5" label="Fotografías del evento (opcional, máx. 5)" />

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
.crear-evento-page { max-width: 720px; margin: 0 auto; padding: 3rem 1.5rem; color: var(--color-ink); }
.form-card { background: #fff; border: 1px solid var(--color-border); border-radius: 16px; padding: 2rem; box-shadow: 0 12px 32px rgb(34 62 49 / 5%); }
.eyebrow { margin: 0 0 0.4rem; color: var(--color-primary); font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
h1 { margin: 0 0 0.5rem; font-size: 1.9rem; color: var(--color-ink); }
.subtitle { margin: 0 0 1.8rem; color: var(--color-muted); font-size: 0.95rem; }
.evento-form { display: grid; gap: 1.2rem; }
.field { display: flex; flex-direction: column; gap: 0.4rem; }
.field > label { font-size: 0.85rem; font-weight: 600; color: var(--color-text); }
input[type="text"], input[type="date"], select {
  padding: 0.7rem 0.85rem; border: 1px solid var(--color-border); border-radius: 8px; font: inherit; font-size: 0.92rem; background: #fff;
}
.row-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.actions { display: flex; justify-content: flex-end; gap: 0.8rem; margin-top: 0.5rem; }
.btn-primary { background: var(--color-primary); color: #fff; border: 0; padding: 0.75rem 1.4rem; border-radius: 9px; font-weight: 700; cursor: pointer; }
.btn-primary:disabled { opacity: 0.7; cursor: wait; }
.btn-secondary { padding: 0.75rem 1.2rem; border: 1px solid var(--color-border); border-radius: 9px; color: var(--color-muted); text-decoration: none; font-weight: 600; }
.alert { padding: 1rem; border-radius: 10px; font-size: 0.92rem; }
.alert-success { background: var(--color-success-bg); color: var(--color-success); border: 1px solid var(--color-success-border); }
.alert-error { background: var(--color-error-bg); color: var(--color-error); border: 1px solid var(--color-error-border); }
.link-volver { display: inline-block; margin-top: 0.75rem; color: var(--color-primary); font-weight: 700; }
@media (max-width: 600px) { .row-2 { grid-template-columns: 1fr; } }
</style>