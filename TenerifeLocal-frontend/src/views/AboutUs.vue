<script setup lang="ts">
import landscape from '@/assets/imagenes-paisajes/paisaje 2.jpg'
</script>

<template>
  <div class="about-container">
    <header
      class="about-hero"
      :style="{
        backgroundImage: `linear-gradient(90deg, rgb(15 31 37 / 78%), rgb(15 31 37 / 24%)), url('${landscape}')`,
      }"
    >
      <div class="hero-copy">
        <p class="eyebrow">Tenerife, más allá de lo esperado</p>
        <h1>Conectándote con el corazón de la isla</h1>
        <p class="intro">
          Somos un apasionado equipo de locales dedicados a mostrar a viajeros y viajeras sitios que
          son menos conocidos pero que contienen vistas hermosas y actividades divertidas para
          visitar y disfrutar.
        </p>
        <a class="btn btn-light primary-link" href="/lugares"
          >Empieza a explorar <span aria-hidden="true">→</span></a
        >
      </div>
      <span class="hero-note">Una isla. Miles de maneras de vivirla.</span>
    </header>

    <section class="mission-section" aria-labelledby="mission-heading">
      <div class="section-heading">
        <p class="eyebrow">Nuestra idea</p>
        <h2 id="mission-heading">Viajar con curiosidad cambia el camino</h2>
      </div>
      <p class="mission-copy">
        Tenerife tiene mucho que contar, desde sus paisajes más conocidos hasta esos rincones que
        hacen que una visita se convierta en un recuerdo. Queremos ayudarte a encontrar planes que
        encajen contigo y a disfrutar la isla a tu propio ritmo.
      </p>
    </section>

    <section class="discovery-section" aria-labelledby="discovery-heading">
      <div class="section-heading">
        <p class="eyebrow">Descubre a tu manera</p>
        <h2 id="discovery-heading">El viaje empieza con una buena idea</h2>
        <p>Explora, encuentra inspiración y elige qué quieres vivir en Tenerife.</p>
      </div>

      <div class="feature-grid">
        <article class="feature-card">
          <span class="feature-icon" aria-hidden="true">⌕</span>
          <h3>Busca lo que te apetece</h3>
          <p>
            Encuentra lugares por nombre y explora distintas categorías, desde playas hasta cultura.
          </p>
        </article>
        <article class="feature-card">
          <span class="feature-icon" aria-hidden="true">✦</span>
          <h3>Combina clásicos y sorpresas</h3>
          <p>
            Alterna los imprescindibles de la isla con joyas locales para crear un viaje con
            contrastes.
          </p>
        </article>
        <article class="feature-card">
          <span class="feature-icon" aria-hidden="true">♡</span>
          <h3>Déjate guiar por tus gustos</h3>
          <p>
            Con tu perfil, puedes filtrar los lugares para acercarte a las experiencias que más te
            gustan.
          </p>
        </article>
      </div>
    </section>

    <section class="closing-banner" aria-labelledby="closing-heading">
      <div>
        <p class="eyebrow">Tu próxima historia te espera</p>
        <h2 id="closing-heading">¿Listo para descubrir otro Tenerife?</h2>
      </div>
      <a class="btn btn-primary secondary-link" href="/lugares"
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
  padding: 1.5rem var(--page-gutter) 3rem;
  color: var(--color-text);
}

.about-hero {
  position: relative;
  display: flex;
  min-height: 420px;
  align-items: center;
  overflow: hidden;
  padding: clamp(2rem, 6vw, 4.5rem) clamp(1.5rem, 6vw, 4.5rem) clamp(3.5rem, 7vw, 5rem);
  border-radius: var(--radius-xl);
  background-position: center;
  background-size: cover;
  box-shadow: var(--shadow-lg);
  color: #ffffff;
}

.hero-copy {
  max-width: 660px;
}

.eyebrow {
  margin: 0 0 0.65rem;
  color: var(--color-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.about-hero .eyebrow {
  color: #a5e9f5;
}

.about-hero h1 {
  max-width: 600px;
  margin: 0 0 1rem;
  color: #ffffff;
  font-size: var(--text-hero);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.03em;
}

.intro {
  max-width: 600px;
  margin: 0 0 1.75rem;
  color: rgb(255 255 255 / 90%);
  font-size: var(--text-lg);
  line-height: 1.7;
}

.primary-link,
.secondary-link {
  min-height: 48px;
  padding: 0.8rem 1.4rem;
  font-size: var(--text-base);
}

.hero-note {
  position: absolute;
  right: 1.5rem;
  bottom: 1.25rem;
  padding: 0.35rem 0.8rem;
  border-radius: var(--radius-pill);
  background: rgb(0 0 0 / 22%);
  backdrop-filter: blur(6px);
  color: rgb(255 255 255 / 92%);
  font-size: var(--text-xs);
  font-weight: 600;
}

.mission-section {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 2rem 3rem;
  align-items: start;
  padding: clamp(3rem, 7vw, 4.5rem) 0.5rem;
}

.section-heading h2,
.closing-banner h2 {
  margin: 0;
  font-size: var(--text-2xl);
  line-height: 1.2;
}

/* line-height cómodo y sin recortes: la última palabra ("ritmo.") no se corta */
.mission-copy,
.section-heading > p:last-child {
  margin: 0;
  padding-bottom: 0.15em;
  overflow: visible;
  color: var(--color-muted);
  font-size: var(--text-lg);
  line-height: 1.75;
}

.discovery-section {
  padding: 3rem 0;
  border-top: 1px solid var(--color-border);
}

.discovery-section .section-heading {
  max-width: 650px;
  margin-bottom: 1.75rem;
}

.section-heading > p:last-child {
  margin-top: 0.75rem;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.25rem;
}

.feature-card {
  padding: 1.6rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  transition:
    transform var(--transition-base),
    box-shadow var(--transition-base);
}

.feature-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-3px);
}

.feature-icon {
  display: grid;
  width: 2.9rem;
  height: 2.9rem;
  place-items: center;
  margin-bottom: 1.1rem;
  border-radius: var(--radius-md);
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: 1.45rem;
}

.feature-card h3 {
  margin: 0 0 0.5rem;
  font-size: var(--text-lg);
}

.feature-card p {
  margin: 0;
  color: var(--color-muted);
  line-height: 1.65;
}

.closing-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  margin-top: 2rem;
  padding: clamp(1.5rem, 4vw, 2.25rem);
  border: 1px solid rgb(14 116 144 / 15%);
  border-radius: var(--radius-xl);
  background:
    radial-gradient(ellipse at top right, rgb(240 138 60 / 14%), transparent 55%),
    linear-gradient(135deg, var(--color-primary-soft), var(--color-surface));
}

.closing-banner .eyebrow {
  margin-bottom: 0.5rem;
}

.secondary-link {
  flex-shrink: 0;
}

@media (max-width: 760px) {
  .about-hero {
    min-height: 440px;
    align-items: flex-start;
    padding: 2rem 1.5rem 4.5rem;
  }

  .hero-note {
    right: 1rem;
    bottom: 1rem;
    left: 1rem;
    text-align: center;
  }

  .mission-section {
    grid-template-columns: 1fr;
    gap: 1rem;
    padding: 3rem 0.25rem;
  }

  .feature-grid {
    grid-template-columns: 1fr;
  }

  .closing-banner {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
