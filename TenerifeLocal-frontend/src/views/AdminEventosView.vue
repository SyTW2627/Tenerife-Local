<script setup lang="ts">
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { onMounted, ref } from 'vue'
import api from '@/api'

interface EventoPendiente {
  _id: string
  titulo: string
  descripcion?: string
  tipo?: string
  fechaInicio: string
  fechaFin: string
  imagenes?: string[]
  lugarReferencia?: { _id: string; nombre: string } | null
  creadoPor?: { nombre: string; email: string }
}

const pendientes = ref<EventoPendiente[]>([])
const cargando = ref(false)
const error = ref('')
const procesandoId = ref<string | null>(null)
const imagenesFallidas = ref<Record<string, boolean>>({})

function imagenesValidas(imagenes?: string[]) {
  if (!Array.isArray(imagenes)) return []
  return imagenes.filter((url) => typeof url === 'string' && url.trim() !== '')
}

function marcarImagenFallida(url: string) {
  imagenesFallidas.value = { ...imagenesFallidas.value, [url]: true }
}

function formatearFecha(fecha: string) {
  const f = new Date(fecha)
  if (Number.isNaN(f.getTime())) return 'Fecha por confirmar'
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' }).format(f)
}

async function cargarPendientes() {
  cargando.value = true
  error.value = ''
  try {
    const res = await api.get<EventoPendiente[]>('/eventos/pendientes')
    pendientes.value = res.data
  } catch {
    error.value = 'No se pudieron cargar los eventos pendientes.'
  } finally {
    cargando.value = false
  }
}

async function cambiarEstado(id: string, estado: 'aprobado' | 'rechazado') {
  procesandoId.value = id
  try {
    await api.patch(`/eventos/${id}/estado`, { estado })
    pendientes.value = pendientes.value.filter((e) => e._id !== id)
  } catch {
    alert('Error al actualizar el estado del evento.')
  } finally {
    procesandoId.value = null
  }
}

onMounted(cargarPendientes)
</script>

<template>
  <section class="admin-page">
    <header class="admin-header">
      <p class="eyebrow">Panel de administración</p>
      <h1>Eventos pendientes de verificación</h1>
      <p>Revisa que la información y las fotografías sean reales y respetuosas antes de publicarlas.</p>
    </header>

    <SkeletonLoader v-if="cargando" variant="cards" :count="3" label="Cargando propuestas..." />
    <p v-else-if="error" class="status error">{{ error }}</p>
    <p v-else-if="pendientes.length === 0" class="status">
      No hay eventos pendientes de revisión ahora mismo.
    </p>

    <ul v-else class="pendientes-list">
      <li v-for="evento in pendientes" :key="evento._id" class="pendiente-card">
        <div class="card-top">
          <h2>{{ evento.titulo }}</h2>
          <span v-if="evento.tipo" class="badge">{{ evento.tipo }}</span>
        </div>

        <p class="autor" v-if="evento.creadoPor">
          Propuesto por: <strong>{{ evento.creadoPor.nombre }}</strong> ({{ evento.creadoPor.email }})
        </p>

        <p v-if="evento.descripcion" class="descripcion">{{ evento.descripcion }}</p>

        <p class="detalles">
          📅 {{ formatearFecha(evento.fechaInicio) }}
          <template v-if="formatearFecha(evento.fechaInicio) !== formatearFecha(evento.fechaFin)">
            – {{ formatearFecha(evento.fechaFin) }}
          </template>
        </p>

        <p v-if="evento.lugarReferencia" class="detalles">
          📍 {{ evento.lugarReferencia.nombre }}
        </p>

        <div v-if="imagenesValidas(evento.imagenes).length > 0" class="media-review">
          <p class="media-label">Fotografía adjunta (vista completa sin recortes)</p>
          <div class="media-grid">
            <figure
              v-for="(url, idx) in imagenesValidas(evento.imagenes)"
              :key="`${evento._id}-img-${idx}`"
              class="media-item"
            >
              <a
                v-if="!imagenesFallidas[url]"
                :href="url"
                target="_blank"
                rel="noopener noreferrer"
                class="media-frame"
                title="Abrir imagen completa en una pestaña nueva"
              >
                <img
                  :src="url"
                  :alt="`Fotografía propuesta para ${evento.titulo}`"
                  loading="lazy"
                  @error="marcarImagenFallida(url)"
                />
              </a>
              <p v-else class="media-error">No se pudo cargar esta imagen ({{ url }}).</p>
              <figcaption v-if="!imagenesFallidas[url]">
                <a :href="url" target="_blank" rel="noopener noreferrer" class="media-open-link">
                  Ver a tamaño real ↗
                </a>
              </figcaption>
            </figure>
          </div>
        </div>
        <p v-else class="sin-imagen">
          Sin fotografía adjunta (se mostrará la portada por defecto).
        </p>

        <div class="card-actions">
          <button
            type="button"
            class="btn-aprobar"
            :disabled="procesandoId === evento._id"
            @click="cambiarEstado(evento._id, 'aprobado')"
          >
            ✓ Aprobar y publicar
          </button>
          <button
            type="button"
            class="btn-rechazar"
            :disabled="procesandoId === evento._id"
            @click="cambiarEstado(evento._id, 'rechazado')"
          >
            ✕ Rechazar
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.admin-page { max-width: 900px; margin: 0 auto; padding: 3rem 1.5rem; color: var(--color-ink); }
.eyebrow { margin: 0 0 0.4rem; color: var(--color-primary); font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
.admin-header h1 { margin: 0 0 0.5rem; }
.admin-header p { color: var(--color-muted); }
.status { padding: 1.5rem; background: #f4f7f9; border-radius: 10px; }
.status.error { background: var(--color-error-bg); color: var(--color-error); border: 1px solid var(--color-error-border); }
.pendientes-list { list-style: none; padding: 0; margin: 1.5rem 0 0; display: grid; gap: 1.25rem; }
.pendiente-card { background: #fff; border: 1px solid var(--color-border); border-radius: 14px; padding: 1.5rem; box-shadow: 0 4px 14px rgb(0 0 0 / 4%); }
.card-top { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.card-top h2 { margin: 0; font-size: 1.3rem; }
.badge { padding: 0.3rem 0.7rem; border-radius: 999px; background: #e1f5f2; color: #176f67; font-size: 0.78rem; font-weight: 600; text-transform: capitalize; }
.autor { margin: 0.4rem 0 0.8rem; font-size: 0.85rem; color: var(--color-muted); }
.descripcion { margin: 0 0 0.8rem; line-height: 1.55; }
.detalles { margin: 0 0 0.6rem; font-size: 0.92rem; color: #4a5a51; }

.media-review { margin: 1rem 0 0; padding-top: 0.9rem; border-top: 1px solid #eef2f3; }
.media-label { margin: 0 0 0.6rem; font-size: 0.8rem; font-weight: 700; color: var(--color-muted); text-transform: uppercase; letter-spacing: 0.04em; }
.media-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.85rem; }
.media-item { margin: 0; display: flex; flex-direction: column; gap: 0.4rem; }
.media-frame {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 220px;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: #f1f5f6;
}
.media-frame img { width: 100%; height: 100%; object-fit: contain; display: block; }
.media-open-link { font-size: 0.82rem; font-weight: 650; color: var(--color-primary); text-decoration: none; }
.media-open-link:hover { text-decoration: underline; }
.media-error { margin: 0; padding: 0.75rem; border-radius: 8px; background: var(--color-error-bg); color: var(--color-error); font-size: 0.84rem; }
.sin-imagen { margin: 0.9rem 0 0; padding: 0.65rem 0.85rem; border: 1px dashed var(--color-border); border-radius: 8px; background: #f8fafb; color: var(--color-muted); font-size: 0.84rem; }

.card-actions { display: flex; gap: 0.8rem; margin-top: 1.2rem; }
.btn-aprobar { background: var(--color-primary); color: #fff; border: 0; padding: 0.6rem 1.1rem; border-radius: 8px; font-weight: 700; cursor: pointer; }
.btn-rechazar { background: #fff; color: #9c3025; border: 1px solid #e5b4af; padding: 0.6rem 1.1rem; border-radius: 8px; font-weight: 700; cursor: pointer; }
.btn-aprobar:disabled, .btn-rechazar:disabled { opacity: 0.6; cursor: wait; }
</style>