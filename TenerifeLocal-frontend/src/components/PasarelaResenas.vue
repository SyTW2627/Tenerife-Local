<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import api from '@/api'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { useLugaresStore, type Lugar } from '@/stores/lugares'

interface ResumenLugar {
  referenciaId: string
  promedio: number
  total: number
}

interface LugarEnPasarela {
  lugar: Lugar
  resumen?: ResumenLugar
}

function esResumenLugar(value: unknown): value is ResumenLugar {
  if (typeof value !== 'object' || value === null) return false
  const resumen = value as Record<string, unknown>

  return (
    typeof resumen.referenciaId === 'string' &&
    typeof resumen.promedio === 'number' &&
    Number.isFinite(resumen.promedio) &&
    resumen.promedio >= 1 &&
    resumen.promedio <= 5 &&
    typeof resumen.total === 'number' &&
    Number.isInteger(resumen.total) &&
    resumen.total > 0
  )
}

const lugaresStore = useLugaresStore()
const seleccionados = ref<LugarEnPasarela[]>([])
const indiceActual = ref(0)
const seleccionAleatoria = ref(false)
const cargando = ref(true)
const error = ref<string | null>(null)

const lugarActual = computed(() => seleccionados.value[indiceActual.value])

function mezclar<T>(elementos: T[]): T[] {
  const resultado = [...elementos]
  for (let indice = resultado.length - 1; indice > 0; indice -= 1) {
    const aleatorio = Math.floor(Math.random() * (indice + 1))
    const elementoActual = resultado[indice]!
    resultado[indice] = resultado[aleatorio]!
    resultado[aleatorio] = elementoActual
  }
  return resultado
}

async function cargarPasarela() {
  cargando.value = true
  error.value = null

  try {
    if (lugaresStore.lugares.length === 0) {
      await lugaresStore.obtenerLugares()
    }

    if (lugaresStore.lugares.length === 0) {
      if (lugaresStore.error) throw new Error(lugaresStore.error)
      seleccionados.value = []
      return
    }

    const respuesta = await api.get<unknown>('/resenas/resumen/lugares')
    if (!Array.isArray(respuesta.data) || !respuesta.data.every(esResumenLugar)) {
      throw new Error('La API no devolvió un resumen válido de reseñas.')
    }

    const resumenes = new Map(respuesta.data.map((resumen) => [resumen.referenciaId, resumen]))
    const valorados = lugaresStore.lugares
      .flatMap((lugar) => {
        const resumen = resumenes.get(lugar._id)
        return resumen ? [{ lugar, resumen }] : []
      })
      .sort((a, b) => b.resumen.promedio - a.resumen.promedio || b.resumen.total - a.resumen.total)

    if (valorados.length >= 3) {
      seleccionados.value = valorados.slice(0, 3)
      seleccionAleatoria.value = false
    } else {
      seleccionados.value = mezclar(lugaresStore.lugares)
        .slice(0, 3)
        .map((lugar) => {
          const resumen = resumenes.get(lugar._id)
          return resumen ? { lugar, resumen } : { lugar }
        })
      seleccionAleatoria.value = true
    }

    indiceActual.value = 0
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo cargar la pasarela de lugares.'
  } finally {
    cargando.value = false
  }
}

function cambiarLugar(direccion: number) {
  const total = seleccionados.value.length
  if (total === 0) return
  indiceActual.value = (indiceActual.value + direccion + total) % total
}

function estrellas(promedio: number): string {
  const llenas = Math.round(promedio)
  return `${'★'.repeat(llenas)}${'☆'.repeat(5 - llenas)}`
}

onMounted(cargarPasarela)
</script>

<template>
  <section class="pasarela" aria-labelledby="pasarela-titulo">
    <header class="pasarela-heading">
      <p class="eyebrow">Recomendaciones de la comunidad</p>
      <h2 id="pasarela-titulo">
        {{ seleccionAleatoria ? 'Lugares para descubrir' : 'Los 3 lugares mejor valorados' }}
      </h2>
      <p v-if="seleccionAleatoria">
        Aún no hay tres lugares con reseñas. Aquí tienes una selección aleatoria.
      </p>
    </header>

    <SkeletonLoader v-if="cargando" variant="carousel" label="Cargando lugares..." />

    <div v-else-if="error" class="estado error" role="alert">
      <p>No se pudo cargar la pasarela: {{ error }}</p>
      <button type="button" @click="cargarPasarela">Intentar de nuevo</button>
    </div>

    <p v-else-if="seleccionados.length === 0" class="estado">Todavía no hay lugares disponibles.</p>

    <div v-else class="contenido-pasarela" aria-live="polite">
      <button
        v-if="seleccionados.length > 1"
        class="control"
        type="button"
        aria-label="Lugar anterior"
        @click="cambiarLugar(-1)"
      >
        ‹
      </button>

      <article v-if="lugarActual" class="lugar-card">
        <p class="posicion">
          {{
            seleccionAleatoria
              ? 'Selección aleatoria'
              : `Lugar ${indiceActual + 1} de los mejor valorados`
          }}
        </p>
        <h3>{{ lugarActual.lugar.nombre }}</h3>
        <p class="descripcion">{{ lugarActual.lugar.descripcion }}</p>
        <div v-if="lugarActual.resumen" class="valoracion">
          <span
            class="estrellas"
            :aria-label="`${lugarActual.resumen.promedio.toFixed(1)} de 5 estrellas`"
          >
            {{ estrellas(lugarActual.resumen.promedio) }}
          </span>
          <span>
            {{ lugarActual.resumen.promedio.toFixed(1) }} / 5 · {{ lugarActual.resumen.total }}
            {{ lugarActual.resumen.total === 1 ? 'reseña' : 'reseñas' }}
          </span>
        </div>
        <p v-else class="sin-resenas">Aún no tiene reseñas.</p>
        <RouterLink :to="`/lugares/${lugarActual.lugar._id}`" class="btn btn-primary ver-lugar">
          Ver lugar <span aria-hidden="true">→</span>
        </RouterLink>
      </article>

      <button
        v-if="seleccionados.length > 1"
        class="control"
        type="button"
        aria-label="Siguiente lugar"
        @click="cambiarLugar(1)"
      >
        ›
      </button>

      <nav v-if="seleccionados.length > 1" class="indicadores" aria-label="Lugares destacados">
        <button
          v-for="(_, indice) in seleccionados"
          :key="indice"
          type="button"
          :aria-label="`Mostrar lugar ${indice + 1}`"
          :aria-current="indice === indiceActual ? 'true' : undefined"
          @click="indiceActual = indice"
        />
      </nav>
    </div>
  </section>
</template>

<style scoped>
.pasarela {
  width: 100%;
  padding: clamp(1.5rem, 4vw, 2.5rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background:
    radial-gradient(ellipse at top left, rgb(14 116 144 / 8%), transparent 55%),
    var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-text);
}

.pasarela-heading {
  margin-bottom: 1.5rem;
  text-align: center;
}

.eyebrow,
.posicion {
  margin: 0 0 0.5rem;
  color: var(--color-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.pasarela-heading h2 {
  margin: 0;
  font-size: var(--text-2xl);
}

.pasarela-heading > p:last-child {
  margin: 0.5rem 0 0;
  color: var(--color-muted);
}

.contenido-pasarela {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 1rem;
  max-width: 780px;
  margin: 0 auto;
}

.lugar-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-height: 210px;
  padding: 1.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  animation: fade-up 260ms var(--ease-out) both;
}

.lugar-card h3 {
  margin: 0 0 0.5rem;
  font-size: var(--text-xl);
}

.descripcion {
  margin: 0;
  color: var(--color-muted);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.valoracion {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1rem;
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.estrellas {
  color: var(--color-star);
  letter-spacing: 0.08em;
}

.sin-resenas {
  margin: 1rem 0 0;
  color: var(--color-subtle);
  font-size: var(--text-sm);
}

.ver-lugar {
  margin-top: 1.25rem;
}

.control {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-ink);
  cursor: pointer;
  font-size: 1.6rem;
  line-height: 1;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.control:hover {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-on-primary);
  transform: scale(1.05);
}

.indicadores {
  grid-column: 1 / -1;
  display: flex;
  justify-content: center;
  gap: 0.5rem;
}

.indicadores button {
  width: 0.6rem;
  height: 0.6rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-border-strong);
  cursor: pointer;
  transition:
    width var(--transition-base),
    background-color var(--transition-fast);
}

.indicadores button[aria-current='true'] {
  width: 1.6rem;
  background: var(--color-primary);
}

.estado {
  padding: 1.25rem;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  color: var(--color-muted);
  text-align: center;
}

.error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

.error button {
  margin-top: 0.75rem;
  padding: 0.6rem 1.1rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-weight: 700;
  cursor: pointer;
}

@media (max-width: 520px) {
  .pasarela {
    padding: 1.25rem 0.75rem;
  }

  /* En móvil la tarjeta ocupa todo el ancho y los controles bajan junto a los indicadores */
  .contenido-pasarela {
    grid-template-columns: auto 1fr auto;
    gap: 0.75rem 0.5rem;
  }

  .lugar-card {
    grid-column: 1 / -1;
    grid-row: 1;
  }

  .control,
  .indicadores {
    grid-row: 2;
  }

  .indicadores {
    grid-column: 2;
  }

  .lugar-card {
    min-height: 240px;
    padding: 1.1rem;
  }

  .control {
    width: 2.1rem;
    height: 2.1rem;
    font-size: 1.35rem;
  }
}
</style>
