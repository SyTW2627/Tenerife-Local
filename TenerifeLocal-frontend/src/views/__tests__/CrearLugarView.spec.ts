import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import CrearLugarView from '../CrearLugarView.vue'
import api from '@/api'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn(),
  },
}))

describe('CrearLugarView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('envía un lugar nuevo y muestra el mensaje de confirmación', async () => {
    vi.mocked(api.post).mockResolvedValue({
      data: { message: 'Lugar enviado. Quedará visible en cuanto un administrador lo verifique.' },
    })

    const wrapper = mount(CrearLugarView, {
      global: { stubs: { RouterLink: true } },
    })

    await wrapper.find('#nombre').setValue('Charco de La Laja')
    await wrapper.find('#descripcion').setValue('Piscina natural en San Juan de la Rambla.')
    await wrapper.find('#direccion').setValue('San Juan de la Rambla')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith(
      '/lugares',
      expect.objectContaining({
        nombre: 'Charco de La Laja',
        descripcion: 'Piscina natural en San Juan de la Rambla.',
        etiquetaVisual: 'turquesa',
        direccion: 'San Juan de la Rambla',
      }),
    )
    expect(wrapper.text()).toContain('Lugar enviado.')
  })

  it('muestra un mensaje de error si el servidor rechaza la petición', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('Network Error'))

    const wrapper = mount(CrearLugarView, {
      global: { stubs: { RouterLink: true } },
    })

    await wrapper.find('#nombre').setValue('Lugar roto')
    await wrapper.find('#descripcion').setValue('Descripción de prueba')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(wrapper.find('.alert-error').exists()).toBe(true)
    expect(wrapper.text()).toContain('No se pudo enviar el lugar.')
  })
})