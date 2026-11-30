<script setup lang="ts">
import landscape from '@/assets/imagenes-paisajes/paisaje 2.jpg'

const ideas = [
  {
    titulo: 'Busca lo que te apetece',
    texto:
      'Encuentra lugares por nombre y explora distintas categorías, desde playas hasta cultura.',
  },
  {
    titulo: 'Combina clásicos y sorpresas',
    texto:
      'Alterna los imprescindibles de la isla con joyas locales para crear un viaje con contrastes.',
  },
  {
    titulo: 'Déjate guiar por tus gustos',
    texto:
      'Con tu perfil, puedes filtrar los lugares para acercarte a las experiencias que más te gustan.',
  },
]
</script>

<template>
  <div class="about-container">
    <header class="about-hero">
      <img :src="landscape" alt="" class="hero-media" />
      <span class="hero-scrim" aria-hidden="true" />
      <div class="hero-copy">
        <p class="eyebrow hero-eyebrow">Tenerife, más allá de lo esperado</p>
        <h1>Conectándote con el <em>corazón</em> de la isla</h1>
        <p class="intro">
          Somos un apasionado equipo de locales dedicados a mostrar a viajeros y viajeras sitios que
          son menos conocidos pero que contienen vistas hermosas y actividades divertidas para
          visitar y disfrutar.
        </p>
        <a class="btn btn-light primary-link" href="/lugares"
          >Empieza a explorar <span aria-hidden="true">→</span></a
        >
      </div>
      <span class="hero-note" aria-hidden="true">Una isla. Miles de maneras de vivirla.</span>
    </header>

    <section class="mission-section reveal" aria-labelledby="mission-heading">
      <div class="section-heading">
        <p class="eyebrow"><span class="section-index" aria-hidden="true">01</span> Nuestra idea</p>
        <h2 id="mission-heading">Viajar con curiosidad <em>cambia el camino</em></h2>
      </div>
      <p class="mission-copy">
        Tenerife tiene mucho que contar, desde sus paisajes más conocidos hasta esos rincones que
        hacen que una visita se convierta en un recuerdo. Queremos ayudarte a encontrar planes que
        encajen contigo y a disfrutar la isla a tu propio ritmo.
      </p>
    </section>

    <section class="discovery-section reveal" aria-labelledby="discovery-heading">
      <div class="section-heading">
        <p class="eyebrow">
          <span class="section-index" aria-hidden="true">02</span> Descubre a tu manera
        </p>
        <h2 id="discovery-heading">El viaje empieza con una buena idea</h2>
        <p>Explora, encuentra inspiración y elige qué quieres vivir en Tenerife.</p>
      </div>

      <div class="feature-grid">
        <article v-for="(idea, indice) in ideas" :key="idea.titulo" class="feature-card">
          <span class="feature-index" aria-hidden="true">0{{ indice + 1 }}</span>
          <h3>{{ idea.titulo }}</h3>
          <p>{{ idea.texto }}</p>
        </article>
      </div>
    </section>

    <section class="closing-banner reveal" aria-labelledby="closing-heading">
      <span class="contour closing-contour" aria-hidden="true" />
      <div>
        <p class="eyebrow">Tu próxima historia te espera</p>
        <h2 id="closing-heading">¿Listo para descubrir <em>otro Tenerife?</em></h2>
      </div>
      <a class="btn btn-light secondary-link" href="/lugares"
        >Ver lugares <span aria-hidden="true">→</span></a
      >
    </section>
  </div>
</template>

<style scoped>
.about-container {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 1.5rem var(--page-gutter) 0;
  color: var(--color-text);
}

/* ---------- Hero ---------- */
.about-hero {
  position: relative;
  display: flex;
  min-height: clamp(460px, 70vh, 620px);
  align-items: flex-end;
  overflow: hidden;
  isolation: isolate;
  padding: clamp(2rem, 6vw, 4.5rem);
  border-radius: var(--radius-xl);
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
  animation: about-zoom 1.8s var(--ease-out) both;
}

.hero-scrim {
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    linear-gradient(0deg, rgb(6 18 24 / 90%) 0%, rgb(6 18 24 / 45%) 45%, rgb(6 18 24 / 5%) 80%),
    linear-gradient(90deg, rgb(6 18 24 / 50%), transparent 65%);
}

@keyframes about-zoom {
  from {
    transform: scale(1.07);
  }
  to {
    transform: scale(1);
  }
}

.hero-copy {
  max-width: 680px;
}

.hero-copy > * {
  animation: fade-up 700ms var(--ease-out) both;
}

.hero-copy > :nth-child(2) {
  animation-delay: 80ms;
}
.hero-copy > :nth-child(3) {
  animation-delay: 160ms;
}
.hero-copy > :nth-child(4) {
  animation-delay: 240ms;
}

.hero-eyebrow {
  color: var(--color-accent-light);
}

.about-hero h1 {
  max-width: 13ch;
  margin: 0 0 1.25rem;
  color: #ffffff;
  font-size: clamp(2.6rem, 6.4vw, 5rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.035em;
}

.about-hero h1 em {
  color: var(--color-accent-light);
}

.intro {
  max-width: 36rem;
  margin: 0 0 2rem;
  color: rgb(255 255 255 / 88%);
  font-size: clamp(1rem, 1.6vw, 1.15rem);
  line-height: 1.7;
}

.hero-note {
  position: absolute;
  top: clamp(1.5rem, 4vw, 2.25rem);
  right: clamp(1.5rem, 4vw, 2.25rem);
  color: rgb(255 255 255 / 80%);
  font-family: var(--font-display);
  font-size: 1rem;
  font-style: italic;
}

/* ---------- Misión ---------- */
.mission-section {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  gap: 2rem clamp(2rem, 6vw, 5rem);
  align-items: start;
  padding: clamp(4rem, 9vw, 6.5rem) 0;
  border-bottom: 1px solid var(--color-border);
}

.section-heading h2 {
  margin: 0;
  font-size: var(--text-2xl);
}

.mission-section h2 {
  font-size: clamp(2rem, 4.2vw, 3.1rem);
}

.mission-section h2 em {
  color: var(--color-primary);
}

/* Párrafo editorial con capitular */
.mission-copy {
  margin: 0;
  padding-bottom: 0.25rem;
  overflow: visible;
  color: var(--color-text);
  font-size: clamp(1.1rem, 1.8vw, 1.3rem);
  line-height: 1.7;
}

.mission-copy::first-letter {
  float: left;
  margin: 0.35rem 0.6rem 0 0;
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: 4.2rem;
  font-style: italic;
  line-height: 0.8;
}

/* ---------- Ideas ---------- */
.discovery-section {
  padding: clamp(4rem, 9vw, 6.5rem) 0;
}

.discovery-section .section-heading {
  margin-bottom: 2.5rem;
}

.discovery-section .section-heading h2 {
  font-size: clamp(2rem, 4.2vw, 3.1rem);
}

.discovery-section .section-heading > p:last-child {
  margin: 0.85rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-lg);
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--color-ink);
}

.feature-card {
  padding: 1.75rem 2rem 0.5rem 0;
}

.feature-card + .feature-card {
  padding-left: 2rem;
  border-left: 1px solid var(--color-border);
}

.feature-index {
  display: block;
  margin-bottom: 1.25rem;
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: 2.4rem;
  font-style: italic;
  line-height: 1;
}

.feature-card h3 {
  margin: 0 0 0.6rem;
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 600;
}

.feature-card p {
  margin: 0;
  color: var(--color-muted);
  line-height: 1.65;
}

/* ---------- Cierre ---------- */
.closing-banner {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem 2rem;
  overflow: hidden;
  isolation: isolate;
  padding: clamp(2.25rem, 6vw, 4rem);
  border-radius: var(--radius-xl);
  background:
    radial-gradient(ellipse at 100% 0%, rgb(226 89 43 / 30%), transparent 50%),
    linear-gradient(150deg, var(--color-primary-hover), var(--color-night));
  color: #ffffff;
}

.closing-contour {
  inset: -60% -10% -60% 35%;
  z-index: -1;
  color: rgb(255 255 255 / 8%);
}

.closing-banner .eyebrow {
  color: var(--color-accent-light);
}

.closing-banner h2 {
  max-width: 18ch;
  margin: 0;
  color: #ffffff;
  font-size: clamp(2rem, 4.6vw, 3.25rem);
  font-weight: 500;
}

.closing-banner h2 em {
  color: var(--color-accent-light);
}

@media (max-width: 820px) {
  .mission-section,
  .feature-grid {
    grid-template-columns: 1fr;
  }

  .feature-card,
  .feature-card + .feature-card {
    padding: 1.5rem 0;
    border-left: 0;
  }

  .feature-card + .feature-card {
    border-top: 1px solid var(--color-border);
  }

  .hero-note {
    display: none;
  }

  .secondary-link {
    width: 100%;
  }
}
</style>
