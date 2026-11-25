import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import type { AxiosResponse } from 'axios'
import AdminEventosView from '../AdminEventosView.vue'
import api from '@/api'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

const mockPendientes = [
  {
    _id: 'evento-1',
    titulo: 'Las Tablas de San Andrés',
    tipo: 'festividad',
    fechaInicio: '2026-11-29T00:00:00.000Z',
    fechaFin: '2026-11-30T00:00:00.000Z',
    lugarReferencia: { _id: 'lugar-1', nombre: 'Icod de los Vinos' },
    creadoPor: { nombre: 'Carlos', email: 'carlos@test.com' },
  },
]

describe('AdminEventosView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra la lista de eventos pendientes al cargar', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: mockPendientes,
    } as unknown as AxiosResponse)

    const wrapper = mount(AdminEventosView)
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/eventos/pendientes')
    expect(wrapper.text()).toContain('Las Tablas de San Andrés')
    expect(wrapper.text()).toContain('Icod de los Vinos')
    expect(wrapper.text()).toContain('Carlos')
  })

  it('aprueba un evento y lo elimina de la lista de pendientes', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: mockPendientes,
    } as unknown as AxiosResponse)
    vi.mocked(api.patch).mockResolvedValue({
      data: { message: 'Evento aprobado correctamente.' },
    } as unknown as AxiosResponse)

    const wrapper = mount(AdminEventosView)
    await flushPromises()

    await wrapper.find('.btn-aprobar').trigger('click')
    await flushPromises()

    expect(api.patch).toHaveBeenCalledWith('/eventos/evento-1/estado', { estado: 'aprobado' })
    expect(wrapper.text()).not.toContain('Las Tablas de San Andrés')
    expect(wrapper.text()).toContain('No hay eventos pendientes de revisión ahora mismo.')
  })

  it('rechaza un evento y lo elimina de la lista de pendientes', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: mockPendientes,
    } as unknown as AxiosResponse)
    vi.mocked(api.patch).mockResolvedValue({
      data: { message: 'Evento rechazado correctamente.' },
    } as unknown as AxiosResponse)

    const wrapper = mount(AdminEventosView)
    await flushPromises()

    await wrapper.find('.btn-rechazar').trigger('click')
    await flushPromises()

    expect(api.patch).toHaveBeenCalledWith('/eventos/evento-1/estado', { estado: 'rechazado' })
    expect(wrapper.text()).not.toContain('Las Tablas de San Andrés')
  })
})