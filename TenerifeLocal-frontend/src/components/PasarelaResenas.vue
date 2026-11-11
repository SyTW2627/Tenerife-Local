<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import api from '@/api'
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

    const resumenes = new Map(
      respuesta.data.map((resumen) => [resumen.referenciaId, resumen]),
    )
    const valorados = lugaresStore.lugares
      .flatMap((lugar) => {
        const resumen = resumenes.get(lugar._id)
        return resumen ? [{ lugar, resumen }] : []
      })
      .sort(
        (a, b) =>
          b.resumen.promedio - a.resumen.promedio ||
          b.resumen.total - a.resumen.total,
      )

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
    error.value =
      e instanceof Error ? e.message : 'No se pudo cargar la pasarela de lugares.'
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

    <p v-if="cargando" class="estado" role="status">Cargando lugares...</p>

    <div v-else-if="error" class="estado error" role="alert">
      <p>No se pudo cargar la pasarela: {{ error }}</p>
      <button type="button" @click="cargarPasarela">Intentar de nuevo</button>
    </div>

    <p v-else-if="seleccionados.length === 0" class="estado">
      Todavía no hay lugares disponibles.
    </p>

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
          <span class="estrellas" :aria-label="`${lugarActual.resumen.promedio.toFixed(1)} de 5 estrellas`">
            {{ estrellas(lugarActual.resumen.promedio) }}
          </span>
          <span>
            {{ lugarActual.resumen.promedio.toFixed(1) }} / 5
            · {{ lugarActual.resumen.total }}
            {{ lugarActual.resumen.total === 1 ? 'reseña' : 'reseñas' }}
          </span>
        </div>
        <p v-else class="sin-resenas">Aún no tiene reseñas.</p>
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
  padding: 2rem;
  border-radius: 1rem;
  background: #f4f7f9;
  color: #2c3e50;
}

.pasarela-heading {
  margin-bottom: 1.25rem;
  text-align: center;
}

.eyebrow,
.posicion {
  margin: 0 0 0.5rem;
  color: #025497;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.pasarela-heading h2 {
  margin: 0;
  color: #1a1a1a;
  font-size: 1.7rem;
}

.pasarela-heading > p:last-child {
  margin: 0.5rem 0 0;
}

.contenido-pasarela {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 1rem;
  max-width: 760px;
  margin: 0 auto;
}

.lugar-card {
  min-height: 190px;
  padding: 1.5rem;
  border: 1px solid #e3e8eb;
  border-radius: 0.75rem;
  background: white;
  box-shadow: 0 4px 16px rgb(20 50 70 / 6%);
}

.lugar-card h3 {
  margin: 0 0 0.5rem;
  color: #1a1a1a;
  font-size: 1.4rem;
}

.descripcion {
  margin: 0;
  color: #555;
  line-height: 1.6;
}

.valoracion {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1rem;
  font-size: 0.9rem;
}

.estrellas {
  color: #b66b00;
  letter-spacing: 0.08em;
}

.sin-resenas {
  margin: 1rem 0 0;
  color: #687780;
  font-style: italic;
}

.control {
  width: 2.5rem;
  height: 2.5rem;
  border: 0;
  border-radius: 50%;
  background: #025497;
  color: white;
  cursor: pointer;
  font-size: 1.75rem;
  line-height: 1;
}

.indicadores {
  grid-column: 1 / -1;
  display: flex;
  justify-content: center;
  gap: 0.5rem;
}

.indicadores button {
  width: 0.65rem;
  height: 0.65rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #b7c3ca;
  cursor: pointer;
}

.indicadores button[aria-current='true'] {
  background: #025497;
}

.estado {
  padding: 1rem;
  border-radius: 0.75rem;
  background: white;
  text-align: center;
}

.error {
  color: #8b1e1e;
}

.error button {
  padding: 0.6rem 1rem;
  border: 0;
  border-radius: 0.4rem;
  background: #025497;
  color: white;
  cursor: pointer;
}

@media (max-width: 520px) {
  .pasarela {
    padding: 1.25rem 0.75rem;
  }

  .contenido-pasarela {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.5rem;
  }

  .lugar-card {
    min-height: 220px;
    padding: 1rem;
  }

  .control {
    width: 2rem;
    height: 2rem;
    font-size: 1.5rem;
  }
}
</style>
