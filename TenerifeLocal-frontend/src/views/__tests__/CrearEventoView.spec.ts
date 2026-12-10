import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import type { AxiosResponse } from 'axios'
import CrearEventoView from '../CrearEventoView.vue'
import CustomDatePicker from '@/components/CustomDatePicker.vue'
import api from '@/api'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('CrearEventoView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.get).mockResolvedValue({
      data: [{ _id: 'lugar-1', nombre: 'Icod de los Vinos' }],
    } as unknown as AxiosResponse)
  })

  it('muestra error si la fecha de fin es anterior a la fecha de inicio', async () => {
    const wrapper = mount(CrearEventoView, {
      global: { stubs: { RouterLink: true } },
    })
    await flushPromises()

    const [pickerInicio, pickerFin] = wrapper.findAllComponents(CustomDatePicker)
    await wrapper.find('#titulo').setValue('Romería de prueba')
    pickerInicio!.vm.$emit('update:modelValue', '2026-11-30')
    pickerFin!.vm.$emit('update:modelValue', '2026-11-29')
    await nextTick()
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.find('.alert-error').text()).toContain(
      'La fecha de fin no puede ser anterior a la fecha de inicio.',
    )
    expect(api.post).not.toHaveBeenCalled()
  })

  it('envía el evento correctamente y muestra el mensaje de confirmación', async () => {
    vi.mocked(api.post).mockResolvedValue({
      data: { message: 'Evento enviado. Quedará visible en cuanto un administrador lo verifique.' },
    } as unknown as AxiosResponse)

    const wrapper = mount(CrearEventoView, {
      global: { stubs: { RouterLink: true } },
    })
    await flushPromises()

    const [pickerInicio, pickerFin] = wrapper.findAllComponents(CustomDatePicker)
    await wrapper.find('#titulo').setValue('Las Tablas de San Andrés')
    await wrapper.find('#tipo').setValue('festividad')
    pickerInicio!.vm.$emit('update:modelValue', '2026-11-29')
    pickerFin!.vm.$emit('update:modelValue', '2026-11-30')
    await nextTick()
    await wrapper.find('#lugar').setValue('lugar-1')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith(
      '/eventos',
      expect.objectContaining({
        titulo: 'Las Tablas de San Andrés',
        tipo: 'festividad',
        fechaInicio: '2026-11-29',
        fechaFin: '2026-11-30',
        lugarReferencia: 'lugar-1',
      }),
    )
    expect(wrapper.text()).toContain('Evento enviado.')
  })

  it('muestra un mensaje de error si el servidor rechaza la petición', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('Network Error'))

    const wrapper = mount(CrearEventoView, {
      global: { stubs: { RouterLink: true } },
    })
    await flushPromises()

    const [pickerInicio, pickerFin] = wrapper.findAllComponents(CustomDatePicker)
    await wrapper.find('#titulo').setValue('Evento con error')
    pickerInicio!.vm.$emit('update:modelValue', '2026-11-29')
    pickerFin!.vm.$emit('update:modelValue', '2026-11-30')
    await nextTick()
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(wrapper.find('.alert-error').exists()).toBe(true)
    expect(wrapper.text()).toContain('No se pudo enviar el evento.')
  })
})