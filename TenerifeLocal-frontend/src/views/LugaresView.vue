<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useLugaresStore } from '@/stores/lugares'
import { useUsuarioStore } from '@/stores/usuario'
import Resenas from '../components/Resenas.vue'

const lugaresStore = useLugaresStore()
const usuarioStore = useUsuarioStore()

// Variables reactivas
const textoBusqueda = ref('')
const usarMisGustos = ref(false)
const mostrarFiltros = ref(false) // Controla si el panel está abierto
const ordenSeleccionado = ref('') // Guarda el criterio de ordenación

const buscar = () => {
  let categoriasFiltro: string[] = []
  if (usarMisGustos.value && usuarioStore.usuario?.perfilViajero?.gustos) {
    categoriasFiltro = usuarioStore.usuario.perfilViajero.gustos
  }
  
  // Enviamos texto, gustos y el método de ordenación
  lugaresStore.obtenerLugares(textoBusqueda.value, categoriasFiltro, ordenSeleccionado.value)
}

onMounted(() => lugaresStore.obtenerLugares())
</script>

<template>
  <section class="lugares-page">
    <header class="page-heading">
      <p class="eyebrow">Descubre Tenerife</p>
      <h1>Lugares</h1>
      <p>Explora los rincones que hacen única a la isla.</p>
    </header>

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

    <p v-if="lugaresStore.cargando" class="status-message" role="status">Cargando lugares...</p>

    <div v-else-if="lugaresStore.error" class="status-message error-message" role="alert">
      <p>No se pudieron cargar los lugares: {{ lugaresStore.error }}</p>
      <button type="button" @click="lugaresStore.obtenerLugares()">Intentar de nuevo</button>
    </div>

    <p v-else-if="lugaresStore.lugares.length === 0" class="status-message">
      No se encontraron lugares con esos filtros.
    </p>

    <ul v-else class="places-grid">
      <li v-for="lugar in lugaresStore.lugares" :key="lugar._id" class="place-card">
        <div class="card-heading">
          <h2>{{ lugar.nombre }}</h2>
          <span class="place-tag" :class="`tag-${lugar.etiquetaVisual}`">
            {{ lugar.etiquetaVisual === 'rojo' ? 'Imprescindible' : 'Joyas locales' }}
          </span>
        </div>
        
        <!-- Mostramos las categorías del lugar de forma visual -->
        <div v-if="lugar.categorias && lugar.categorias.length" class="lugar-categorias">
          <span v-for="cat in lugar.categorias" :key="cat" class="cat-badge">{{ cat }}</span>
        </div>

        <p class="description">{{ lugar.descripcion }}</p>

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

<style scoped>
.lugares-page {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
  color: #2c3e50;
}

.page-heading {
  margin-bottom: 2rem;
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

/* ESTILOS DEL BUSCADOR */
.buscador-container {
  margin-bottom: 2rem;
  padding: 1.5rem;
  background: #f4f7f9;
  border-radius: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.search-box {
  display: flex;
  gap: 0.5rem;
}

.search-box input {
  flex: 1;
  padding: 0.8rem;
  border: 1px solid #ccc;
  border-radius: 0.4rem;
  font-size: 1rem;
}

.search-box button {
  padding: 0 1.5rem;
  background: #025497;
  color: white;
  border: none;
  border-radius: 0.4rem;
  font-weight: bold;
  cursor: pointer;
  transition: background 0.2s;
}

.search-box button:hover {
  background: #013e70;
}

.toggle-gustos {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  width: fit-content;
}

.vibe-text {
  font-size: 0.95rem;
  font-weight: 600;
  color: #025497;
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

</style>