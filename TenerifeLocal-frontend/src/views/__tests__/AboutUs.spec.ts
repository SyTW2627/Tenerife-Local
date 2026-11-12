import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AboutUs from '../AboutUs.vue'

describe('AboutUs', () => {
  it('renders the about heading and introduction', () => {
    const wrapper = mount(AboutUs)

    expect(wrapper.get('h1').text()).toBe('Conectandote con el corazon de la isla')
    expect(wrapper.get('.intro').text()).toContain(
      'Somos un apasionado equipo de locales dedicados a mostrar a viajeros y viajeras',
    )
  })

  it('explains how visitors can discover the island and links to places', () => {
    const wrapper = mount(AboutUs)

    expect(wrapper.get('#mission-heading').text()).toContain('Viajar con curiosidad')
    expect(wrapper.findAll('.feature-card')).toHaveLength(3)
    expect(wrapper.findAll('a[href="/lugares"]')).toHaveLength(2)
  })
})
