import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import AdminLugaresView from '../AdminLugaresView.vue'
import api from '@/api'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

const mockPendientes = [
  {
    _id: 'lugar-1',
    nombre: 'Charco de La Laja',
    descripcion: 'Piscina natural volcánica.',
    etiquetaVisual: 'turquesa',
    categorias: ['Playa', 'Relax'],
    creadoPor: { nombre: 'Ana', email: 'ana@test.com' },
  },
]

describe('AdminLugaresView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra la lista de lugares pendientes al cargar', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockPendientes })

    const wrapper = mount(AdminLugaresView)
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/lugares/pendientes')
    expect(wrapper.text()).toContain('Charco de La Laja')
    expect(wrapper.text()).toContain('Ana')
  })

  it('aprueba un lugar y lo elimina de la lista de pendientes', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockPendientes })
    vi.mocked(api.patch).mockResolvedValue({ data: { message: 'Lugar aprobado correctamente.' } })

    const wrapper = mount(AdminLugaresView)
    await flushPromises()

    await wrapper.find('.btn-aprobar').trigger('click')
    await flushPromises()

    expect(api.patch).toHaveBeenCalledWith('/lugares/lugar-1/estado', { estado: 'aprobado' })
    expect(wrapper.text()).not.toContain('Charco de La Laja')
    expect(wrapper.text()).toContain('No hay lugares pendientes de revisión ahora mismo.')
  })

  it('rechaza un lugar y lo elimina de la lista de pendientes', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: mockPendientes })
    vi.mocked(api.patch).mockResolvedValue({ data: { message: 'Lugar rechazado correctamente.' } })

    const wrapper = mount(AdminLugaresView)
    await flushPromises()

    await wrapper.find('.btn-rechazar').trigger('click')
    await flushPromises()

    expect(api.patch).toHaveBeenCalledWith('/lugares/lugar-1/estado', { estado: 'rechazado' })
    expect(wrapper.text()).not.toContain('Charco de La Laja')
  })
})