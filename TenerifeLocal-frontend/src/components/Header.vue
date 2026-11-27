<!-- Header component-->
<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'

const usuarioStore = useUsuarioStore()

interface NavItem {
  name: string
  path: string
}

const navItems: NavItem[] = [
  { name: 'Home', path: '/' },
  { name: 'Lugares', path: '/lugares' },
  { name: 'Eventos', path: '/eventos' },
  { name: 'Acerca de', path: '/about' },
]
</script>

<template>
  <header class="app-header">
    <RouterLink to="/" class="logo">
      <img src="/tenlocal.svg" alt="Tenerife local logo" class="logo-icon" />
      <span href="/" class="logo-text">Tenerife local</span>
    </RouterLink>

    <nav class="nav-links">
      <RouterLink v-for="item in navItems" :key="item.path" :to="item.path">{{
        item.name
      }}</RouterLink>
      <RouterLink v-if="usuarioStore.usuario" to="/rutas">Mis rutas</RouterLink>
      <RouterLink v-if="usuarioStore.usuario" to="/profile">Mi perfil</RouterLink>
      <RouterLink v-else to="/login">Iniciar sesión</RouterLink>
    </nav>
  </header>
</template>

<style scoped>
.app-header {
  width: 100%;
  box-sizing: border-box;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #1a1a1a;
  color: #ffffff;
}

.logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-decoration: none;
  color: inherit;
  cursor: pointer;
}

.logo-icon {
  width: 50px;
  height: 50px;
  object-fit: contain;
}

.logo-text {
  font-size: 1.25rem;
  font-weight: bold;
}
.nav-links {
  display: flex;
  gap: 1.5rem;
}

.nav-links a {
  color: #a0a0a0;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
}

.nav-links a:hover {
  color: #ffffff;
}

.nav-links a.router-link-exact-active {
  color: #40c3ff;
  border-bottom: 2px solid #3292be;
}
</style>
