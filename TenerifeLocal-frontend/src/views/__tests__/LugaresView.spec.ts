import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AxiosResponse } from 'axios'
import api from '@/api'
import type { Lugar } from '@/stores/lugares'
import LugaresView from '../LugaresView.vue'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

describe('LugaresView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads and displays places returned by the API', async () => {
    const lugares: Lugar[] = [
      {
        _id: 'teide',
        nombre: 'P.N. del Teide',
        categorias: [],
        descripcion: 'El pico más alto de España.',
        etiquetaVisual: 'rojo',
        datosLogisticos: { tiempoEstimadoVisita: 240 },
      },
    ]
    vi.mocked(api.get).mockResolvedValue({ data: lugares } as AxiosResponse<Lugar[]>)

    const wrapper = mount(LugaresView, {
      global: {
        plugins: [createPinia()],
        stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } },
      },
    })
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/lugares', { params: {} })
    expect(wrapper.text()).toContain('P.N. del Teide')
    expect(wrapper.text()).toContain('El pico más alto de España.')
    expect(wrapper.text()).toContain('240 min')
    expect(wrapper.get('a[href="/lugares/teide"]').text()).toContain('Ver detalles')
  })

  it('shows an error instead of rendering an invalid API response as place cards', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: '<!DOCTYPE html><html><body>Frontend fallback</body></html>',
    } as AxiosResponse<string>)

    const wrapper = mount(LugaresView, {
      global: {
        plugins: [createPinia()],
        stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } },
      },
    })
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain(
      'La API no devolvió una lista válida de lugares.',
    )
    expect(wrapper.findAll('.place-card')).toHaveLength(0)
  })
})
