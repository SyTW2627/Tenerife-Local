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
        <textarea
          v-model="nuevaResena.comentario"
          rows="3"
          placeholder="¿Qué te pareció?"
          required
        ></textarea>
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
          <strong>{{
            typeof resena.usuario === 'object' && resena.usuario !== null
              ? resena.usuario.nombre || 'Usuario Anónimo'
              : 'Usuario Anónimo'
          }}</strong>
          <span>{{ '⭐'.repeat(resena.puntuacion) }}</span>
        </div>
        <p>{{ resena.comentario }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useResenasStore } from '@/stores/resenas'
import { useUsuarioStore } from '@/stores/usuario' // 1. Importamos el store de usuario

const props = defineProps<{
  referenciaId: string
  tipoReferencia: 'Lugar' | 'Evento'
}>()

const store = useResenasStore()
const usuarioStore = useUsuarioStore() // 2. Instanciamos el store

const clave = computed(() => `${props.tipoReferencia}:${props.referenciaId}`)
const resenas = computed(() => store.porReferencia[clave.value] ?? [])
const nuevaResena = ref({ puntuacion: 5, comentario: '' })

watch(
  () => clave.value,
  () => store.cargarResenas(props.tipoReferencia, props.referenciaId),
  { immediate: true },
)

async function enviarResena() {
  // 3. Bloqueamos el envío si no hay sesión iniciada
  if (!usuarioStore.usuario) {
    alert('Debes iniciar sesión para publicar una reseña.')
    return
  }

  const publicada = await store.publicarResena({
    usuario: usuarioStore.usuario.id, // 4. Mandamos el ID real del usuario logueado
    referenciaId: props.referenciaId,
    tipoReferencia: props.tipoReferencia,
    puntuacion: nuevaResena.value.puntuacion,
    comentario: nuevaResena.value.comentario,
  })

  if (publicada) nuevaResena.value.comentario = ''
}
</script>

<style scoped>
.resenas-section {
  margin-top: 2rem;
  border-top: 1px solid #ccc;
  padding-top: 1rem;
}
.resena-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 2rem;
  background: #f9f9f9;
  padding: 1rem;
  border-radius: 8px;
}
.form-group {
  display: flex;
  flex-direction: column;
}
.resena-card {
  border: 1px solid #eee;
  padding: 1rem;
  margin-bottom: 1rem;
  border-radius: 4px;
}
.resena-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}
.sin-resenas {
  color: #666;
  font-style: italic;
}
</style>
