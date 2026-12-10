<template>
  <section class="resenas-section" :aria-labelledby="resenasTitleId">
    <header class="section-heading">
      <div class="heading-left">
        <h3 :id="resenasTitleId">Reseñas</h3>
        <span class="review-count">{{ resenas.length }}</span>
      </div>
      <span v-if="hayMasResenas" class="showing-note">
        Mostrando las {{ limite }} más recientes
      </span>
    </header>

    <div v-if="!usuarioStore.usuario" class="login-prompt" role="note">
      <span class="login-icon" aria-hidden="true">💬</span>
      <p>
        <RouterLink to="/login">Inicia sesión</RouterLink> para publicar una reseña.
      </p>
    </div>

    <form v-if="usuarioStore.usuario" class="resena-form" @submit.prevent="enviarResena">
      <fieldset class="rating-field">
        <legend class="field-label">Tu valoración</legend>
        <div class="rating-picker" role="group" aria-label="Puntuación">
          <button
            v-for="n in 5"
            :key="n"
            class="rating-star"
            :class="{ 'is-selected': n <= nuevaResena.puntuacion }"
            type="button"
            :aria-label="`${n} ${n === 1 ? 'estrella' : 'estrellas'}`"
            :aria-pressed="nuevaResena.puntuacion === n"
            @click="nuevaResena.puntuacion = n"
          >
            ★
          </button>
        </div>
      </fieldset>
      <div class="form-group">
        <label class="field-label" :for="resenaInputId">Tu comentario</label>
        <textarea
          :id="resenaInputId"
          v-model="nuevaResena.comentario"
          rows="4"
          placeholder="¿Qué te pareció?"
          required
        ></textarea>
      </div>
      <button class="submit-button" type="submit">Publicar reseña</button>
    </form>

    <div class="lista-resenas">
      <div v-if="resenas.length === 0" class="sin-resenas">
        <span class="empty-star" aria-hidden="true">☆</span>
        <p>Aún no hay reseñas. ¡Sé la primera persona en opinar!</p>
      </div>

      <div v-else-if="resenasVisibles.length === 0" class="sin-resenas">
        <span class="empty-star" aria-hidden="true">☆</span>
        <p>No hay reseñas con esa valoración todavía.</p>
      </div>

      <article v-for="resena in resenasVisibles" :key="resena._id" class="resena-card">
        <div class="resena-header">
          <div class="resena-autor-bloque">
            <strong>{{ nombreAutor(resena.usuario) }}</strong>
            <time
              v-if="formatearFecha(resena.createdAt)"
              :datetime="resena.createdAt"
              class="resena-fecha"
            >
              {{ formatearFecha(resena.createdAt) }}
            </time>
          </div>
          <span class="review-stars" :aria-label="`${resena.puntuacion} de 5 estrellas`">
            <span aria-hidden="true">{{ '★'.repeat(resena.puntuacion) }}</span>
          </span>
        </div>
        <p>{{ resena.comentario }}</p>
      </article>
    </div>

    <div v-if="hayMasResenas && verTodasTo" class="ver-todas-wrap">
      <RouterLink :to="verTodasTo" class="btn-ver-todas">
        Ver todas las reseñas ({{ resenas.length }}) <span aria-hidden="true">→</span>
      </RouterLink>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useResenasStore, type Resena } from '@/stores/resenas'
import { useUsuarioStore } from '@/stores/usuario'

export type OrdenResenas = 'recientes' | 'antiguas' | 'mejor' | 'peor'

const props = withDefaults(
  defineProps<{
    referenciaId: string
    tipoReferencia: 'Lugar' | 'Evento'
    limite?: number
    verTodasTo?: string
    filtroPuntuacion?: number | null
    orden?: OrdenResenas
  }>(),
  {
    filtroPuntuacion: null,
    orden: 'recientes',
  },
)

const store = useResenasStore()
const usuarioStore = useUsuarioStore()
const resenaInputId = useId()
const resenasTitleId = `${resenaInputId}-title`

const clave = computed(() => `${props.tipoReferencia}:${props.referenciaId}`)
const resenas = computed(() => store.porReferencia[clave.value] ?? [])
const nuevaResena = ref({ puntuacion: 5, comentario: '' })

function timestamp(fecha?: string): number {
  if (!fecha) return 0
  const t = new Date(fecha).getTime()
  return Number.isNaN(t) ? 0 : t
}

const resenasProcesadas = computed(() => {
  const filtradas =
    props.filtroPuntuacion !== null
      ? resenas.value.filter((r) => r.puntuacion === props.filtroPuntuacion)
      : [...resenas.value]

  return filtradas.sort((a, b) => {
    if (props.orden === 'antiguas') return timestamp(a.createdAt) - timestamp(b.createdAt)
    if (props.orden === 'mejor') {
      return b.puntuacion - a.puntuacion || timestamp(b.createdAt) - timestamp(a.createdAt)
    }
    if (props.orden === 'peor') {
      return a.puntuacion - b.puntuacion || timestamp(b.createdAt) - timestamp(a.createdAt)
    }
    return timestamp(b.createdAt) - timestamp(a.createdAt)
  })
})

const resenasVisibles = computed(() =>
  props.limite && props.limite > 0
    ? resenasProcesadas.value.slice(0, props.limite)
    : resenasProcesadas.value,
)

const hayMasResenas = computed(() =>
  Boolean(props.limite && props.limite > 0 && resenasProcesadas.value.length > props.limite),
)

function nombreAutor(usuario: Resena['usuario']) {
  return typeof usuario === 'object' && usuario !== null
    ? usuario.nombre || 'Usuario anónimo'
    : 'Usuario anónimo'
}

function formatearFecha(fecha?: string) {
  if (!fecha) return null
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

watch(
  () => clave.value,
  () => store.cargarResenas(props.tipoReferencia, props.referenciaId),
  { immediate: true },
)

async function enviarResena() {
  if (!usuarioStore.usuario) {
    alert('Debes iniciar sesión para publicar una reseña.')
    return
  }

  const publicada = await store.publicarResena({
    usuario: usuarioStore.usuario.id,
    referenciaId: props.referenciaId,
    tipoReferencia: props.tipoReferencia,
    puntuacion: nuevaResena.value.puntuacion,
    comentario: nuevaResena.value.comentario,
  })

  if (publicada) nuevaResena.value.comentario = ''
}
</script>

<style scoped>
.resenas-section {
  margin-top: 1.5rem;
  color: var(--color-ink);
}

.section-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  margin-bottom: 1rem;
}

.heading-left {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.section-heading h3 {
  margin: 0;
  color: var(--color-ink);
  font-size: 1.1rem;
  font-weight: 750;
}

.review-count {
  display: inline-flex;
  min-width: 1.55rem;
  height: 1.55rem;
  align-items: center;
  justify-content: center;
  padding: 0 0.4rem;
  border-radius: 999px;
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: 0.78rem;
  font-weight: 700;
}

.showing-note {
  color: var(--color-muted);
  font-size: 0.84rem;
}

.resena-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  margin-bottom: 1.25rem;
  padding: 1.1rem;
  border: 1px solid #dfe8e8;
  border-radius: 1rem;
  background: #fbfdfd;
  box-shadow: 0 5px 16px rgb(27 55 68 / 5%);
}

.rating-field {
  min-width: 0;
  padding: 0;
  border: 0;
}

.field-label {
  display: block;
  margin-bottom: 0.45rem;
  color: #354c55;
  font-size: 0.88rem;
  font-weight: 700;
}

.rating-picker {
  display: flex;
  gap: 0.15rem;
}

.rating-star {
  padding: 0.15rem 0.25rem;
  border: 0;
  background: transparent;
  color: #c8d0d2;
  cursor: pointer;
  font-size: 1.65rem;
  line-height: 1;
  transition: color 0.15s ease, transform 0.15s ease;
}

.rating-star.is-selected,
.rating-star:hover {
  color: var(--color-star);
}

.rating-star:hover {
  transform: translateY(-2px);
}

.rating-star:focus-visible,
.submit-button:focus-visible,
.btn-ver-todas:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
  outline-offset: 3px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.form-group textarea {
  width: 100%;
  min-height: 6rem;
  resize: vertical;
  padding: 0.75rem 0.85rem;
  border: 1px solid #d5e0e1;
  border-radius: 0.7rem;
  background: white;
  color: var(--color-ink);
  font: inherit;
  line-height: 1.5;
}

.form-group textarea::placeholder {
  color: #87969a;
}

.form-group textarea:focus {
  border-color: var(--color-primary);
  outline: none;
  box-shadow: var(--focus-ring);
}

.submit-button {
  align-self: flex-start;
  min-height: 44px;
  padding: 0.65rem 1.3rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: white;
  cursor: pointer;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 700;
  transition: background-color 0.15s ease, transform 0.15s ease;
}

.submit-button:hover {
  transform: translateY(-1px);
  background: var(--color-primary-hover);
}

.resena-card {
  margin-bottom: 0.75rem;
  padding: 0.95rem 1rem;
  border: 1px solid #e3eaea;
  border-radius: 0.9rem;
  background: white;
}

.resena-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.55rem;
}

.resena-autor-bloque {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.15rem 0.6rem;
  min-width: 0;
}

.resena-header strong {
  color: var(--color-ink);
  font-weight: 700;
  overflow-wrap: anywhere;
}

.resena-fecha {
  color: #70808a;
  font-size: 0.8rem;
  font-weight: 500;
  white-space: nowrap;
}

.review-stars {
  flex: 0 0 auto;
  color: var(--color-star);
  letter-spacing: 0.08em;
}

.resena-card p {
  margin: 0;
  color: #52636b;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.ver-todas-wrap {
  margin-top: 1rem;
}

.btn-ver-todas {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  width: 100%;
  min-height: 44px;
  padding: 0.65rem 1.2rem;
  border: 1px solid var(--color-border-strong, #c9d8da);
  border-radius: var(--radius-pill);
  background: #fbfdfd;
  color: var(--color-primary);
  font-size: 0.92rem;
  font-weight: 700;
  text-decoration: none;
  transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}

.btn-ver-todas:hover {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  transform: translateY(-1px);
}

.sin-resenas {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.9rem 1rem;
  border: 1px dashed #cbd9d9;
  border-radius: 0.9rem;
  color: #65777d;
}

.sin-resenas p {
  margin: 0;
  line-height: 1.5;
}

.empty-star {
  color: #d79a2b;
  font-size: 1.5rem;
}

@media (max-width: 480px) {
  .resena-form {
    padding: 0.9rem;
  }

  .submit-button {
    width: 100%;
  }
}

.login-prompt {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 1.25rem;
  padding: 1rem 1.1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.login-icon {
  font-size: 1.3rem;
  flex-shrink: 0;
}

.login-prompt a {
  color: var(--color-primary);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>