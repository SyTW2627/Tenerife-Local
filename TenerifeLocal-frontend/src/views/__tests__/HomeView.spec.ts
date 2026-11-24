import { mount } from '@vue/test-utils'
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
})
