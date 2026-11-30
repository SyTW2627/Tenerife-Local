<script setup lang="ts">
import { RouterView } from 'vue-router'
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'
</script>

<template>
  <div class="page-container">
    <Header />
    <main class="main-content">
      <RouterView v-slot="{ Component, route }">
        <Transition name="page" mode="out-in">
          <component :is="Component" :key="route.path" />
        </Transition>
      </RouterView>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
.page-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100vh;
  background: var(--color-bg);
}

.main-content {
  display: flex;
  flex: 1;
  justify-content: center;
  align-items: stretch;
  width: 100%;
}

/* Evita que contenido ancho de una vista desborde el contenedor flex */
.main-content > * {
  min-width: 0;
}
</style>
