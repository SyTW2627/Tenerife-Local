import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import HomeView from '../HomeView.vue'

describe('HomeView', () => {
  it('renders the home heading and introduction', () => {
    const wrapper = mount(HomeView)

    expect(wrapper.get('h1').text()).toBe('Descubre el alma de Tenerife')
    expect(wrapper.get('.intro').text()).toContain(
      'Generamos una ruta inteligente combinando los imprescindibles con las verdaderas joyas locales.',
    )
  })
})
