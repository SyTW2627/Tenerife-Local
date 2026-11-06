<!-- home us component -->
<script setup lang="ts">

</script>

<template>
  <div class="home-container">
    <header class="home-hero">
      <span class="tagline">
        <h1>Descubre el alma de Tenerife</h1>
        <p class="intro">
          Huye de los paquetes masificados. Generamos una ruta inteligente combinando los imprescindibles con las verdaderas joyas locales.
        </p>
      </span>
    </header>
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
  display: inline-block;
  color: #025497;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-size: 0.875rem;
  margin-bottom: 0.5rem;
}

.home-hero h1 {
  font-size: 2.25rem;
  color: #1a1a1a;
  margin: 0.5rem 0 1rem;
}

.intro {
  font-size: 0.85rem;
  color: #555555;
  max-width: 680px;
  margin: 0 auto;
  line-height: 1.6;
}
</style>