<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import Resenas, { type OrdenResenas } from '@/components/Resenas.vue'
import CustomSelect, { type OpcionSelect } from '@/components/CustomSelect.vue'
import { useResenasStore, type TipoReferencia } from '@/stores/resenas'
import api from '@/api'

const props = defineProps<{
  tipoReferencia: TipoReferencia
}>()

const OPCIONES_ORDEN: OpcionSelect[] = [
  { value: 'recientes', label: 'Más recientes' },
  { value: 'antiguas', label: 'Más antiguas' },
  { value: 'mejor', label: 'Mayor valoración' },
  { value: 'peor', label: 'Menor valoración' },
]

const route = useRoute()
const resenasStore = useResenasStore()

const referenciaId = computed(() => String(route.params.id ?? ''))
const tituloEntidad = ref('')
const cargandoEntidad = ref(false)
const filtroPuntuacion = ref<number | null>(null)
const orden = ref<OrdenResenas>('recientes')

const rutaListado = computed(() => (props.tipoReferencia === 'Lugar' ? '/lugares' : '/eventos'))
const etiquetaListado = computed(() => (props.tipoReferencia === 'Lugar' ? 'Lugares' : 'Eventos'))
const rutaFicha = computed(() => `${rutaListado.value}/${referenciaId.value}`)

const claveResenas = computed(() => `${props.tipoReferencia}:${referenciaId.value}`)
const resenas = computed(() => resenasStore.porReferencia[claveResenas.value] ?? [])

const promedio = computed(() => {
  if (resenas.value.length === 0) return null
  const suma = resenas.value.reduce((acc, r) => acc + r.puntuacion, 0)
  return (suma / resenas.value.length).toFixed(1)
})

const distribucion = computed(() => {
  const total = resenas.value.length
  return [5, 4, 3, 2, 1].map((estrellas) => {
    const cantidad = resenas.value.filter((r) => r.puntuacion === estrellas).length
    const porcentaje = total > 0 ? Math.round((cantidad / total) * 100) : 0
    return { estrellas, cantidad, porcentaje }
  })
})

function alternarFiltro(estrellas: number) {
  filtroPuntuacion.value = filtroPuntuacion.value === estrellas ? null : estrellas
}

watch(
  [referenciaId, () => props.tipoReferencia],
  async ([id, tipo], _prev, onCleanup) => {
    let activo = true
    onCleanup(() => {
      activo = false
    })

    tituloEntidad.value = ''
    filtroPuntuacion.value = null
    orden.value = 'recientes'
    if (!id) return

    cargandoEntidad.value = true
    try {
      if (tipo === 'Lugar') {
        const res = await api.get<{ nombre?: string }>(`/lugares/${id}`)
        if (activo && res.data?.nombre) tituloEntidad.value = res.data.nombre
      } else {
        const res = await api.get<{ titulo?: string }>(`/eventos/${id}`)
        if (activo && res.data?.titulo) tituloEntidad.value = res.data.titulo
      }
    } catch {
      // Si falla la carga del título, el bloque de reseñas sigue cargando con normalidad
    } finally {
      if (activo) cargandoEntidad.value = false
    }
  },
  { immediate: true },
)
</script>

<template>
  <section class="resenas-page">
    <nav class="breadcrumbs" aria-label="Ruta de navegación">
      <RouterLink :to="rutaListado">{{ etiquetaListado }}</RouterLink>
      <span aria-hidden="true">/</span>
      <RouterLink :to="rutaFicha">{{ tituloEntidad || 'Ficha' }}</RouterLink>
      <span aria-hidden="true">/</span>
      <span>Reseñas</span>
    </nav>

    <header class="page-header">
      <div>
        <p class="eyebrow">Opiniones de la comunidad</p>
        <h1>
          {{ tituloEntidad || (cargandoEntidad ? 'Cargando...' : 'Todas las reseñas') }}
        </h1>
      </div>

      <RouterLink :to="rutaFicha" class="btn-volver">
        ← Volver a la ficha
      </RouterLink>
    </header>

    <div v-if="resenas.length > 0" class="resumen-card">
      <div class="resumen-score">
        <span class="score-numero">{{ promedio }}</span>
        <span class="score-estrellas" aria-hidden="true">
          {{ '★'.repeat(Math.round(Number(promedio))) }}
        </span>
        <span class="score-total">
          {{ resenas.length }} {{ resenas.length === 1 ? 'reseña' : 'reseñas' }}
        </span>
      </div>

      <div class="resumen-barras" role="group" aria-label="Filtrar reseñas por puntuación">
        <button
          v-for="fila in distribucion"
          :key="fila.estrellas"
          type="button"
          class="barra-row"
          :class="{ activa: filtroPuntuacion === fila.estrellas }"
          :aria-pressed="filtroPuntuacion === fila.estrellas"
          @click="alternarFiltro(fila.estrellas)"
        >
          <span class="barra-label">{{ fila.estrellas }} ★</span>
          <span class="barra-track" aria-hidden="true">
            <span class="barra-fill" :style="{ width: `${fila.porcentaje}%` }" />
          </span>
          <span class="barra-count">{{ fila.cantidad }}</span>
        </button>
      </div>
    </div>

    <div v-if="resenas.length > 0" class="controles-bar">
      <div class="filtro-activo-info">
        <template v-if="filtroPuntuacion !== null">
          <span>Filtrando por {{ filtroPuntuacion }} ★</span>
          <button type="button" class="btn-quitar-filtro" @click="filtroPuntuacion = null">
            Ver todas ✕
          </button>
        </template>
        <span v-else class="controles-hint">
          Pulsa una barra superior para filtrar por puntuación
        </span>
      </div>

      <div class="orden-control">
        <label for="orden-resenas">Ordenar por</label>
        <CustomSelect
          id="orden-resenas"
          v-model="orden"
          :options="OPCIONES_ORDEN"
          aria-label="Ordenar reseñas"
        />
      </div>
    </div>

    <Resenas
      v-if="referenciaId"
      :referencia-id="referenciaId"
      :tipo-referencia="tipoReferencia"
      :filtro-puntuacion="filtroPuntuacion"
      :orden="orden"
    />
  </section>
</template>

<style scoped>
.resenas-page {
  width: min(860px, 100%);
  margin: 0 auto;
  padding: 2rem 1.5rem 4rem;
  color: #233746;
}

.breadcrumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 1.5rem;
  color: #70808a;
  font-size: 0.9rem;
}

.breadcrumbs a {
  color: var(--color-primary);
  font-weight: 650;
  text-decoration: none;
}

.breadcrumbs a:hover {
  text-decoration: underline;
}

.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.75rem;
}

.eyebrow {
  margin: 0 0 0.35rem;
  color: var(--color-primary);
  font-size: 0.8rem;
  font-weight: 750;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: #172c39;
  font-size: clamp(1.7rem, 4vw, 2.4rem);
  font-weight: 750;
  line-height: 1.15;
}

.btn-volver {
  display: inline-flex;
  align-items: center;
  padding: 0.6rem 1.1rem;
  border: 1px solid var(--color-border-strong, #c9d8da);
  border-radius: var(--radius-pill);
  background: #fff;
  color: var(--color-ink);
  font-size: 0.88rem;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.btn-volver:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.resumen-card {
  display: grid;
  grid-template-columns: 170px minmax(0, 1fr);
  align-items: center;
  gap: 1.5rem;
  margin-bottom: 1.25rem;
  padding: 1.35rem 1.5rem;
  border: 1px solid #e4eaec;
  border-radius: 1rem;
  background: #fbfdfd;
  box-shadow: 0 6px 20px rgb(27 55 68 / 4%);
}

.resumen-score {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-right: 1.25rem;
  border-right: 1px solid #e6eded;
}

.score-numero {
  color: #172c39;
  font-family: var(--font-display, inherit);
  font-size: 2.8rem;
  font-weight: 700;
  line-height: 1;
}

.score-estrellas {
  margin-top: 0.35rem;
  color: var(--color-star);
  font-size: 1.05rem;
  letter-spacing: 0.08em;
}

.score-total {
  margin-top: 0.3rem;
  color: #65747c;
  font-size: 0.84rem;
  font-weight: 600;
}

.resumen-barras {
  display: grid;
  gap: 0.35rem;
}

.barra-row {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 28px;
  align-items: center;
  gap: 0.65rem;
  padding: 0.25rem 0.5rem;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  font: inherit;
  font-size: 0.84rem;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease;
}

.barra-row:hover {
  background: #eef6f5;
}

.barra-row.activa {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
}

.barra-label {
  color: #354c55;
  font-weight: 700;
  text-align: left;
  white-space: nowrap;
}

.barra-track {
  height: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: #e3ecec;
}

.barra-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--color-star);
  transition: width 220ms ease;
}

.barra-count {
  color: #65747c;
  font-weight: 600;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.controles-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-bottom: 0.5rem;
}

.filtro-activo-info {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--color-ink);
}

.controles-hint {
  color: #70808a;
  font-weight: 500;
}

.btn-quitar-filtro {
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-primary);
  border-radius: 999px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font: inherit;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}

.orden-control {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.orden-control label {
  color: #52636b;
  font-size: 0.84rem;
  font-weight: 700;
  white-space: nowrap;
}

@media (max-width: 600px) {
  .resenas-page {
    padding: 1.25rem 1rem 3rem;
  }

  .resumen-card {
    grid-template-columns: 1fr;
    gap: 1rem;
  }

  .resumen-score {
    padding-right: 0;
    padding-bottom: 1rem;
    border-right: 0;
    border-bottom: 1px solid #e6eded;
  }
}
</style>