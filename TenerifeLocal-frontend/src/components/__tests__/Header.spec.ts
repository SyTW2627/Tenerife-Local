import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import Header from '../Header.vue'

describe('Header', () => {
  let router: ReturnType<typeof createRouter>
  let wrapper: ReturnType<typeof mount>

  beforeEach(async () => {
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/lugares', component: { template: '<div />' } },
        { path: '/about', component: { template: '<div />' } },
        { path: '/profile', component: { template: '<div />' } },
      ],
    })
    await router.push('/')
    await router.isReady()
    wrapper = mount(Header, {
      global: {
        plugins: [router],
      },
    })
  })

  afterEach(() => {
    wrapper.unmount()
  })

  it('renders the logo and brand name', () => {
    expect(wrapper.get('img.logo-icon').attributes('alt')).toBe('Tenerife local logo')
    expect(wrapper.get('.logo-text').text()).toBe('Tenerife local')
    expect(wrapper.get('.logo').attributes('href')).toBe('/')
  })

  it('renders the Home, places, About us, and profile navigation links', () => {
    const links = wrapper.get('nav').findAll('a')

    expect(links.map((link) => link.text())).toEqual([
      'Home',
      'Lugares',
      'About us',
      'Mi perfil',
      'Iniciar sesión',
    ])
    expect(links.map((link) => link.attributes('href'))).toEqual([
      '/',
      '/lugares',
      '/about',
      '/profile',
      '/login',
    ])
    expect(wrapper.get('nav a[href="/"]').classes()).toContain('router-link-exact-active')
  })

  it('navigates to About us and marks it as active when clicked', async () => {
    await wrapper.get('nav a[href="/about"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/about')
  })

  it('navigates to the profile when its link is clicked', async () => {
    await wrapper.get('nav a[href="/profile"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/profile')
  })
})
