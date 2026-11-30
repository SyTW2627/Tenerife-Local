<!-- home us component -->
<script setup lang="ts">
import { RouterLink } from 'vue-router'
import landscape1 from '@/assets/imagenes-paisajes/paisaje 1.jpg'
import landscape2 from '@/assets/imagenes-paisajes/paisaje 2.jpg'
import landscape3 from '@/assets/imagenes-paisajes/paisaje 3.jpg'
import PasarelaResenas from '@/components/PasarelaResenas.vue'
import PasarelaEventos from '@/components/PasarelaEventos.vue'

const landscapes = [landscape1, landscape2, landscape3]
const backgroundImage = landscapes[Math.floor(Math.random() * landscapes.length)]

const destacados = [
  { icono: '🗺️', titulo: 'Rutas a tu medida', texto: 'Itinerarios por días según tus gustos.' },
  { icono: '💎', titulo: 'Joyas locales', texto: 'Rincones que no salen en las guías.' },
  { icono: '🎉', titulo: 'Agenda viva', texto: 'Fiestas y eventos de toda la isla.' },
]
</script>

<template>
  <div class="home-container">
    <header class="home-hero">
      <section
        class="tagline"
        :style="{
          backgroundImage: `linear-gradient(115deg, rgb(8 28 38 / 82%) 0%, rgb(8 28 38 / 45%) 55%, rgb(8 28 38 / 15%) 100%), url('${backgroundImage}')`,
        }"
      >
        <p class="hero-eyebrow"><span aria-hidden="true">●</span> Tenerife como alguien de aquí</p>
        <h1>Descubre el alma de Tenerife</h1>
        <p class="intro">
          Huye de los paquetes masificados. Generamos una ruta inteligente combinando los
          imprescindibles con las verdaderas joyas locales.
        </p>
        <div class="hero-actions">
          <RouterLink to="/rutas/nueva" class="btn btn-primary hero-btn">
            Generar mi ruta <span aria-hidden="true">→</span>
          </RouterLink>
          <RouterLink to="/lugares" class="btn btn-glass hero-btn">Explorar lugares</RouterLink>
        </div>
      </section>

      <ul class="hero-highlights" aria-label="Qué ofrece TenerifeLocal">
        <li v-for="item in destacados" :key="item.titulo">
          <span class="highlight-icon" aria-hidden="true">{{ item.icono }}</span>
          <div>
            <strong>{{ item.titulo }}</strong>
            <span>{{ item.texto }}</span>
          </div>
        </li>
      </ul>
    </header>
    <PasarelaResenas />
    <PasarelaEventos />
  </div>
</template>

<style scoped>
.home-container {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 1.5rem var(--page-gutter) 2rem;
  color: var(--color-text);
}

.home-hero {
  margin-bottom: 3rem;
}

.tagline {
  display: flex;
  min-height: clamp(380px, 58vh, 520px);
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding: clamp(1.75rem, 6vw, 4.5rem);
  border-radius: var(--radius-xl);
  background-position: center;
  background-size: cover;
  box-shadow: var(--shadow-lg);
  color: #ffffff;
  text-align: left;
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 0 1rem;
  padding: 0.4rem 0.85rem;
  border: 1px solid rgb(255 255 255 / 30%);
  border-radius: var(--radius-pill);
  background: rgb(255 255 255 / 12%);
  backdrop-filter: blur(6px);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-eyebrow span {
  color: var(--color-accent);
  font-size: 0.6rem;
}

.home-hero h1 {
  max-width: 14ch;
  margin: 0 0 1rem;
  color: #ffffff;
  font-size: var(--text-hero);
  font-weight: 800;
  line-height: 1.04;
  letter-spacing: -0.03em;
}

.intro {
  max-width: 560px;
  margin: 0;
  color: rgb(255 255 255 / 90%);
  font-size: clamp(1rem, 1.6vw, 1.15rem);
  line-height: 1.65;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 2rem;
}

.hero-btn {
  min-height: 50px;
  padding: 0.85rem 1.5rem;
  font-size: var(--text-base);
}

.hero-highlights {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  max-width: 980px;
  margin: -2.25rem auto 0;
  padding: 0 1rem;
  list-style: none;
}

.hero-highlights li {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 1rem 1.15rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.highlight-icon {
  display: grid;
  flex: 0 0 auto;
  width: 2.6rem;
  height: 2.6rem;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--color-primary-soft);
  font-size: 1.25rem;
}

.hero-highlights strong,
.hero-highlights span {
  display: block;
}

.hero-highlights strong {
  color: var(--color-ink);
  font-size: var(--text-sm);
}

.hero-highlights div span {
  color: var(--color-muted);
  font-size: 0.82rem;
  line-height: 1.4;
}

@media (max-width: 760px) {
  .hero-highlights {
    grid-template-columns: 1fr;
    margin-top: 1rem;
    padding: 0;
  }

  .hero-actions {
    width: 100%;
  }

  .hero-btn {
    flex: 1 1 auto;
  }
}
</style>
