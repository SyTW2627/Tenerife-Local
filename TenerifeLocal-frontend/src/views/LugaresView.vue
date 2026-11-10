<script setup lang="ts">
import { onMounted } from 'vue'
import { useLugaresStore } from '@/stores/lugares'
import Resenas from '../components/Resenas.vue';

const lugaresStore = useLugaresStore()

onMounted(() => lugaresStore.obtenerLugares())
</script>

<template>
  <section class="lugares-page">
    <header class="page-heading">
      <p class="eyebrow">Descubre Tenerife</p>
      <h1>Lugares</h1>
      <p>Explora los rincones que hacen única a la isla.</p>
    </header>

    <p v-if="lugaresStore.cargando" class="status-message" role="status">
      Cargando lugares...
    </p>

    <div v-else-if="lugaresStore.error" class="status-message error-message" role="alert">
      <p>No se pudieron cargar los lugares: {{ lugaresStore.error }}</p>
      <button type="button" @click="lugaresStore.obtenerLugares">Intentar de nuevo</button>
    </div>

    <p v-else-if="lugaresStore.lugares.length === 0" class="status-message">
      Todavía no hay lugares disponibles.
    </p>

    <ul v-else class="places-grid">
      <li v-for="lugar in lugaresStore.lugares" :key="lugar._id" class="place-card">
        <div class="card-heading">
          <h2>{{ lugar.nombre }}</h2>
          <span class="place-tag" :class="`tag-${lugar.etiquetaVisual}`">
            {{ lugar.etiquetaVisual === 'rojo' ? 'Imprescindible' : 'Joyas locales' }}
          </span>
        </div>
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

.description {
  margin: 1rem 0;
}

.logistics {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 1.5rem;
  margin: 0;
  font-size: 0.875rem;
}

.logistics dt {
  color: #687780;
}

.logistics dd {
  margin: 0.2rem 0 0;
  font-weight: 600;
}
</style>
