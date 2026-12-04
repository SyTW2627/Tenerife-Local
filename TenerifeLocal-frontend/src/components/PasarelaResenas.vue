<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import api from '@/api'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { usePasarela } from '@/composables/usePasarela'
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
const seleccionAleatoria = ref(false)
const cargando = ref(true)
const error = ref<string | null>(null)

const { indiceActual, direccion, posicion, irA, siguiente, anterior, alPulsarTecla, gestos } =
  usePasarela(computed(() => seleccionados.value.length))

const lugarActual = computed(() => seleccionados.value[indiceActual.value])

// Imágenes que fallaron al cargar: se sustituyen por la portada ilustrada
const imagenesFallidas = ref(new Set<string>())

function imagenPortada(lugar: Lugar) {
  const url = lugar.imagenes?.find((imagen) => imagen.trim())
  return url && !imagenesFallidas.value.has(url) ? url : null
}

function marcarImagenFallida(url: string) {
  imagenesFallidas.value = new Set(imagenesFallidas.value).add(url)
}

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

function estrellas(promedio: number): string {
  const llenas = Math.round(promedio)
  return `${'★'.repeat(llenas)}${'☆'.repeat(5 - llenas)}`
}

onMounted(cargarPasarela)
</script>

<template>
  <section
    class="pasarela"
    aria-labelledby="pasarela-titulo"
    aria-roledescription="carrusel"
    @keydown="alPulsarTecla"
  >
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
          {{ posicion.actual }}
          <span>/ {{ posicion.total }}</span>
        </span>
        <button
          class="control"
          type="button"
          aria-label="Lugar anterior"
          aria-controls="pasarela-lugares-ventana"
          @click="anterior"
        >
          <span aria-hidden="true">←</span>
        </button>
        <button
          class="control"
          type="button"
          aria-label="Siguiente lugar"
          aria-controls="pasarela-lugares-ventana"
          @click="siguiente"
        >
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </header>

    <SkeletonLoader v-if="cargando" variant="carousel" label="Cargando lugares..." />

    <div v-else-if="error" class="estado error" role="alert">
      <p>No se pudo cargar la pasarela: {{ error }}</p>
      <button type="button" class="btn btn-primary" @click="cargarPasarela">
        Intentar de nuevo
      </button>
    </div>

    <div v-else-if="seleccionados.length === 0" class="estado">
      <p>Todavía no hay lugares disponibles.</p>
      <RouterLink to="/lugares" class="btn btn-secondary">Explorar lugares</RouterLink>
    </div>

    <div v-else class="contenido-pasarela">
      <!-- Anuncio breve del cambio (en lugar de leer la tarjeta completa) -->
      <p class="sr-only" aria-live="polite" aria-atomic="true">
        <template v-if="lugarActual">
          Lugar {{ indiceActual + 1 }} de {{ seleccionados.length }}: {{ lugarActual.lugar.nombre }}
        </template>
      </p>

      <div id="pasarela-lugares-ventana" class="pasarela-viewport" v-bind="gestos">
        <Transition :name="`cambio-${direccion}`">
          <article
            v-if="lugarActual"
            :key="lugarActual.lugar._id"
            class="lugar-card pasarela-card"
            role="group"
            aria-roledescription="diapositiva"
            :aria-label="`${indiceActual + 1} de ${seleccionados.length}`"
          >
            <div
              class="pasarela-cover"
              :class="[
                `cover-${lugarActual.lugar.etiquetaVisual}`,
                { 'con-imagen': imagenPortada(lugarActual.lugar) },
              ]"
              aria-hidden="true"
            >
              <img
                v-if="imagenPortada(lugarActual.lugar)"
                :src="imagenPortada(lugarActual.lugar)!"
                alt=""
                @error="marcarImagenFallida(imagenPortada(lugarActual.lugar)!)"
              />
              <span v-else class="contour" />
              <span class="cover-numero">{{ posicion.actual }}</span>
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
                  role="img"
                  :aria-label="`${lugarActual.resumen.promedio.toFixed(1)} de 5 estrellas`"
                >
                  {{ estrellas(lugarActual.resumen.promedio) }}
                </span>
                <span>
                  {{ lugarActual.resumen.promedio.toFixed(1) }} / 5 ·
                  {{ lugarActual.resumen.total }}
                  {{ lugarActual.resumen.total === 1 ? 'reseña' : 'reseñas' }}
                </span>
              </div>
              <p v-else class="sin-resenas">Aún no tiene reseñas.</p>
              <div class="acciones">
                <RouterLink
                  :to="`/lugares/${lugarActual.lugar._id}`"
                  class="btn btn-primary ver-lugar"
                >
                  Ver lugar <span aria-hidden="true">→</span>
                </RouterLink>
                <RouterLink to="/lugares" class="ver-todos link-arrow">
                  Ver todos los lugares <span aria-hidden="true">→</span>
                </RouterLink>
              </div>
            </div>
          </article>
        </Transition>
      </div>

      <nav v-if="seleccionados.length > 1" class="indicadores" aria-label="Lugares destacados">
        <button
          v-for="(item, indice) in seleccionados"
          :key="item.lugar._id"
          type="button"
          aria-controls="pasarela-lugares-ventana"
          :aria-label="`Mostrar lugar ${indice + 1}: ${item.lugar.nombre}`"
          :aria-current="indice === indiceActual ? 'true' : undefined"
          @click="irA(indice)"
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

/* Sin foto, el numeral toma el tono oscuro de la etiqueta para contrastar con la portada clara */
.cover-rojo:not(.con-imagen) .cover-numero {
  color: var(--color-tag-must);
  text-shadow: none;
}

.cover-turquesa:not(.con-imagen) .cover-numero {
  color: var(--color-tag-gem);
  text-shadow: none;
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

.acciones {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.5rem;
  margin-top: 1.5rem;
}

.ver-todos {
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 700;
}

.ver-todos:hover {
  color: var(--color-primary);
}
</style>
