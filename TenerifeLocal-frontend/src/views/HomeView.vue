<!-- home us component -->
<script setup lang="ts">
import { RouterLink } from 'vue-router'
import landscape1 from '@/assets/imagenes-paisajes/paisaje 1.jpg'
import landscape2 from '@/assets/imagenes-paisajes/paisaje 2.jpg'
import landscape3 from '@/assets/imagenes-paisajes/paisaje 3.jpg'
import PasarelaResenas from '@/components/PasarelaResenas.vue'
import PasarelaEventos from '@/components/PasarelaEventos.vue'
import QueHagoAhora from '@/components/QueHagoAhora.vue'

const landscapes = [landscape1, landscape2, landscape3]
const backgroundImage = landscapes[Math.floor(Math.random() * landscapes.length)]

const destacados = [
  {
    titulo: 'Rutas a tu medida',
    texto: 'Itinerarios por días que combinan tus gustos, horarios y ritmo.',
  },
  {
    titulo: 'Joyas locales',
    texto: 'Rincones que no salen en las guías, propuestos por gente de la isla.',
  },
  { titulo: 'Agenda viva', texto: 'Fiestas, conciertos y tradiciones de toda la isla, al día.' },
]
</script>

<template>
  <div class="home-container">
    <header class="home-hero">
      <div class="tagline">
        <img :src="backgroundImage" alt="" class="hero-media" fetchpriority="high" />
        <span class="hero-scrim" aria-hidden="true" />
        <span class="contour hero-contour" aria-hidden="true" />

        <div class="hero-content">
          <p class="hero-eyebrow"><span aria-hidden="true" /> Tenerife como alguien de aquí</p>
          <h1>Descubre el <em>alma</em> de Tenerife</h1>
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
        </div>

        <p class="hero-coords" aria-hidden="true">28°16′ N · 16°38′ O</p>
      </div>

      <ol class="hero-highlights" aria-label="Qué ofrece TenerifeLocal">
        <li v-for="(item, indice) in destacados" :key="item.titulo">
          <span class="highlight-index" aria-hidden="true">0{{ indice + 1 }}</span>
          <div>
            <strong>{{ item.titulo }}</strong>
            <span>{{ item.texto }}</span>
          </div>
        </li>
      </ol>
    </header>

    <div class="home-sections">
      <QueHagoAhora id="que-hago-ahora" />
      <PasarelaResenas class="reveal" />
      <PasarelaEventos class="reveal" />
    </div>
  </div>
</template>

<style scoped>
.home-container {
  width: 100%;
  color: var(--color-text);
}

/* ---------- Hero a sangre completa ---------- */
.tagline {
  position: relative;
  display: flex;
  min-height: clamp(540px, 86vh, 780px);
  align-items: flex-end;
  overflow: hidden;
  isolation: isolate;
  background: var(--color-night);
  color: #ffffff;
}

.hero-media {
  position: absolute;
  inset: 0;
  z-index: -2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 40%;
  animation: hero-zoom 1.8s var(--ease-out) both;
}

/* Encuadre: viñeta inferior + lateral para que el texto respire con contraste AA */
.hero-scrim {
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    linear-gradient(180deg, rgb(6 18 24 / 42%) 0%, rgb(6 18 24 / 0%) 22%),
    linear-gradient(0deg, rgb(6 18 24 / 92%) 0%, rgb(6 18 24 / 55%) 38%, rgb(6 18 24 / 0%) 72%),
    linear-gradient(90deg, rgb(6 18 24 / 55%) 0%, rgb(6 18 24 / 0%) 62%);
}

.hero-contour {
  top: -25%;
  right: -18%;
  z-index: -1;
  width: min(900px, 110vw);
  aspect-ratio: 1;
  color: rgb(255 255 255 / 10%);
}

.hero-content {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 var(--page-gutter) clamp(3rem, 8vh, 5.5rem);
}

.hero-content > * {
  animation: fade-up 700ms var(--ease-out) both;
}

.hero-content > :nth-child(2) {
  animation-delay: 80ms;
}
.hero-content > :nth-child(3) {
  animation-delay: 160ms;
}
.hero-content > :nth-child(4) {
  animation-delay: 240ms;
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 1.25rem;
  color: rgb(255 255 255 / 88%);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.hero-eyebrow span {
  width: 2rem;
  height: 2px;
  border-radius: 2px;
  background: var(--color-accent);
}

.home-hero h1 {
  max-width: 11ch;
  margin: 0 0 1.5rem;
  color: #ffffff;
  font-size: var(--text-hero);
  font-weight: 500;
  line-height: 0.98;
  letter-spacing: -0.035em;
  text-shadow: 0 2px 30px rgb(0 0 0 / 25%);
}

.home-hero h1 em {
  color: var(--color-accent-light);
}

.intro {
  max-width: 34rem;
  margin: 0;
  color: rgb(255 255 255 / 90%);
  font-size: clamp(1.05rem, 1.6vw, 1.2rem);
  line-height: 1.65;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 2.25rem;
}

.hero-btn {
  min-height: 52px;
  padding: 0.9rem 1.6rem;
  font-size: var(--text-base);
}

.hero-coords {
  position: absolute;
  right: var(--page-gutter);
  bottom: 1.5rem;
  margin: 0;
  color: rgb(255 255 255 / 62%);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

@keyframes hero-zoom {
  from {
    transform: scale(1.08);
  }
  to {
    transform: scale(1);
  }
}

/* ---------- Tira editorial con numerales ---------- */
.hero-highlights {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 var(--page-gutter);
  list-style: none;
}

.hero-highlights li {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 2rem 1.75rem 2rem 0;
  border-bottom: 1px solid var(--color-border);
}

.hero-highlights li + li {
  padding-left: 1.75rem;
  border-left: 1px solid var(--color-border);
}

.highlight-index {
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-style: italic;
  line-height: 1;
}

.hero-highlights strong,
.hero-highlights div span {
  display: block;
}

.hero-highlights strong {
  margin-bottom: 0.3rem;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.hero-highlights div span {
  color: var(--color-muted);
  font-size: var(--text-sm);
  line-height: 1.55;
}

/* ---------- Secciones ---------- */
.home-sections {
  display: flex;
  flex-direction: column;
  gap: clamp(4rem, 9vw, 7rem);
  max-width: var(--page-max);
  margin: 0 auto;
  padding: clamp(3.5rem, 8vw, 6rem) var(--page-gutter) 0;
}

@media (max-width: 760px) {
  .tagline {
    min-height: clamp(520px, 82svh, 700px);
  }

  .hero-highlights {
    grid-template-columns: 1fr;
  }

  .hero-highlights li,
  .hero-highlights li + li {
    padding: 1.25rem 0;
    border-left: 0;
  }

  .hero-actions {
    width: 100%;
  }

  .hero-btn {
    flex: 1 1 auto;
  }

  .hero-coords {
    display: none;
  }
}
</style>
