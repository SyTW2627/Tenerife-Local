<!-- Header component-->
<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'

const usuarioStore = useUsuarioStore()
const route = useRoute()
const menuAbierto = ref(false)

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
  <header class="app-header">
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
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 50;
  width: 100%;
  border-bottom: 1px solid rgb(226 232 236 / 80%);
  background: rgb(255 255 255 / 86%);
  backdrop-filter: saturate(180%) blur(14px);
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
  width: 42px;
  height: 42px;
  object-fit: contain;
  transition: transform var(--transition-base);
}

.logo:hover .logo-icon {
  transform: rotate(-6deg) scale(1.05);
}

.logo-text {
  font-family: var(--font-display);
  font-size: 1.3rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.nav-link {
  padding: 0.5rem 0.85rem;
  border-radius: var(--radius-pill);
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.nav-link:hover {
  background: var(--color-surface-muted);
  color: var(--color-ink);
}

.nav-link.router-link-exact-active {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
}

.nav-cta {
  margin-left: 0.5rem;
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.nav-cta:hover,
.nav-cta.router-link-exact-active {
  background: var(--color-primary-hover);
  color: var(--color-on-primary);
}

.menu-toggle {
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  width: 44px;
  height: 44px;
  padding: 0 11px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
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
  }

  .nav-links {
    position: absolute;
    top: calc(100% + 1px);
    right: 0;
    left: 0;
    display: none;
    flex-direction: column;
    align-items: stretch;
    gap: 0.25rem;
    padding: 0.75rem var(--page-gutter) 1rem;
    border-bottom: 1px solid var(--color-border);
    background: var(--color-surface);
    box-shadow: var(--shadow-md);
  }

  .nav-links.is-open {
    display: flex;
    animation: fade-up 200ms var(--ease-out) both;
  }

  .nav-link {
    padding: 0.75rem 1rem;
    border-radius: var(--radius-md);
    font-size: var(--text-base);
  }

  .nav-cta {
    margin: 0.35rem 0 0;
    text-align: center;
  }
}
</style>
