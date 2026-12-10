import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CustomTimePicker from '../CustomTimePicker.vue'

enableAutoUnmount(afterEach)

describe('CustomTimePicker', () => {
  let descriptor: PropertyDescriptor | undefined

  afterEach(() => {
    if (descriptor) {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', descriptor)
      descriptor = undefined
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
    }
  })

  it('muestra la hora elegida y limita las opciones de minutos según el paso', async () => {
    descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    })

    const wrapper = mount(CustomTimePicker, {
      props: { modelValue: '09:15', minuteStep: 15 },
    })
    await wrapper.get('.picker-trigger').trigger('click')

    expect(wrapper.get('[role="dialog"]').attributes('aria-label')).toContain('formato 24h')
    expect(wrapper.findAll('.time-col-wrap')[0]!.findAll('.time-option')).toHaveLength(24)
    expect(wrapper.findAll('.time-col-wrap')[1]!.findAll('.time-option').map((opcion) => opcion.text()))
      .toEqual(['00', '15', '30', '45'])
    expect(wrapper.find('.time-option.activo')?.text()).toBe('09')
  })

  it('emite la nueva hora conservando la otra parte y permite limpiar', async () => {
    descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    })

    const wrapper = mount(CustomTimePicker, { props: { modelValue: '09:15' } })
    await wrapper.get('.picker-trigger').trigger('click')
    await wrapper.get('.time-col-wrap').findAll('.time-option')[10]!.trigger('click')
    await wrapper.get('.time-col-wrap:nth-child(2) .time-option').trigger('click')
    await wrapper.get('.btn-clear').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['10:15'], ['09:00'], ['']])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('aplica el mínimo y máximo admitidos para el paso de minutos', async () => {
    descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    })

    const wrapper = mount(CustomTimePicker, {
      props: { modelValue: '', minuteStep: 60 },
    })
    await wrapper.get('.picker-trigger').trigger('click')

    expect(wrapper.findAll('.time-col-wrap')[1]!.findAll('.time-option').map((opcion) => opcion.text()))
      .toEqual(['00', '30'])
  })

  it('ignora la apertura si está deshabilitado', async () => {
    const wrapper = mount(CustomTimePicker, {
      props: { modelValue: '', disabled: true },
    })

    expect(wrapper.get('.picker-trigger').element).toHaveProperty('disabled', true)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })
})
