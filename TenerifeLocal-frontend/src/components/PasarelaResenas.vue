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
      <div>
        <p class="eyebrow">
          <span class="section-index" aria-hidden="true">01</span> Recomendaciones de la comunidad
        </p>
        <h2 id="pasarela-titulo">
          {{ seleccionAleatoria ? 'Lugares para descubrir' : 'Los 3 lugares mejor valorados' }}
        </h2>
        <p v-if="seleccionAleatoria" class="pasarela-subtitulo">
          Aún no hay tres lugares con reseñas. Aquí tienes una selección aleatoria.
        </p>
      </div>

      <div v-if="!cargando && !error && seleccionados.length > 1" class="controles">
        <span class="contador" aria-hidden="true">
          {{ String(indiceActual + 1).padStart(2, '0') }}
          <span>/ {{ String(seleccionados.length).padStart(2, '0') }}</span>
        </span>
        <button class="control" type="button" aria-label="Lugar anterior" @click="cambiarLugar(-1)">
          <span aria-hidden="true">←</span>
        </button>
        <button class="control" type="button" aria-label="Siguiente lugar" @click="cambiarLugar(1)">
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </header>

    <SkeletonLoader v-if="cargando" variant="carousel" label="Cargando lugares..." />

    <div v-else-if="error" class="estado error" role="alert">
      <p>No se pudo cargar la pasarela: {{ error }}</p>
      <button type="button" @click="cargarPasarela">Intentar de nuevo</button>
    </div>

    <p v-else-if="seleccionados.length === 0" class="estado">Todavía no hay lugares disponibles.</p>

    <div v-else class="contenido-pasarela" aria-live="polite">
      <Transition name="cambio" mode="out-in">
        <article v-if="lugarActual" :key="lugarActual.lugar._id" class="lugar-card pasarela-card">
          <div
            class="pasarela-cover"
            :class="`cover-${lugarActual.lugar.etiquetaVisual}`"
            aria-hidden="true"
          >
            <img
              v-if="lugarActual.lugar.imagenes?.[0]"
              :src="lugarActual.lugar.imagenes[0]"
              alt=""
            />
            <span v-else class="contour" />
            <span class="cover-numero">{{ String(indiceActual + 1).padStart(2, '0') }}</span>
            <span class="cover-etiqueta">
              {{ lugarActual.lugar.etiquetaVisual === 'rojo' ? 'Imprescindible' : 'Joya local' }}
            </span>
          </div>

          <div class="pasarela-info">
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
          </div>
        </article>
      </Transition>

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

<style scoped src="@/assets/pasarela.css"></style>
<style scoped>
.cover-rojo {
  background: linear-gradient(140deg, #f4d3bd 0%, #e9a27c 100%);
  color: rgb(122 40 12 / 32%);
}

.cover-turquesa {
  background: linear-gradient(140deg, #cfe9e6 0%, #7fbdb8 100%);
  color: rgb(14 78 74 / 30%);
}

.pasarela-info h3 {
  margin: 0 0 0.6rem;
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 3vw, 2.2rem);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.descripcion {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-lg);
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
  margin-top: 1.1rem;
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.estrellas {
  color: var(--color-star);
  letter-spacing: 0.08em;
}

.sin-resenas {
  margin: 1.1rem 0 0;
  color: var(--color-subtle);
  font-size: var(--text-sm);
}

.ver-lugar {
  margin-top: 1.5rem;
}
</style>
