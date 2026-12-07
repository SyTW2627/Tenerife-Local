<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useLugaresStore } from '@/stores/lugares'
import { useUsuarioStore } from '@/stores/usuario'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import BotonFavorito from '@/components/BotonFavorito.vue'
import { favoritoDeLugar } from '@/stores/favoritos'
import ValoracionResumen from '@/components/ValoracionResumen.vue'
import CustomSelect, { type OpcionSelect } from '@/components/CustomSelect.vue'
import {
  ZONAS_TENERIFE,
  OPCIONES_PRESUPUESTO,
  OPCIONES_ACCESIBILIDAD,
  type ZonaTenerife,
  type Presupuesto,
  type AccesibilidadLugar,
} from '@/constants/taxonomia'
import api from '@/api'

interface LugarRecomendado {
  _id: string
  nombre: string
  descripcion: string
  etiquetaVisual: 'rojo' | 'turquesa'
  categorias: string[]
  imagenes?: string[]
  afinidad: number
  promedioValoracion: number
}

const OPCIONES_ORDEN: OpcionSelect[] = [
  { value: '', label: 'Destacados (Por defecto)' },
  { value: 'valoracion', label: 'Mayor valoración ★' },
  { value: 'resenas', label: 'Más comentados' },
]

const LABEL_PRESUPUESTO_CHIP: Record<Presupuesto, string> = {
  bajo: '€ Económico',
  medio: '€€ Medio',
  alto: '€€€ Alto',
}

const LABEL_ACCESIBILIDAD_CHIP: Record<AccesibilidadLugar, string> = {
  alta: '♿ Alta',
  media: 'Media',
  baja: 'Terreno exigente',
}

const lugaresStore = useLugaresStore()
const usuarioStore = useUsuarioStore()

const textoBusqueda = ref('')
const usarMisGustos = ref(false)
const mostrarFiltros = ref(false)
const ordenSeleccionado = ref('')
const zonaSeleccionada = ref<ZonaTenerife | ''>('')
const presupuestoSeleccionado = ref<Presupuesto | ''>('')
const accesibilidadSeleccionada = ref<AccesibilidadLugar | ''>('')

const recomendados = ref<LugarRecomendado[]>([])
const cargandoRecomendados = ref(false)
const imagenesFallidas = ref<Record<string, boolean>>({})

function imagenPrincipal(imagenes?: string[]) {
  if (!imagenes?.length) return null
  return imagenes.find((url) => url.trim() && !imagenesFallidas.value[url]) ?? null
}

function marcarImagenFallida(url: string) {
  imagenesFallidas.value = { ...imagenesFallidas.value, [url]: true }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null

const cantidadFiltrosPanel = computed(() => {
  let total = 0
  if (zonaSeleccionada.value) total++
  if (presupuestoSeleccionado.value) total++
  if (accesibilidadSeleccionada.value) total++
  if (ordenSeleccionado.value) total++
  if (usarMisGustos.value) total++
  return total
})

const hayFiltrosActivos = computed(
  () => textoBusqueda.value.trim() !== '' || cantidadFiltrosPanel.value > 0,
)

const chipsActivos = computed(() => {
  const chips: { key: string; label: string; quitar: () => void }[] = []
  if (zonaSeleccionada.value) {
    chips.push({
      key: 'zona',
      label: `Zona: ${zonaSeleccionada.value}`,
      quitar: () => {
        zonaSeleccionada.value = ''
        buscar()
      },
    })
  }
  if (presupuestoSeleccionado.value) {
    chips.push({
      key: 'presupuesto',
      label: LABEL_PRESUPUESTO_CHIP[presupuestoSeleccionado.value],
      quitar: () => {
        presupuestoSeleccionado.value = ''
        buscar()
      },
    })
  }
  if (accesibilidadSeleccionada.value) {
    chips.push({
      key: 'accesibilidad',
      label: `Accesibilidad: ${LABEL_ACCESIBILIDAD_CHIP[accesibilidadSeleccionada.value]}`,
      quitar: () => {
        accesibilidadSeleccionada.value = ''
        buscar()
      },
    })
  }
  if (usarMisGustos.value) {
    chips.push({
      key: 'gustos',
      label: '✨ Mis gustos',
      quitar: () => {
        usarMisGustos.value = false
        buscar()
      },
    })
  }
  if (ordenSeleccionado.value) {
    const opt = OPCIONES_ORDEN.find((o) => o.value === ordenSeleccionado.value)
    if (opt) {
      chips.push({
        key: 'orden',
        label: `Orden: ${opt.label}`,
        quitar: () => {
          ordenSeleccionado.value = ''
          buscar()
        },
      })
    }
  }
  return chips
})

const buscar = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }

  let categoriasFiltro: string[] = []
  if (usarMisGustos.value && usuarioStore.usuario?.perfilViajero?.gustos) {
    categoriasFiltro = usuarioStore.usuario.perfilViajero.gustos
  }

  lugaresStore.obtenerLugares(
    textoBusqueda.value.trim(),
    categoriasFiltro,
    ordenSeleccionado.value,
    {
      zona: zonaSeleccionada.value,
      presupuesto: presupuestoSeleccionado.value,
      accesibilidad: accesibilidadSeleccionada.value,
    },
  )
}

function seleccionarZona(zona: ZonaTenerife | '') {
  zonaSeleccionada.value = zonaSeleccionada.value === zona ? '' : zona
  buscar()
}

function seleccionarPresupuesto(p: Presupuesto | '') {
  presupuestoSeleccionado.value = presupuestoSeleccionado.value === p ? '' : p
  buscar()
}

function seleccionarAccesibilidad(a: AccesibilidadLugar | '') {
  accesibilidadSeleccionada.value = accesibilidadSeleccionada.value === a ? '' : a
  buscar()
}

watch(textoBusqueda, () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    buscar()
  }, 300)
})

const limpiarFiltros = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  textoBusqueda.value = ''
  usarMisGustos.value = false
  ordenSeleccionado.value = ''
  zonaSeleccionada.value = ''
  presupuestoSeleccionado.value = ''
  accesibilidadSeleccionada.value = ''
  buscar()
}

async function cargarRecomendados() {
  if (!usuarioStore.usuario) {
    recomendados.value = []
    return
  }
  cargandoRecomendados.value = true
  try {
    const res = await api.get<LugarRecomendado[]>('/lugares/recomendados')
    recomendados.value = Array.isArray(res.data) ? res.data : []
  } catch {
    recomendados.value = []
  } finally {
    cargandoRecomendados.value = false
  }
}

onMounted(() => {
  lugaresStore.obtenerLugares()
  cargarRecomendados()
})

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})
</script>

<template>
  <section class="lugares-page listado-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">
          <span class="section-index" aria-hidden="true">Explora</span> Descubre Tenerife
        </p>
        <h1>Lugares</h1>
        <p class="page-subtitle">Explora los rincones que hacen única a la isla.</p>
      </div>

      <div v-if="usuarioStore.usuario" class="heading-actions">
        <RouterLink to="/lugares/nuevo" class="btn-proponer"> + Proponer lugar </RouterLink>

        <RouterLink
          v-if="usuarioStore.usuario.rol === 'admin'"
          to="/admin/lugares"
          class="btn-admin"
        >
          🛡️ Revisar pendientes
        </RouterLink>
      </div>
    </header>

    <!-- Banner decorativo de sección -->
    <div class="page-banner" aria-hidden="true">
      <span class="banner-contour" />
      <span class="banner-label">🗺 Rincones únicos de la isla</span>
    </div>

    <!-- RECOMENDADOS PARA TI -->
    <section
      v-if="usuarioStore.usuario && !hayFiltrosActivos && recomendados.length > 0"
      class="recomendados-section"
      aria-label="Lugares recomendados para ti"
    >
      <div class="recomendados-header">
        <div>
          <p class="eyebrow">Basado en tus gustos</p>
          <h2>✨ Recomendados para ti</h2>
        </div>
        <RouterLink
          v-if="!usuarioStore.usuario.perfilViajero?.gustos?.length"
          to="/profile"
          class="configurar-gustos"
        >
          Personalizar mis gustos →
        </RouterLink>
      </div>

      <ul class="recomendados-grid">
        <li v-for="rec in recomendados" :key="rec._id" class="rec-card">
          <RouterLink
            v-if="imagenPrincipal(rec.imagenes)"
            :to="`/lugares/${rec._id}`"
            class="card-media rec-media"
          >
            <img
              :src="imagenPrincipal(rec.imagenes)!"
              :alt="rec.nombre"
              loading="lazy"
              @error="marcarImagenFallida(imagenPrincipal(rec.imagenes)!)"
            />
          </RouterLink>
          <div class="rec-top">
            <span class="afinidad-badge">{{ rec.afinidad }}% compatible</span>
            <span v-if="rec.promedioValoracion > 0" class="rec-rating">
              ★ {{ rec.promedioValoracion.toFixed(1) }}
            </span>
          </div>

          <h3>{{ rec.nombre }}</h3>
          <p class="rec-desc">{{ rec.descripcion }}</p>

          <div v-if="rec.categorias?.length" class="lugar-categorias">
            <span v-for="cat in rec.categorias.slice(0, 3)" :key="cat" class="cat-badge">
              {{ cat }}
            </span>
          </div>

          <RouterLink :to="`/lugares/${rec._id}`" class="details-link">
            Explorar lugar <span aria-hidden="true">→</span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <!-- INICIO DEL BUSCADOR -->
    <div class="buscador-container">
      <div class="search-box">
        <input
          v-model="textoBusqueda"
          @keyup.enter="buscar"
          type="text"
          placeholder="Busca playas, parques, museos..."
        />
        <button type="button" class="btn-buscar" @click="buscar">Buscar</button>
        <button
          type="button"
          class="btn-filtros"
          :class="{ 'con-activos': cantidadFiltrosPanel > 0 }"
          :aria-expanded="mostrarFiltros"
          @click="mostrarFiltros = !mostrarFiltros"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          <span>Filtros</span>
          <span v-if="cantidadFiltrosPanel > 0" class="filtros-badge">
            {{ cantidadFiltrosPanel }}
          </span>
          <svg
            class="icono-flecha"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.3"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      <!-- CHIPS DE FILTROS ACTIVOS (siempre visibles al plegar) -->
      <div v-if="!mostrarFiltros && chipsActivos.length > 0" class="filtros-activos-bar">
        <button
          v-for="chip in chipsActivos"
          :key="chip.key"
          type="button"
          class="active-filter-chip"
          @click="chip.quitar"
        >
          <span>{{ chip.label }}</span>
          <span class="active-chip-x" aria-hidden="true">✕</span>
        </button>
      </div>

      <!-- PANEL DESPLEGABLE MODERNO -->
      <Transition name="panel-reveal">
        <div v-if="mostrarFiltros" class="filtros-panel">
          <div class="filtros-secciones">
            <!-- Zona de la isla -->
            <div class="filtro-bloque filtro-bloque--ancho">
              <span class="filtro-titulo">Zona de la isla</span>
              <div class="chips-row" role="group" aria-label="Filtrar por zona">
                <button
                  type="button"
                  class="filter-chip"
                  :class="{ activo: zonaSeleccionada === '' }"
                  :aria-pressed="zonaSeleccionada === ''"
                  @click="seleccionarZona('')"
                >
                  Toda la isla
                </button>
                <button
                  v-for="zona in ZONAS_TENERIFE"
                  :key="zona"
                  type="button"
                  class="filter-chip"
                  :class="{ activo: zonaSeleccionada === zona }"
                  :aria-pressed="zonaSeleccionada === zona"
                  @click="seleccionarZona(zona)"
                >
                  {{ zona }}
                </button>
              </div>
            </div>

            <!-- Presupuesto -->
            <div class="filtro-bloque">
              <span class="filtro-titulo">Presupuesto</span>
              <div class="chips-row" role="group" aria-label="Filtrar por presupuesto">
                <button
                  type="button"
                  class="filter-chip"
                  :class="{ activo: presupuestoSeleccionado === '' }"
                  :aria-pressed="presupuestoSeleccionado === ''"
                  @click="seleccionarPresupuesto('')"
                >
                  Cualquiera
                </button>
                <button
                  v-for="p in OPCIONES_PRESUPUESTO"
                  :key="p"
                  type="button"
                  class="filter-chip"
                  :class="{ activo: presupuestoSeleccionado === p }"
                  :aria-pressed="presupuestoSeleccionado === p"
                  @click="seleccionarPresupuesto(p)"
                >
                  {{ LABEL_PRESUPUESTO_CHIP[p] }}
                </button>
              </div>
            </div>

            <!-- Accesibilidad -->
            <div class="filtro-bloque">
              <span class="filtro-titulo">Accesibilidad</span>
              <div class="chips-row" role="group" aria-label="Filtrar por accesibilidad">
                <button
                  type="button"
                  class="filter-chip"
                  :class="{ activo: accesibilidadSeleccionada === '' }"
                  :aria-pressed="accesibilidadSeleccionada === ''"
                  @click="seleccionarAccesibilidad('')"
                >
                  Cualquiera
                </button>
                <button
                  v-for="a in OPCIONES_ACCESIBILIDAD"
                  :key="a"
                  type="button"
                  class="filter-chip"
                  :class="{ activo: accesibilidadSeleccionada === a }"
                  :aria-pressed="accesibilidadSeleccionada === a"
                  @click="seleccionarAccesibilidad(a)"
                >
                  {{ LABEL_ACCESIBILIDAD_CHIP[a] }}
                </button>
              </div>
            </div>
          </div>

          <div class="filtros-footer-row">
            <div class="filtros-footer-left">
              <div class="filtro-orden">
                <span class="filtro-titulo">Ordenar por</span>
                <CustomSelect
                  id="filtro-orden-lugares"
                  v-model="ordenSeleccionado"
                  :options="OPCIONES_ORDEN"
                  aria-label="Ordenar lugares por"
                  @change="buscar"
                />
              </div>

              <label
                v-if="usuarioStore.usuario"
                class="switch-gustos"
                :class="{ activo: usarMisGustos }"
              >
                <input type="checkbox" v-model="usarMisGustos" @change="buscar" />
                <span class="switch-track" aria-hidden="true">
                  <span class="switch-thumb" />
                </span>
                <span>✨ Solo mis gustos</span>
                <span class="switch-count">
                  {{ usuarioStore.usuario.perfilViajero?.gustos?.length || 0 }}
                </span>
              </label>
            </div>

            <button
              v-if="hayFiltrosActivos"
              type="button"
              class="btn-restablecer-panel"
              @click="limpiarFiltros"
            >
              Restablecer todo
            </button>
          </div>
        </div>
      </Transition>
    </div>
    <!-- FIN DEL BUSCADOR -->

    <!-- BARRA DE RESUMEN Y LIMPIAR FILTROS -->
    <div v-if="!lugaresStore.cargando && !lugaresStore.error" class="resultados-bar">
      <p class="resultados-count">
        {{ lugaresStore.lugares.length }}
        {{ lugaresStore.lugares.length === 1 ? 'lugar encontrado' : 'lugares encontrados' }}
      </p>

      <button v-if="hayFiltrosActivos" type="button" class="btn-limpiar" @click="limpiarFiltros">
        ✕ Limpiar filtros
      </button>
    </div>

    <SkeletonLoader
      v-if="lugaresStore.cargando"
      variant="cards"
      :count="6"
      label="Cargando lugares..."
    />

    <div v-else-if="lugaresStore.error" class="status-message error-message" role="alert">
      <p>No se pudieron cargar los lugares: {{ lugaresStore.error }}</p>
      <button type="button" @click="buscar">Intentar de nuevo</button>
    </div>

    <div v-else-if="lugaresStore.lugares.length === 0" class="status-message empty-state">
      <p>No se encontraron lugares con esos filtros.</p>
      <button v-if="hayFiltrosActivos" type="button" class="btn-limpiar" @click="limpiarFiltros">
        Ver todos los lugares
      </button>
    </div>

    <ul v-else class="places-grid">
      <li
        v-for="(lugar, indice) in lugaresStore.lugares"
        :key="lugar._id"
        class="place-card"
        :style="{ '--i': Math.min(indice, 8) }"
      >
        <div class="card-cover" :class="`cover-${lugar.etiquetaVisual}`" aria-hidden="true">
          <img v-if="lugar.imagenes?.[0]" :src="lugar.imagenes[0]" alt="" loading="lazy" />
          <span v-else class="contour" />
          <span class="cover-index">{{ String(indice + 1).padStart(2, '0') }}</span>
        </div>
        <BotonFavorito class="card-fav" :item="favoritoDeLugar(lugar)" />
        <span class="place-tag card-tag" :class="`tag-${lugar.etiquetaVisual}`">
          {{ lugar.etiquetaVisual === 'rojo' ? 'Imprescindible' : 'Joya local' }}
        </span>

        <div class="card-body">
          <div v-if="lugar.categorias && lugar.categorias.length" class="lugar-categorias">
            <span v-for="cat in lugar.categorias.slice(0, 4)" :key="cat" class="cat-badge">{{
              cat
            }}</span>
          </div>

          <h2>{{ lugar.nombre }}</h2>

          <p class="description">{{ lugar.descripcion }}</p>

          <dl v-if="lugar.datosLogisticos" class="logistics">
            <div
              v-if="lugar.datosLogisticos.horarioApertura || lugar.datosLogisticos.horarioCierre"
            >
              <dt>Horario</dt>
              <dd>
                {{ lugar.datosLogisticos.horarioApertura || '—' }} –
                {{ lugar.datosLogisticos.horarioCierre || '—' }}
              </dd>
            </div>
            <div v-if="lugar.datosLogisticos.tiempoEstimadoVisita">
              <dt>Tiempo estimado</dt>
              <dd>{{ lugar.datosLogisticos.tiempoEstimadoVisita }} min</dd>
            </div>
          </dl>

          <div class="card-footer">
            <ValoracionResumen
              :promedio="lugar.promedioValoracion"
              :total="lugar.cantidadResenas"
            />
            <RouterLink :to="`/lugares/${lugar._id}`" class="details-link">
              Ver detalles <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped src="../assets/buscador.css"></style>
<style scoped src="../assets/listado.css"></style>

<style scoped>
/* Banner decorativo */
.page-banner {
  position: relative;
  display: flex;
  align-items: center;
  overflow: hidden;
  margin-bottom: 1.5rem;
  padding: 1.1rem 1.5rem;
  border-radius: var(--radius-xl);
  background:
    radial-gradient(ellipse at 10% 50%, rgb(226 89 43 / 20%), transparent 55%),
    linear-gradient(110deg, var(--color-night), var(--color-primary-hover) 120%);
  color: rgb(255 255 255 / 85%);
  isolation: isolate;
}

.banner-contour {
  position: absolute;
  inset: -30% -5% -30% 50%;
  z-index: -1;
  background-color: rgb(255 255 255 / 6%);
  -webkit-mask: var(--pattern-contour) center / cover no-repeat;
  mask: var(--pattern-contour) center / cover no-repeat;
}

.banner-label {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-style: italic;
  font-weight: 500;
  letter-spacing: 0.01em;
}
</style>