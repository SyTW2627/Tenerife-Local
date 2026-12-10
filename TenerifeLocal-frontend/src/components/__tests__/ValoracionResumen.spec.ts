import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ValoracionResumen from '../ValoracionResumen.vue'

describe('ValoracionResumen', () => {
  it('muestra el promedio con un decimal y el plural para varias reseñas', () => {
    const wrapper = mount(ValoracionResumen, {
      props: { promedio: 4.26, total: 12 },
    })

    expect(wrapper.get('strong').text()).toBe('4.3')
    expect(wrapper.get('strong').attributes('aria-label')).toBe('Valoración media 4.3 de 5')
    expect(wrapper.get('.valoracion-total').text()).toBe('· 12 reseñas')
  })

  it('usa el singular cuando solo hay una reseña', () => {
    const wrapper = mount(ValoracionResumen, {
      props: { promedio: 5, total: 1 },
    })

    expect(wrapper.get('.valoracion-total').text()).toBe('· 1 reseña')
  })

  it.each([
    { promedio: 0, total: 3 },
    { promedio: 4.5, total: 0 },
  ])('muestra el estado vacío si falta una valoración válida: %o', (props) => {
    const wrapper = mount(ValoracionResumen, { props })

    expect(wrapper.get('.valoracion-resumen--vacia').text()).toContain('Sin reseñas todavía')
    expect(wrapper.find('strong').exists()).toBe(false)
  })

  it('muestra el estado vacío cuando no se proporcionan reseñas', () => {
    const wrapper = mount(ValoracionResumen)

    expect(wrapper.get('.valoracion-resumen--vacia').text()).toContain('Sin reseñas todavía')
    expect(wrapper.find('strong').exists()).toBe(false)
  })
})
