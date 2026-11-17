import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AxiosResponse } from 'axios'
import api from '@/api'
import type { Evento } from '@/stores/eventos'
import EventosView from '../EventosView.vue'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('../../components/Resenas.vue', () => ({
  default: { template: '<div class="resenas-mock" />' },
}))

describe('EventosView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads events from the API and shows their details in place-style cards', async () => {
    const eventos: Evento[] = [
      {
        _id: 'fiesta-local',
        titulo: 'Fiesta local',
        tipo: 'festividad',
        fechaInicio: '2026-08-15T00:00:00.000Z',
        fechaFin: '2026-08-16T00:00:00.000Z',
        lugarReferencia: { _id: 'plaza', nombre: 'Plaza del pueblo' },
      },
    ]
    vi.mocked(api.get).mockResolvedValue({ data: eventos } as AxiosResponse<Evento[]>)

    const wrapper = mount(EventosView, {
      global: { plugins: [createPinia()] },
    })
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/eventos', { params: {} })
    expect(wrapper.get('.place-card').text()).toContain('Fiesta local')
    expect(wrapper.get('.place-card').text()).toContain('festividad')
    expect(wrapper.get('.place-card').text()).toContain('15 ago 2026')
    expect(wrapper.get('.place-card').text()).toContain('16 ago 2026')
    expect(wrapper.get('.place-card').text()).toContain('Plaza del pueblo')
    expect(wrapper.find('.resenas-mock').exists()).toBe(true)
  })
})
