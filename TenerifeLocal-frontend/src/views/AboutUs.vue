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
        <h1>Conectandote con el corazon de la isla</h1>
        <p class="intro">
          Somos un apasionado equipo de locales dedicados a mostrar a viajeros y viajeras sitios que
          son menos conocidos pero que contienen vistas hermosas y actividades divertidas para
          visitar y disfrutar.
        </p>
        <a class="primary-link" href="/lugares"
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
      <a class="secondary-link" href="/lugares">Ver lugares <span aria-hidden="true">→</span></a>
    </section>
  </div>
</template>

<style scoped>
.about-container {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 2rem 1.5rem 4rem;
  color: #2c3e50;
}

.about-hero {
  position: relative;
  display: flex;
  min-height: 390px;
  align-items: center;
  overflow: hidden;
  padding: clamp(2rem, 6vw, 4.5rem);
  border-radius: 1rem;
  background-position: center;
  background-size: cover;
  color: #ffffff;
}

.hero-copy {
  max-width: 660px;
}

.eyebrow {
  margin: 0 0 0.65rem;
  color: #148278;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.about-hero .eyebrow {
  color: #a8eee2;
}

.about-hero h1 {
  max-width: 600px;
  margin: 0 0 1rem;
  font-size: clamp(2.2rem, 5vw, 3.5rem);
  font-weight: 700;
  line-height: 1.08;
}

.intro {
  max-width: 620px;
  margin: 0 0 1.5rem;
  color: #f0f5f4;
  font-size: 1.05rem;
  line-height: 1.7;
}

.primary-link,
.secondary-link {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  border-radius: 0.5rem;
  font-weight: 700;
  text-decoration: none;
  transition:
    background-color 0.2s ease,
    transform 0.2s ease;
}

.primary-link {
  padding: 0.85rem 1.1rem;
  background: #ffffff;
  color: #124e49;
}

.primary-link:hover,
.secondary-link:hover {
  transform: translateY(-2px);
}

.primary-link:hover {
  background: #e8f7f3;
}

.hero-note {
  position: absolute;
  right: 1.5rem;
  bottom: 1.25rem;
  color: rgb(255 255 255 / 85%);
  font-size: 0.8rem;
}

.mission-section {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 2rem;
  align-items: center;
  padding: 4.5rem 1rem;
}

.section-heading h2,
.closing-banner h2 {
  margin: 0;
  color: #1b2c37;
  font-size: clamp(1.7rem, 3.3vw, 2.35rem);
  font-weight: 700;
  line-height: 1.2;
}

.mission-copy,
.section-heading > p:last-child {
  margin: 0;
  color: #56636b;
  font-size: 1.05rem;
  line-height: 1.8;
}

.discovery-section {
  padding: 3rem 0;
  border-top: 1px solid #e6ecee;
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
  gap: 1rem;
}

.feature-card {
  padding: 1.5rem;
  border: 1px solid #e3e9eb;
  border-radius: 0.8rem;
  background: #ffffff;
  box-shadow: 0 8px 24px rgb(20 50 70 / 5%);
}

.feature-icon {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  margin-bottom: 1.2rem;
  border-radius: 0.75rem;
  background: #e7f5f2;
  color: #13776c;
  font-size: 1.5rem;
}

.feature-card h3 {
  margin: 0 0 0.6rem;
  color: #1b2c37;
  font-size: 1.1rem;
  font-weight: 700;
}

.feature-card p {
  margin: 0;
  color: #56636b;
  line-height: 1.65;
}

.closing-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  margin-top: 2.5rem;
  padding: 2rem;
  border-radius: 0.9rem;
  background: #eef6f5;
}

.closing-banner .eyebrow {
  margin-bottom: 0.5rem;
}

.secondary-link {
  flex-shrink: 0;
  padding: 0.85rem 1.1rem;
  background: #12675e;
  color: #ffffff;
}

.secondary-link:hover {
  background: #0c514a;
}

@media (max-width: 700px) {
  .about-container {
    padding: 1.25rem 1rem 2.5rem;
  }

  .about-hero {
    min-height: 430px;
    align-items: flex-start;
    padding: 2rem 1.5rem 4rem;
  }

  .hero-note {
    right: 1rem;
    bottom: 1rem;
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
    padding: 1.5rem;
  }
}
</style>
