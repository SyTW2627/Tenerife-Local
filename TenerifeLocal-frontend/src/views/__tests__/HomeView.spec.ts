import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import HomeView from '../HomeView.vue'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: [] }),
  },
}))

describe('HomeView', () => {
  it('renders the home heading and introduction', () => {
    const wrapper = mount(HomeView, {
      global: {
        plugins: [createPinia()],
        stubs: { RouterLink: { template: '<a><slot /></a>' } },
      },
    })

    expect(wrapper.get('h1').text()).toBe('Descubre el alma de Tenerife')
    expect(wrapper.get('.intro').text()).toContain(
      'Generamos una ruta inteligente combinando los imprescindibles con las verdaderas joyas locales.',
    )
  })

  it('offers direct hero actions to generate a route and explore places', () => {
    const wrapper = mount(HomeView, {
      global: {
        plugins: [createPinia()],
        stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } },
      },
    })

    const acciones = wrapper.get('.hero-actions').findAll('a')
    expect(acciones.map((a) => a.text().replace('→', '').trim())).toEqual([
      'Generar mi ruta',
      'Explorar lugares',
    ])
    expect(acciones.map((a) => a.attributes('href'))).toEqual(['/rutas/nueva', '/lugares'])
  })

  it('incluye el recomendador "¿Qué hago ahora?" antes de las pasarelas', async () => {
    const wrapper = mount(HomeView, {
      global: {
        plugins: [createPinia()],
        stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } },
      },
    })
    await flushPromises()

    const secciones = wrapper.get('.home-sections').element.children
    expect(secciones[0]!.id).toBe('que-hago-ahora')
    expect(wrapper.get('#que-hago-titulo').text()).toBe('¿Qué hago ahora?')
  })
})
