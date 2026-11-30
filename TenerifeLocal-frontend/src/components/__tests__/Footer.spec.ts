import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Footer from '../Footer.vue'

describe('Footer', () => {
  const wrapper = mount(Footer, {
    global: {
      stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } },
    },
  })

  it('cierra cada página con la frase de marca y la llamada a generar una ruta', () => {
    expect(wrapper.get('.footer-statement').text()).toBe('Tenerife, como alguien de aquí.')
    expect(wrapper.get('.footer-cta').attributes('href')).toBe('/rutas/nueva')
  })

  it('ofrece navegación secundaria y los créditos del proyecto', () => {
    const enlaces = wrapper.get('nav').findAll('a')
    expect(enlaces.map((a) => a.attributes('href'))).toEqual([
      '/lugares',
      '/eventos',
      '/rutas',
      '/about',
      '/profile',
    ])
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Enlaces del pie de página')
    expect(wrapper.get('.footer-text').text()).toBe(
      'Sistemas y Tecnologías Web 2026/2027 · Equipo 14',
    )
  })
})
