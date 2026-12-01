<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useLugaresStore } from '@/stores/lugares'
import { useUsuarioStore } from '@/stores/usuario'
import Resenas from '../components/Resenas.vue'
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

const lugaresStore = useLugaresStore()
const usuarioStore = useUsuarioStore()

// Variables reactivas
const textoBusqueda = ref('')
const usarMisGustos = ref(false)
const mostrarFiltros = ref(false)
const ordenSeleccionado = ref('')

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

// Temporizador para el debounce
let debounceTimer: ReturnType<typeof setTimeout> | null = null

// Detecta si el usuario ha aplicado algún filtro
const hayFiltrosActivos = computed(() => {
  return (
    textoBusqueda.value.trim() !== '' ||
    usarMisGustos.value ||
    ordenSeleccionado.value !== ''
  )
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

  lugaresStore.obtenerLugares(textoBusqueda.value.trim(), categoriasFiltro, ordenSeleccionado.value)
}

// Búsqueda automática con debounce de 300ms al escribir
watch(textoBusqueda, () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    buscar()
  }, 300)
})

// Resetea todos los filtros de golpe
const limpiarFiltros = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  textoBusqueda.value = ''
  usarMisGustos.value = false
  ordenSeleccionado.value = ''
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
  <section class="lugares-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">Descubre Tenerife</p>
        <h1>Lugares</h1>
        <p class="page-subtitle">Explora los rincones que hacen única a la isla.</p>
      </div>

      <div v-if="usuarioStore.usuario" class="heading-actions">
        <RouterLink to="/lugares/nuevo" class="btn-proponer">
          + Proponer lugar
        </RouterLink>

        <RouterLink
          v-if="usuarioStore.usuario.rol === 'admin'"
          to="/admin/lugares"
          class="btn-admin"
        >
          🛡️ Revisar pendientes
        </RouterLink>
      </div>
    </header>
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
        <!-- Botón para alternar el panel de filtros -->
        <button type="button" class="btn-filtros" @click="mostrarFiltros = !mostrarFiltros">
          Filtros <span class="icono-flecha">{{ mostrarFiltros ? '▲' : '▼' }}</span>
        </button>
      </div>

      <!-- PANEL DESPLEGABLE -->
      <div v-if="mostrarFiltros" class="filtros-panel">
        
        <div class="filtro-grupo">
          <label>Ordenar por:</label>
          <select v-model="ordenSeleccionado" @change="buscar">
            <option value="">Destacados (Por defecto)</option>
            <option value="valoracion">Mayor valoración (⭐)</option>
            <option value="resenas">Más comentados (💬)</option>
          </select>
        </div>

        <!-- Opción de gustos (movida aquí dentro y condicionada a estar logueado) -->
        <label v-if="usuarioStore.usuario" class="toggle-gustos">
          <input type="checkbox" v-model="usarMisGustos" @change="buscar" />
          <span class="vibe-text">✨ Filtrar según mis gustos ({{ usuarioStore.usuario.perfilViajero?.gustos?.length || 0 }})</span>
        </label>
        
      </div>
    </div>
    <!-- FIN DEL BUSCADOR -->

    <!-- BARRA DE RESUMEN Y LIMPIAR FILTROS -->
    <div v-if="!lugaresStore.cargando && !lugaresStore.error" class="resultados-bar">
      <p class="resultados-count">
        {{ lugaresStore.lugares.length }}
        {{ lugaresStore.lugares.length === 1 ? 'lugar encontrado' : 'lugares encontrados' }}
      </p>

      <button
        v-if="hayFiltrosActivos"
        type="button"
        class="btn-limpiar"
        @click="limpiarFiltros"
      >
        ✕ Limpiar filtros
      </button>
    </div>

    <p v-if="lugaresStore.cargando" class="status-message" role="status">Cargando lugares...</p>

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
      <li v-for="lugar in lugaresStore.lugares" :key="lugar._id" class="place-card">
        <RouterLink
          v-if="imagenPrincipal(lugar.imagenes)"
          :to="`/lugares/${lugar._id}`"
          class="card-media"
        >
          <img
            :src="imagenPrincipal(lugar.imagenes)!"
            :alt="lugar.nombre"
            loading="lazy"
            @error="marcarImagenFallida(imagenPrincipal(lugar.imagenes)!)"
          />
        </RouterLink>
        <div class="card-heading">
          <h2>
            <RouterLink :to="`/lugares/${lugar._id}`" class="place-title-link">
              {{ lugar.nombre }}
            </RouterLink>
          </h2>
          <span class="place-tag" :class="`tag-${lugar.etiquetaVisual}`">
            {{ lugar.etiquetaVisual === 'rojo' ? 'Imprescindible' : 'Joyas locales' }}
          </span>
        </div>
        
        <!-- Mostramos las categorías del lugar de forma visual -->
        <div v-if="lugar.categorias && lugar.categorias.length" class="lugar-categorias">
          <span v-for="cat in lugar.categorias" :key="cat" class="cat-badge">{{ cat }}</span>
        </div>

        <p class="description">{{ lugar.descripcion }}</p>

        <RouterLink :to="`/lugares/${lugar._id}`" class="details-link">
          Ver detalles <span aria-hidden="true">→</span>
        </RouterLink>

        <dl v-if="lugar.datosLogisticos" class="logistics">
          <div v-if="lugar.datosLogisticos.horarioApertura || lugar.datosLogisticos.horarioCierre">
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
        <Resenas :referenciaId="lugar._id" tipoReferencia="Lugar" />
      </li>
    </ul>
  </section>
</template>

<style src="../assets/buscador.css"></style>

<style scoped>
.lugares-page {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
  color: #2c3e50;
}

.page-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  margin-bottom: 2rem;
}

.page-subtitle {
  margin: 0;
  color: #555;
  line-height: 1.6;
}

.heading-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.btn-proponer {
  padding: 0.65rem 1.2rem;
  background: #025497;
  color: white;
  border-radius: 0.4rem;
  font-weight: 700;
  font-size: 0.9rem;
  text-decoration: none;
  transition: background 0.2s;
}

.btn-proponer:hover {
  background: #013e70;
}

.btn-admin {
  padding: 0.65rem 1.2rem;
  background: #e3e8eb;
  color: #2c3e50;
  border: 1px solid #ccc;
  border-radius: 0.4rem;
  font-weight: 700;
  font-size: 0.9rem;
  text-decoration: none;
  transition: background 0.2s;
}

.btn-admin:hover {
  background: #d5dde2;
}

.eyebrow {
  margin: 0 0 0.5rem;
  color: #025497;
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.page-heading h1 {
  margin: 0 0 0.5rem;
  color: #1a1a1a;
  font-size: 2.25rem;
}

.page-heading > p:last-child,
.description {
  color: #555;
  line-height: 1.6;
}

.status-message {
  padding: 1.5rem;
  border-radius: 0.75rem;
  background: #f4f7f9;
}

.error-message {
  color: #8b1e1e;
}

.error-message button {
  padding: 0.6rem 1rem;
  border: 0;
  border-radius: 0.4rem;
  background: #025497;
  color: white;
  cursor: pointer;
}

.places-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.place-card {
  padding: 1.5rem;
  border: 1px solid #e3e8eb;
  border-radius: 0.75rem;
  background: white;
  box-shadow: 0 4px 16px rgb(20 50 70 / 6%);
}

.card-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.card-heading h2 {
  margin: 0;
  color: #1a1a1a;
  font-size: 1.25rem;
}

.place-tag {
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.tag-rojo {
  background: #fde9e7;
  color: #9c3025;
}

.tag-turquesa {
  background: #e1f5f2;
  color: #176f67;
}

.lugar-categorias {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 0.5rem;
}

.cat-badge {
  background: #e9ecef;
  color: #495057;
  font-size: 0.7rem;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.description {
  margin: 0.5rem 0 1rem;
}

.details-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 1rem;
  color: #025497;
  font-weight: 700;
}

.details-link:hover {
  text-decoration: underline;
}

.logistics {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 1.5rem;
  margin: 0 0 1rem 0;
  font-size: 0.875rem;
}

.logistics dt {
  color: #687780;
}

.logistics dd {
  margin: 0.2rem 0 0;
  font-weight: 600;
}

/* Añade esto a tus estilos existentes */
.btn-buscar {
  padding: 0 1.5rem;
  background: #025497;
  color: white;
  border: none;
  border-radius: 0.4rem;
  font-weight: bold;
  cursor: pointer;
}

.btn-filtros {
  padding: 0 1.2rem;
  background: #e3e8eb;
  color: #2c3e50;
  border: 1px solid #ccc;
  border-radius: 0.4rem;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.filtros-panel {
  margin-top: 0.5rem;
  padding-top: 1rem;
  border-top: 1px solid #dce4e8;
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
  align-items: center;
  animation: fadeIn 0.2s ease-in-out;
}

.filtro-grupo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.95rem;
  color: #2c3e50;
}

.filtro-grupo select {
  padding: 0.4rem 0.8rem;
  border-radius: 0.4rem;
  border: 1px solid #ccc;
  font-size: 0.95rem;
  outline: none;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-5px); }
  to { opacity: 1; transform: translateY(0); }
}

.resultados-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.resultados-count {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: #556670;
}

.btn-limpiar {
  padding: 0.4rem 0.9rem;
  background: transparent;
  color: #9c3025;
  border: 1px solid #e5b4af;
  border-radius: 0.4rem;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.btn-limpiar:hover {
  background: #fde9e7;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
}

.empty-state p {
  margin: 0;
}

.recomendados-section {
  margin-bottom: 2.25rem;
  padding: 1.5rem;
  border: 1px solid #d7e8e3;
  border-radius: 1rem;
  background: linear-gradient(135deg, #f3faf7, #f4f8fb);
}

.recomendados-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.recomendados-header h2 {
  margin: 0;
  color: #172c39;
  font-size: 1.45rem;
}

.configurar-gustos {
  color: #025497;
  font-size: 0.88rem;
  font-weight: 600;
  text-decoration: none;
}

.configurar-gustos:hover {
  text-decoration: underline;
}

.recomendados-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.rec-card {
  display: flex;
  flex-direction: column;
  padding: 1.15rem;
  border: 1px solid #e1ece9;
  border-radius: 0.75rem;
  background: #ffffff;
  box-shadow: 0 4px 12px rgb(20 50 70 / 5%);
}

.rec-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.65rem;
}

.afinidad-badge {
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: #e1f5f2;
  color: #12635b;
  font-size: 0.75rem;
  font-weight: 700;
}

.rec-rating {
  color: #a45b0a;
  font-size: 0.82rem;
  font-weight: 700;
}

.rec-card h3 {
  margin: 0 0 0.4rem;
  color: #1a1a1a;
  font-size: 1.08rem;
}

.rec-desc {
  margin: 0 0 0.75rem;
  color: #555;
  font-size: 0.88rem;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.rec-card .details-link {
  margin-top: auto;
  margin-bottom: 0;
  font-size: 0.88rem;
}

.card-media {
  display: block;
  margin: -1.5rem -1.5rem 1.15rem;
  overflow: hidden;
  border-radius: 0.75rem 0.75rem 0 0;
  aspect-ratio: 16 / 9;
  background: linear-gradient(130deg, #dceee9, #b9d8d1);
}

.rec-media {
  margin: -1.15rem -1.15rem 0.9rem;
}

.card-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.35s ease;
}

.card-media:hover img {
  transform: scale(1.04);
}

.place-title-link {
  color: inherit;
  text-decoration: none;
}

.place-title-link:hover {
  color: #025497;
  text-decoration: underline;
}

</style>