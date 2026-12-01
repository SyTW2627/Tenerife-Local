<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <footer class="app-footer">
    <span class="contour footer-contour" aria-hidden="true" />
    <div class="footer-inner">
      <div class="footer-lead">
        <p class="footer-statement">Tenerife, <em>como alguien de aquí.</em></p>
        <RouterLink to="/rutas/nueva" class="footer-cta link-arrow">
          Generar mi ruta <span aria-hidden="true">→</span>
        </RouterLink>
      </div>

      <nav class="footer-nav" aria-label="Enlaces del pie de página">
        <div>
          <p class="footer-heading">Explora</p>
          <RouterLink to="/lugares">Lugares</RouterLink>
          <RouterLink to="/eventos">Eventos</RouterLink>
          <RouterLink to="/rutas">Mis rutas</RouterLink>
        </div>
        <div>
          <p class="footer-heading">Proyecto</p>
          <RouterLink to="/about">Acerca de</RouterLink>
          <RouterLink to="/profile">Mi perfil</RouterLink>
        </div>
      </nav>
    </div>

    <div class="footer-bottom">
      <div class="footer-brand">
        <img src="/tenlocal.svg" alt="" class="footer-logo" aria-hidden="true" />
        <span>TenerifeLocal</span>
      </div>
      <span class="footer-text">Sistemas y Tecnologías Web 2026/2027 · Equipo 14</span>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  position: relative;
  width: 100%;
  margin-top: clamp(3rem, 8vw, 6rem);
  overflow: hidden;
  background: var(--color-night);
  color: rgb(255 255 255 / 72%);
}

.footer-contour {
  top: -30%;
  right: -12%;
  width: min(720px, 90vw);
  aspect-ratio: 1;
  color: rgb(255 255 255 / 7%);
}

.footer-inner,
.footer-bottom {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2rem 3rem;
  max-width: var(--page-max);
  margin: 0 auto;
  padding-inline: var(--page-gutter);
}

.footer-inner {
  align-items: flex-end;
  padding-block: clamp(3rem, 7vw, 4.5rem) 2.5rem;
}

.footer-statement {
  max-width: 14ch;
  margin: 0 0 1.25rem;
  color: #ffffff;
  font-family: var(--font-display);
  font-size: clamp(2.1rem, 5vw, 3.4rem);
  font-weight: 500;
  line-height: 1.05;
  letter-spacing: -0.025em;
}

.footer-statement em {
  color: var(--color-accent-light);
  font-style: italic;
}

.footer-cta {
  color: #ffffff;
  font-weight: 700;
  border-bottom: 1px solid rgb(255 255 255 / 35%);
  padding-bottom: 0.2rem;
  transition: border-color var(--transition-fast);
}

.footer-cta:hover {
  color: #ffffff;
  border-color: var(--color-accent-light);
}

.footer-nav {
  display: flex;
  gap: clamp(2rem, 6vw, 4.5rem);
}

.footer-nav div {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.footer-heading {
  margin: 0 0 0.35rem;
  color: rgb(255 255 255 / 48%);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.footer-nav a {
  color: rgb(255 255 255 / 82%);
  font-size: var(--text-sm);
  font-weight: 500;
}

.footer-nav a:hover {
  color: #ffffff;
}

.footer-bottom {
  align-items: center;
  gap: 0.75rem 1.5rem;
  padding-block: 1.25rem 1.5rem;
  border-top: 1px solid rgb(255 255 255 / 10%);
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #ffffff;
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 600;
}

.footer-logo {
  width: 26px;
  height: 26px;
}

.footer-text {
  color: rgb(255 255 255 / 60%);
  font-size: var(--text-sm);
}
</style>
