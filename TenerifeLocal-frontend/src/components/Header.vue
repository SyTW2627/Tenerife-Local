<!-- Header component-->
<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'
import { useFavoritosStore } from '@/stores/favoritos'

const usuarioStore = useUsuarioStore()
const favoritosStore = useFavoritosStore()
const route = useRoute()
const menuAbierto = ref(false)
const conScroll = ref(false)

// La cabecera gana sombra y opacidad cuando el contenido pasa por debajo
function actualizarScroll() {
  conScroll.value = window.scrollY > 8
}

onMounted(() => {
  actualizarScroll()
  window.addEventListener('scroll', actualizarScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', actualizarScroll)
})

interface NavItem {
  name: string
  path: string
}

const navItems: NavItem[] = [
  { name: 'Inicio', path: '/' },
  { name: 'Lugares', path: '/lugares' },
  { name: 'Eventos', path: '/eventos' },
  { name: 'Acerca de', path: '/about' },
]

// Cierra el menú móvil al navegar
watch(
  () => route?.fullPath,
  () => {
    menuAbierto.value = false
  },
)
</script>

<template>
  <header class="app-header" :class="{ 'is-scrolled': conScroll || menuAbierto }">
    <div class="header-inner">
      <RouterLink to="/" class="logo">
        <img src="/tenlocal.svg" alt="TenerifeLocal logo" class="logo-icon" />
        <span class="logo-text">TenerifeLocal</span>
      </RouterLink>

      <button
        type="button"
        class="menu-toggle"
        :aria-expanded="menuAbierto"
        aria-controls="navegacion-principal"
        :aria-label="menuAbierto ? 'Cerrar menú' : 'Abrir menú'"
        @click="menuAbierto = !menuAbierto"
      >
        <span class="menu-bar" aria-hidden="true" />
        <span class="menu-bar" aria-hidden="true" />
        <span class="menu-bar" aria-hidden="true" />
      </button>

      <nav id="navegacion-principal" class="nav-links" :class="{ 'is-open': menuAbierto }">
        <RouterLink v-for="item in navItems" :key="item.path" :to="item.path" class="nav-link">{{
          item.name
        }}</RouterLink>
        <RouterLink v-if="usuarioStore.usuario" to="/rutas" class="nav-link">Mis rutas</RouterLink>
        <RouterLink v-if="usuarioStore.usuario" to="/profile" class="nav-link nav-cta"
          >Mi perfil</RouterLink
        >
        <RouterLink v-else to="/login" class="nav-link nav-cta">Iniciar sesión</RouterLink>
      </nav>

      <!-- Acceso a "Guardados": fuera del menú para que esté a mano también en móvil -->
      <RouterLink
        to="/guardados"
        class="saved-link"
        :aria-label="`Guardados: ${favoritosStore.total} ${favoritosStore.total === 1 ? 'elemento' : 'elementos'}`"
        title="Guardados para después"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="M6.5 3.5h11a1 1 0 0 1 1 1v15.2a.6.6 0 0 1-.95.49L12 16.3l-5.55 3.89a.6.6 0 0 1-.95-.49V4.5a1 1 0 0 1 1-1Z"
          />
        </svg>
        <span v-if="favoritosStore.total" class="saved-count" aria-hidden="true">{{
          favoritosStore.total > 99 ? '99+' : favoritosStore.total
        }}</span>
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 50;
  width: 100%;
  border-bottom: 1px solid transparent;
  background: rgb(247 244 238 / 72%);
  backdrop-filter: saturate(170%) blur(16px);
  transition:
    background-color var(--transition-base),
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.app-header.is-scrolled {
  border-bottom-color: var(--color-border);
  background: rgb(255 255 255 / 88%);
  box-shadow: 0 10px 30px -22px rgb(12 26 33 / 45%);
}

.header-inner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  max-width: var(--page-max);
  min-height: var(--header-height);
  margin: 0 auto;
  padding: 0 var(--page-gutter);
}

.logo {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--color-ink);
  text-decoration: none;
}

.logo:hover {
  color: var(--color-ink);
}

.logo-icon {
  width: 40px;
  height: 40px;
  object-fit: contain;
  transition: transform var(--transition-slow);
}

.logo:hover .logo-icon {
  transform: rotate(-8deg) scale(1.06);
}

.logo-text {
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-weight: 600;
  letter-spacing: -0.025em;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-left: auto;
}

/* ---------- Acceso a Guardados ---------- */
.saved-link {
  position: relative;
  display: grid;
  flex: 0 0 auto;
  width: 44px;
  height: 44px;
  margin-left: -0.75rem;
  place-items: center;
  border: 1px solid var(--color-border-strong);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-ink);
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.saved-link svg {
  width: 1.2rem;
  height: 1.2rem;
  fill: transparent;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linejoin: round;
}

.saved-link:hover,
.saved-link.router-link-active {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.saved-link.router-link-active svg {
  fill: currentColor;
}

.saved-link:focus-visible {
  border-radius: 50%;
}

.saved-count {
  position: absolute;
  top: -0.3rem;
  right: -0.35rem;
  min-width: 1.25rem;
  height: 1.25rem;
  padding: 0 0.3rem;
  border: 2px solid var(--color-surface);
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-size: 0.68rem;
  font-weight: 800;
  line-height: 1;
  display: grid;
  place-items: center;
}

/* Enlaces de texto con subrayado que crece desde la izquierda */
.nav-link {
  position: relative;
  padding: 0.55rem 0.75rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
  text-decoration: none;
  transition: color var(--transition-fast);
}

.nav-link:not(.nav-cta)::after {
  content: '';
  position: absolute;
  right: 0.75rem;
  bottom: 0.3rem;
  left: 0.75rem;
  height: 2px;
  border-radius: 2px;
  background: var(--color-accent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--transition-base);
}

.nav-link:hover {
  color: var(--color-ink);
}

.nav-link:not(.nav-cta):hover::after {
  transform: scaleX(0.5);
}

.nav-link.router-link-active:not(.nav-cta):not([href='/']),
.nav-link.router-link-exact-active:not(.nav-cta) {
  color: var(--color-ink);
}

.nav-link.router-link-active:not(.nav-cta):not([href='/'])::after,
.nav-link.router-link-exact-active:not(.nav-cta)::after {
  transform: scaleX(1);
}

.nav-cta {
  margin-left: 0.6rem;
  padding: 0.6rem 1.15rem;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-on-primary);
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.nav-cta:hover,
.nav-cta.router-link-exact-active {
  background: var(--color-primary-hover);
  color: var(--color-on-primary);
}

.nav-cta:active {
  transform: scale(0.97);
}

.menu-toggle {
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  width: 44px;
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  cursor: pointer;
}

.menu-bar {
  display: block;
  height: 2px;
  border-radius: 2px;
  background: var(--color-ink);
  transition:
    transform var(--transition-base),
    opacity var(--transition-fast);
}

.menu-toggle[aria-expanded='true'] .menu-bar:nth-child(1) {
  transform: translateY(6px) rotate(45deg);
}

.menu-toggle[aria-expanded='true'] .menu-bar:nth-child(2) {
  opacity: 0;
}

.menu-toggle[aria-expanded='true'] .menu-bar:nth-child(3) {
  transform: translateY(-6px) rotate(-45deg);
}

@media (max-width: 820px) {
  .menu-toggle {
    display: flex;
    order: 3;
  }

  .saved-link {
    margin-right: -0.75rem;
    margin-left: auto;
  }

  .nav-links {
    position: absolute;
    top: calc(100% + 1px);
    right: 0;
    left: 0;
    display: none;
    flex-direction: column;
    align-items: stretch;
    gap: 0.15rem;
    padding: 0.75rem var(--page-gutter) 1.25rem;
    border-bottom: 1px solid var(--color-border);
    background: var(--color-surface);
    box-shadow: var(--shadow-lg);
  }

  .nav-links.is-open {
    display: flex;
  }

  /* Entrada escalonada de los enlaces del menú móvil */
  .nav-links.is-open .nav-link {
    animation: fade-up 260ms var(--ease-out) both;
  }

  .nav-links.is-open .nav-link:nth-child(2) {
    animation-delay: 30ms;
  }
  .nav-links.is-open .nav-link:nth-child(3) {
    animation-delay: 60ms;
  }
  .nav-links.is-open .nav-link:nth-child(4) {
    animation-delay: 90ms;
  }
  .nav-links.is-open .nav-link:nth-child(5) {
    animation-delay: 120ms;
  }
  .nav-links.is-open .nav-link:nth-child(6) {
    animation-delay: 150ms;
  }

  .nav-link {
    padding: 0.85rem 0.25rem;
    border-bottom: 1px solid var(--color-border);
    color: var(--color-ink);
    font-family: var(--font-display);
    font-size: 1.35rem;
    font-weight: 500;
  }

  .nav-link:not(.nav-cta)::after {
    display: none;
  }

  .nav-link.router-link-active:not(.nav-cta):not([href='/']),
  .nav-link.router-link-exact-active:not(.nav-cta) {
    color: var(--color-primary);
  }

  .nav-cta {
    margin: 0.85rem 0 0;
    padding: 0.85rem 1rem;
    border-bottom: 0;
    font-family: var(--font-sans);
    font-size: var(--text-base);
    font-weight: 700;
    text-align: center;
  }
}
</style>
