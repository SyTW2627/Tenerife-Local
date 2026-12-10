<script setup lang="ts">
import { ref } from 'vue'
import { isAxiosError } from 'axios'
import { RouterLink } from 'vue-router'
import api from '@/api'
import { CATEGORIAS_TAXONOMIA, type CategoriaTaxonomia, 
  ZONAS_TENERIFE, type ZonaTenerife, OPCIONES_PRESUPUESTO, 
  ETIQUETAS_PRESUPUESTO, OPCIONES_ACCESIBILIDAD, ETIQUETAS_ACCESIBILIDAD, 
  type Presupuesto, type AccesibilidadLugar } from '@/constants/taxonomia'
import SelectorImagen from '@/components/SelectorImagen.vue'
import CustomTimePicker from '@/components/CustomTimePicker.vue'

const categoriasDisponibles = CATEGORIAS_TAXONOMIA

const nombre = ref('')
const descripcion = ref('')
const etiquetaVisual = ref<'rojo' | 'turquesa'>('turquesa')
const categorias = ref<CategoriaTaxonomia[]>([])
const direccion = ref('')
const horarioApertura = ref('')
const horarioCierre = ref('')
const tiempoEstimadoVisita = ref<number | null>(null)
const zona = ref<ZonaTenerife | ''>('')
const presupuesto = ref<Presupuesto | ''>('')
const accesibilidad = ref<AccesibilidadLugar | ''>('')

const enviando = ref(false)
const mensajeExito = ref('')
const mensajeError = ref('')

const archivosImagen = ref<File[]>([])

async function enviarLugar() {
  mensajeError.value = ''
  mensajeExito.value = ''
  enviando.value = true

  try {
    const payload: Record<string, unknown> = {
      nombre: nombre.value.trim(),
      descripcion: descripcion.value.trim(),
      etiquetaVisual: etiquetaVisual.value,
      categorias: categorias.value,
      direccion: direccion.value.trim() || undefined,
      zona: zona.value || undefined,
      presupuesto: presupuesto.value || undefined,
      accesibilidad: accesibilidad.value || undefined,
    }

    if (horarioApertura.value || horarioCierre.value || tiempoEstimadoVisita.value) {
      payload.datosLogisticos = {
        horarioApertura: horarioApertura.value || undefined,
        horarioCierre: horarioCierre.value || undefined,
        tiempoEstimadoVisita: tiempoEstimadoVisita.value || undefined,
      }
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

    const res = await api.post<{ message: string }>('/lugares', payload)
    mensajeExito.value = res.data.message

    // Limpiamos el formulario
    nombre.value = ''
    descripcion.value = ''
    categorias.value = []
    direccion.value = ''
    horarioApertura.value = ''
    horarioCierre.value = ''
    tiempoEstimadoVisita.value = null
    zona.value = ''
    presupuesto.value = ''
    accesibilidad.value = ''
    archivosImagen.value = []
  } catch (error) {
    mensajeError.value = isAxiosError<{ message?: string }>(error)
      ? (error.response?.data?.message ?? 'No se pudo enviar el lugar.')
      : 'No se pudo enviar el lugar.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <section class="crear-lugar-page">
    <div class="form-card">
      <p class="eyebrow">Colabora con la comunidad</p>
      <h1>Proponer un nuevo lugar</h1>
      <p class="subtitle">
        Comparte un rincón de Tenerife. Un administrador lo revisará antes de publicarlo.
      </p>

      <div v-if="mensajeExito" class="alert alert-success" role="status">
        <p>{{ mensajeExito }}</p>
        <RouterLink to="/lugares" class="link-volver">Volver a lugares</RouterLink>
      </div>

      <form v-else class="lugar-form" @submit.prevent="enviarLugar">
        <div class="field">
          <label for="nombre">Nombre del lugar *</label>
          <input id="nombre" v-model="nombre" type="text" required placeholder="Ej: Playa de Benijo" />
        </div>

        <div class="field">
          <label for="descripcion">Descripción *</label>
          <textarea
            id="descripcion"
            v-model="descripcion"
            rows="4"
            required
            placeholder="Cuéntanos qué hace especial a este sitio..."
          ></textarea>
        </div>

        <div class="field">
          <label>Tipo de lugar *</label>
          <div class="radio-group">
            <label>
              <input type="radio" value="turquesa" v-model="etiquetaVisual" />
              Joya local (menos conocido)
            </label>
            <label>
              <input type="radio" value="rojo" v-model="etiquetaVisual" />
              Imprescindible (muy popular)
            </label>
          </div>
        </div>

        <div class="field">
          <label>Categorías</label>
          <div class="chips-group">
            <label v-for="cat in categoriasDisponibles" :key="cat" class="chip">
              <input type="checkbox" :value="cat" v-model="categorias" />
              {{ cat }}
            </label>
          </div>
        </div>

        <div class="field">
          <label for="zona">Zona de la isla</label>
          <select id="zona" v-model="zona">
            <option value="">Selecciona una zona (opcional)</option>
            <option v-for="z in ZONAS_TENERIFE" :key="z" :value="z">{{ z }}</option>
          </select>
        </div>

        <div class="field">
          <label for="direccion">Dirección o zona (opcional)</label>
          <input id="direccion" v-model="direccion" type="text" placeholder="Ej: Taganana, Santa Cruz" />
        </div>

        <div class="row-2">
          <div class="field">
            <label for="presupuesto">Presupuesto orientativo</label>
            <select id="presupuesto" v-model="presupuesto">
              <option value="">Sin especificar</option>
              <option v-for="p in OPCIONES_PRESUPUESTO" :key="p" :value="p">
                {{ ETIQUETAS_PRESUPUESTO[p] }}
              </option>
            </select>
          </div>
          <div class="field">
            <label for="accesibilidad">Accesibilidad</label>
            <select id="accesibilidad" v-model="accesibilidad">
              <option value="">Sin especificar</option>
              <option v-for="a in OPCIONES_ACCESIBILIDAD" :key="a" :value="a">
                {{ ETIQUETAS_ACCESIBILIDAD[a] }}
              </option>
            </select>
          </div>
        </div>

        <div class="row-3">
          <div class="field">
            <label for="apertura">Apertura</label>
            <CustomTimePicker id="apertura" v-model="horarioApertura" />
          </div>
          <div class="field">
            <label for="cierre">Cierre</label>
            <CustomTimePicker id="cierre" v-model="horarioCierre" />
          </div>
          <div class="field">
            <label for="tiempo">Tiempo (min)</label>
            <input id="tiempo" v-model.number="tiempoEstimadoVisita" type="number" min="5" placeholder="60" />
          </div>
        </div>

        <SelectorImagen v-model="archivosImagen" :max="5" label="Fotografías del lugar (opcional, máx. 5)" />

        <p v-if="mensajeError" class="alert alert-error" role="alert">{{ mensajeError }}</p>

        <div class="actions">
          <RouterLink to="/lugares" class="btn-secondary">Cancelar</RouterLink>
          <button type="submit" class="btn-primary" :disabled="enviando">
            {{ enviando ? 'Enviando...' : 'Enviar para revisión' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.crear-lugar-page { max-width: 720px; margin: 0 auto; padding: 3rem 1.5rem; color: var(--color-ink); }
.form-card { background: #fff; border: 1px solid var(--color-border); border-radius: 16px; padding: 2rem; box-shadow: 0 12px 32px rgb(34 62 49 / 5%); }
.eyebrow { margin: 0 0 0.4rem; color: var(--color-primary); font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
h1 { margin: 0 0 0.5rem; font-size: 1.9rem; color: var(--color-ink); }
.subtitle { margin: 0 0 1.8rem; color: var(--color-muted); font-size: 0.95rem; }
.lugar-form { display: grid; gap: 1.2rem; }
.field { display: flex; flex-direction: column; gap: 0.4rem; }
.field > label { font-size: 0.85rem; font-weight: 600; color: var(--color-text); }
input[type="text"], input[type="time"], input[type="number"], select, textarea {
  padding: 0.7rem 0.85rem; border: 1px solid var(--color-border); border-radius: 8px; font: inherit; font-size: 0.92rem;
}
.radio-group, .chips-group { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.chip, .radio-group label {
  display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.45rem 0.8rem;
  border: 1px solid var(--color-border); border-radius: 8px; background: #f8faf9; cursor: pointer; font-size: 0.88rem;
}
.row-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.row-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
.actions { display: flex; justify-content: flex-end; gap: 0.8rem; margin-top: 0.5rem; }
.btn-primary { background: var(--color-primary); color: #fff; border: 0; padding: 0.75rem 1.4rem; border-radius: 9px; font-weight: 700; cursor: pointer; }
.btn-primary:disabled { opacity: 0.7; cursor: wait; }
.btn-secondary { padding: 0.75rem 1.2rem; border: 1px solid var(--color-border); border-radius: 9px; color: var(--color-muted); text-decoration: none; font-weight: 600; }
.alert { padding: 1rem; border-radius: 10px; font-size: 0.92rem; }
.alert-success { background: var(--color-success-bg); color: var(--color-success); border: 1px solid var(--color-success-border); }
.alert-error { background: var(--color-error-bg); color: var(--color-error); border: 1px solid var(--color-error-border); }
.link-volver { display: inline-block; margin-top: 0.75rem; color: var(--color-primary); font-weight: 700; }
@media (max-width: 600px) { .row-2, .row-3 { grid-template-columns: 1fr; } }
</style>