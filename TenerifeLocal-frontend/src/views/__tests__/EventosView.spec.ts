import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AxiosResponse } from 'axios'
import api from '@/api'
import type { Evento } from '@/stores/eventos'
import { useUsuarioStore } from '@/stores/usuario'
import EventosView from '../EventosView.vue'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('../../components/Resenas.vue', () => ({
  default: { template: '<div class="resenas-mock" />' },
}))

const routerLinkStub = {
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

describe('EventosView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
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
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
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

  it('hides submission and admin buttons when no user is logged in', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Evento[]>)

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.find('a[href="/eventos/nuevo"]').exists()).toBe(false)
    expect(wrapper.find('a[href="/admin/eventos"]').exists()).toBe(false)
  })

  it('shows only "+ Proponer evento" for a regular logged-in user', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Evento[]>)
    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Pepe', email: 'pepe@test.com', rol: 'user' } as any

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.find('a[href="/eventos/nuevo"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/admin/eventos"]').exists()).toBe(false)
  })

  it('shows both "+ Proponer evento" and "Revisar pendientes" for an admin user', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Evento[]>)
    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '2', nombre: 'Admin', email: 'admin@test.com', rol: 'admin' } as any

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.find('a[href="/eventos/nuevo"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/admin/eventos"]').exists()).toBe(true)
  })

  it('loads and displays recommended events with affinity when logged in', async () => {
    const recomendadosMock = [
      {
        _id: 'san-andres',
        titulo: 'Las Tablas de San Andrés',
        tipo: 'festividad',
        fechaInicio: '2026-11-29T00:00:00.000Z',
        fechaFin: '2026-11-30T00:00:00.000Z',
        lugarReferencia: { _id: 'icod', nombre: 'Icod de los Vinos' },
        afinidad: 88,
        promedioValoracion: 4.7,
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/eventos/recomendados') {
        return { data: recomendadosMock } as unknown as AxiosResponse
      }
      return { data: [] } as unknown as AxiosResponse
    })

    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Pepe', email: 'pepe@test.com', rol: 'user' } as any

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/eventos/recomendados')
    expect(wrapper.find('.recomendados-section').exists()).toBe(true)
    expect(wrapper.text()).toContain('Recomendados para ti')
    expect(wrapper.text()).toContain('Las Tablas de San Andrés')
    expect(wrapper.text()).toContain('88% compatible')
    expect(wrapper.text()).toContain('Icod de los Vinos')
    expect(wrapper.text()).toContain('4.7')
  })

  it('hides recommended events when the user types in the search box', async () => {
    const recomendadosMock = [
      {
        _id: 'san-andres',
        titulo: 'Las Tablas de San Andrés',
        tipo: 'festividad',
        fechaInicio: '2026-11-29T00:00:00.000Z',
        fechaFin: '2026-11-30T00:00:00.000Z',
        lugarReferencia: null,
        afinidad: 75,
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/eventos/recomendados') {
        return { data: recomendadosMock } as unknown as AxiosResponse
      }
      return { data: [] } as unknown as AxiosResponse
    })

    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Pepe', email: 'pepe@test.com', rol: 'user' } as any

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.find('.recomendados-section').exists()).toBe(true)

    await wrapper.find('.search-box input').setValue('San Mateo')
    expect(wrapper.find('.recomendados-section').exists()).toBe(false)
  })

  it('does not request recommendations when no user is logged in', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Evento[]>)

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(api.get).not.toHaveBeenCalledWith('/eventos/recomendados')
    expect(wrapper.find('.recomendados-section').exists()).toBe(false)
  })
})