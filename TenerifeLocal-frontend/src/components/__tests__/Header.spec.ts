import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'
import { useFavoritosStore } from '@/stores/favoritos'
import Header from '../Header.vue'

describe('Header', () => {
  let router: ReturnType<typeof createRouter>
  let wrapper: ReturnType<typeof mount>
  let pinia: ReturnType<typeof createPinia>

  beforeEach(async () => {
    sessionStorage.clear()
    pinia = createPinia()
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/lugares', component: { template: '<div />' } },
        {
          path: '/eventos',
          component: {
            template: '<div />',
          },
        },
        { path: '/about', component: { template: '<div />' } },
        { path: '/rutas', component: { template: '<div />' } },
        { path: '/profile', component: { template: '<div />' } },
        { path: '/login', component: { template: '<div />' } },
      ],
    })
    await router.push('/')
    await router.isReady()
    wrapper = mount(Header, {
      global: {
        plugins: [router, pinia],
      },
    })
  })

  afterEach(() => {
    wrapper.unmount()
    sessionStorage.clear()
  })

  it('renders the logo and brand name', () => {
    expect(wrapper.get('img.logo-icon').attributes('alt')).toBe('TenerifeLocal logo')
    expect(wrapper.get('.logo-text').text()).toBe('TenerifeLocal')
    expect(wrapper.get('.logo').attributes('href')).toBe('/')
  })

  it('shows the login link when no user is authenticated', () => {
    const links = wrapper.get('nav').findAll('a')

    expect(links.map((link) => link.text())).toEqual([
      'Inicio',
      'Lugares',
      'Eventos',
      'Acerca de',
      'Iniciar sesión',
    ])
    expect(links.map((link) => link.attributes('href'))).toEqual([
      '/',
      '/lugares',
      '/eventos',
      '/about',
      '/login',
    ])
    expect(wrapper.get('nav a[href="/"]').classes()).toContain('router-link-exact-active')
  })

  it('replaces the login link with the profile link when a user authenticates', async () => {
    useUsuarioStore(pinia).iniciarSesion('token', {
      id: '1',
      nombre: 'Ana',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })
    await nextTick()

    const links = wrapper.get('nav').findAll('a')

    expect(links.map((link) => link.text())).toEqual([
      'Inicio',
      'Lugares',
      'Eventos',
      'Acerca de',
      'Mis rutas',
      'Mi perfil',
    ])
    expect(wrapper.get('nav a[href="/rutas"]').text()).toBe('Mis rutas')
    expect(wrapper.get('nav a[href="/profile"]').text()).toBe('Mi perfil')
  })

  it('navigates to About us and marks it as active when clicked', async () => {
    await wrapper.get('nav a[href="/about"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/about')
  })

  it('navigates to login when the user is not authenticated', async () => {
    await wrapper.get('nav a[href="/login"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('navigates to the profile when authenticated', async () => {
    useUsuarioStore(pinia).iniciarSesion('token', {
      id: '1',
      nombre: 'Ana',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })
    await nextTick()
    await wrapper.get('nav a[href="/profile"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/profile')
  })

  it('adds the scrolled state when the page moves under the sticky header', async () => {
    expect(wrapper.get('header').classes()).not.toContain('is-scrolled')

    Object.defineProperty(window, 'scrollY', { value: 120, configurable: true })
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(wrapper.get('header').classes()).toContain('is-scrolled')

    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(wrapper.get('header').classes()).not.toContain('is-scrolled')
  })

  it('ofrece un acceso a Guardados con el número de elementos fuera del menú', async () => {
    expect(wrapper.get('.saved-link').attributes('href')).toBe('/guardados')
    expect(wrapper.get('.saved-link').attributes('aria-label')).toBe('Guardados: 0 elementos')
    expect(wrapper.find('.saved-count').exists()).toBe(false)
    expect(wrapper.get('nav').find('.saved-link').exists()).toBe(false)

    useFavoritosStore(pinia).guardar({ tipo: 'lugar', id: 'teide', titulo: 'Teide' })
    await nextTick()

    expect(wrapper.get('.saved-count').text()).toBe('1')
    expect(wrapper.get('.saved-link').attributes('aria-label')).toBe('Guardados: 1 elemento')
    useFavoritosStore(pinia).quitar('lugar', 'teide')
  })
})
