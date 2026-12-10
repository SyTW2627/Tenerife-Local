import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import CustomDatePicker from '../CustomDatePicker.vue'

enableAutoUnmount(afterEach)

describe('CustomDatePicker', () => {
  it('abre el mes de la fecha seleccionada y emite una fecha elegida', async () => {
    const wrapper = mount(CustomDatePicker, {
      props: { modelValue: '2024-02-14' },
    })

    expect(wrapper.get('.trigger-text').text()).toBe('14/02/2024')
    await wrapper.get('.picker-trigger').trigger('click')

    expect(wrapper.get('.cal-title').text()).toBe('Febrero 2024')
    const dia = wrapper
      .findAll('.cal-day')
      .find((boton) => boton.text() === '15' && !boton.classes().includes('fuera'))
    expect(dia).toBeDefined()
    await dia!.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['2024-02-15']])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('deshabilita días fuera del rango permitido', async () => {
    const wrapper = mount(CustomDatePicker, {
      props: { modelValue: '2024-02-14', min: '2024-02-10', max: '2024-02-20' },
    })
    await wrapper.get('.picker-trigger').trigger('click')

    const diaAnterior = wrapper
      .findAll('.cal-day')
      .find((boton) => boton.text() === '9' && !boton.classes().includes('fuera'))
    const diaPosterior = wrapper
      .findAll('.cal-day')
      .find((boton) => boton.text() === '21' && !boton.classes().includes('fuera'))
    expect(diaAnterior?.element).toHaveProperty('disabled', true)
    expect(diaPosterior?.element).toHaveProperty('disabled', true)

    await diaPosterior!.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
  })

  it('cambia de año al navegar por los meses y permite borrar la fecha', async () => {
    const wrapper = mount(CustomDatePicker, {
      props: { modelValue: '2024-12-10' },
    })
    await wrapper.get('.picker-trigger').trigger('click')
    await wrapper.get('[aria-label="Mes siguiente"]').trigger('click')
    expect(wrapper.get('.cal-title').text()).toBe('Enero 2025')

    await wrapper.get('.btn-clear').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['']])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('no abre el calendario si está deshabilitado', async () => {
    const wrapper = mount(CustomDatePicker, {
      props: { modelValue: '', disabled: true },
    })

    expect(wrapper.get('.picker-trigger').element).toHaveProperty('disabled', true)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })
})
