<!-- About us component -->
<script setup lang="ts"></script>

<template>
  <div class="about-container">
    <header class="about-hero">
      <span class="tagline">
        <h1>Conectandote con el corazon de la isla</h1>
        <p class="intro">
          Somos un apasionado equipo de locales dedicados a mostrar a viajeros y viajeras sitios que
          son menos conocidos pero que contienen vistas hermosas y actividades divertidas para
          visitar y disfrutar.
        </p>
      </span>
    </header>
  </div>
</template>

<style scoped>
.about-container {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
  color: #2c3e50;
}

.about-hero {
  text-align: center;
  margin-bottom: 4rem;
}

.tagline {
  display: inline-block;
  color: #42b883;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-size: 0.875rem;
  margin-bottom: 0.5rem;
}

.about-hero h1 {
  font-size: 2.5rem;
  margin: 0.5rem 0 1rem;
}

.intro {
  font-size: 1.15rem;
  color: #555555;
  max-width: 680px;
  margin: 0 auto;
  line-height: 1.6;
}
</style>
