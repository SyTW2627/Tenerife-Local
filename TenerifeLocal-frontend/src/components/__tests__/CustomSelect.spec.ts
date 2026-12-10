import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import CustomSelect from '../CustomSelect.vue'

enableAutoUnmount(afterEach)

const opciones = [
  { value: 'todos', label: 'Todos' },
  { value: 'eventos', label: 'Eventos' },
]

function montar(modelValue = 'todos') {
  return mount(CustomSelect, {
    props: { modelValue, options: opciones, ariaLabel: 'Filtrar resultados' },
  })
}

describe('CustomSelect', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('muestra la opción seleccionada y el estado accesible del menú', async () => {
    const wrapper = montar()

    expect(wrapper.get('button[aria-haspopup="listbox"]').text()).toContain('Todos')
    expect(wrapper.get('.custom-select-trigger').attributes('aria-label')).toBe(
      'Filtrar resultados',
    )
    expect(wrapper.get('.custom-select-trigger').attributes('aria-expanded')).toBe('false')

    await wrapper.get('.custom-select-trigger').trigger('click')

    expect(wrapper.get('.custom-select-trigger').attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('[role="listbox"]').findAll('[role="option"]')).toHaveLength(2)
    expect(wrapper.get('[role="option"][aria-selected="true"]').text()).toContain('Todos')
  })

  it('emite el nuevo valor al elegir otra opción y cierra el menú', async () => {
    const wrapper = montar()
    await wrapper.get('.custom-select-trigger').trigger('click')
    await wrapper.get('[role="option"][aria-selected="false"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['eventos']])
    expect(wrapper.emitted('change')).toEqual([['eventos']])
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })

  it('no emite cambios al elegir la opción ya seleccionada', async () => {
    const wrapper = montar()
    await wrapper.get('.custom-select-trigger').trigger('click')
    await wrapper.get('[role="option"][aria-selected="true"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('cierra el menú con Escape o al hacer clic fuera', async () => {
    const wrapper = montar()

    await wrapper.get('.custom-select-trigger').trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)

    await wrapper.get('.custom-select-trigger').trigger('click')
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })
})
