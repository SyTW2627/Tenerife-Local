<!-- home us component -->
<script setup lang="ts">
import landscape1 from '@/assets/imagenes-paisajes/paisaje 1.jpg'
import landscape2 from '@/assets/imagenes-paisajes/paisaje 2.jpg'
import landscape3 from '@/assets/imagenes-paisajes/paisaje 3.jpg'
import PasarelaResenas from '@/components/PasarelaResenas.vue'
import PasarelaEventos from '@/components/PasarelaEventos.vue'

const landscapes = [landscape1, landscape2, landscape3]
const backgroundImage = landscapes[Math.floor(Math.random() * landscapes.length)]
</script>

<template>
  <div class="home-container">
    <header class="home-hero">
      <section
        class="tagline"
        :style="{
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.45)), url('${backgroundImage}')`,
        }"
      >
        <h1>Descubre el alma de Tenerife</h1>
        <p class="intro">
          Huye de los paquetes masificados. Generamos una ruta inteligente combinando los
          imprescindibles con las verdaderas joyas locales.
        </p>
      </section>
    </header>
    <PasarelaResenas />
    <PasarelaEventos />
  </div>
</template>

<style scoped>
.home-container {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
  color: #2c3e50;
}

.home-hero {
  text-align: center;
  margin-bottom: 4rem;
}

.tagline {
  display: flex;
  min-height: 320px;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 2rem;
  border-radius: 12px;
  background-position: center;
  background-size: cover;
  color: #ffffff;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-size: 0.875rem;
  margin-bottom: 0.5rem;
}

.home-hero h1 {
  font-size: 2.25rem;
  color: #ffffff;
  margin: 0.5rem 0 1rem;
}

.intro {
  font-size: 0.85rem;
  color: #ffffff;
  max-width: 680px;
  margin: 0 auto;
  line-height: 1.6;
  text-transform: none;
}
</style>
