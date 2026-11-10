<template>
  <div class="resenas-section">
    <h3>Reseñas ({{ resenas.length }})</h3>

    <!-- Formulario de nueva reseña -->
    <form @submit.prevent="enviarResena" class="resena-form">
      <div class="form-group">
        <label>Puntuación:</label>
        <select v-model="nuevaResena.puntuacion">
          <option v-for="n in 5" :key="n" :value="n">{{ n }} Estrellas ⭐</option>
        </select>
      </div>
      <div class="form-group">
        <label>Tu comentario:</label>
        <textarea v-model="nuevaResena.comentario" rows="3" placeholder="¿Qué te pareció?" required></textarea>
      </div>
      <button type="submit">Publicar Reseña</button>
    </form>

    <!-- Listado de reseñas -->
    <div class="lista-resenas">
      <div v-if="resenas.length === 0" class="sin-resenas">
        Aún no hay reseñas. ¡Sé el primero en opinar!
      </div>
      <div v-for="resena in resenas" :key="resena._id" class="resena-card">
        <div class="resena-header">
          <strong>{{ resena.usuario?.nombre || 'Usuario Anónimo' }}</strong>
          <span>{{ '⭐'.repeat(resena.puntuacion) }}</span>
        </div>
        <p>{{ resena.comentario }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';

// Recibimos el ID y el tipo (Lugar o Evento) desde la vista padre
const props = defineProps({
  referenciaId: { type: String, required: true },
  tipoReferencia: { type: String, required: true }
});

const resenas = ref([]);
const nuevaResena = ref({ puntuacion: 5, comentario: '' });

// 1. Obtener reseñas del backend
const cargarResenas = async () => {
  try {
    const res = await fetch(`http://localhost:3001/api/resenas/${props.tipoReferencia}/${props.referenciaId}`);
    if (res.ok) resenas.value = await res.json();
  } catch (error) {
    console.error("Error cargando reseñas:", error);
  }
};

// 2. Enviar reseña al backend
const enviarResena = async () => {
  try {
    const payload = {
      usuario: "111122223333444455556666", // ID temporal simulando usuario logueado
      referenciaId: props.referenciaId,
      tipoReferencia: props.tipoReferencia,
      puntuacion: nuevaResena.value.puntuacion,
      comentario: nuevaResena.value.comentario
    };

    const res = await fetch('http://localhost:3001/api/resenas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      const resenaGuardada = await res.json();
      resenas.value.unshift(resenaGuardada); // Añadir a la lista visualmente
      nuevaResena.value.comentario = ''; // Limpiar campo
    } else {
      alert("Hubo un problema al guardar la reseña. Revisa la conexión del servidor.");
    }
  } catch (error) {
    console.error("Error enviando reseña:", error);
  }
};

onMounted(cargarResenas);
</script>

<style scoped>
.resenas-section { margin-top: 2rem; border-top: 1px solid #ccc; padding-top: 1rem; }
.resena-form { display: flex; flex-direction: column; gap: 1rem; margin-bottom: 2rem; background: #f9f9f9; padding: 1rem; border-radius: 8px; }
.form-group { display: flex; flex-direction: column; }
.resena-card { border: 1px solid #eee; padding: 1rem; margin-bottom: 1rem; border-radius: 4px; }
.resena-header { display: flex; justify-content: space-between; margin-bottom: 0.5rem; }
.sin-resenas { color: #666; font-style: italic; }
</style>