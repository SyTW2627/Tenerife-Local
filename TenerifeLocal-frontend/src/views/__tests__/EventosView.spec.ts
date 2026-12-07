import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AxiosResponse } from 'axios'
import api from '@/api'
import type { Evento } from '@/stores/eventos'
import { useUsuarioStore } from '@/stores/usuario'
import EventosView from '../EventosView.vue'

enableAutoUnmount(afterEach)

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
        cantidadResenas: 3,
        promedioValoracion: 4.33,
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
    // El listado muestra solo un resumen compacto; las reseñas completas viven en el detalle
    expect(wrapper.find('.resenas-mock').exists()).toBe(false)
    expect(wrapper.get('.place-card .valoracion-resumen').text()).toContain('4.3')
    expect(wrapper.get('.place-card .valoracion-resumen').text()).toContain('3 reseñas')
  })

  it('shows the start date as a calendar-style cover on each event card', async () => {
    const eventos: Evento[] = [
      {
        _id: 'fiesta-local',
        titulo: 'Fiesta local',
        tipo: 'festividad',
        fechaInicio: '2026-08-15T00:00:00.000Z',
        fechaFin: '2026-08-16T00:00:00.000Z',
        lugarReferencia: null,
      },
    ]
    vi.mocked(api.get).mockResolvedValue({ data: eventos } as AxiosResponse<Evento[]>)

    const wrapper = mount(EventosView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()

    const portada = wrapper.get('.place-card .cover-evento')
    expect(portada.attributes('aria-hidden')).toBe('true')
    expect(portada.get('.cover-dia').text()).toBe('15')
    expect(portada.get('.cover-mes').text()).toContain('ago')
    expect(wrapper.get('.place-card h2').text()).toBe('Fiesta local')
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
    usuarioStore.usuario = {
      _id: '2',
      nombre: 'Admin',
      email: 'admin@test.com',
      rol: 'admin',
    } as any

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

  it('shows "Próximo evento" instead of "0% compatible" and links to the event detail page', async () => {
    const recomendadosMock = [
      {
        _id: 'san-andres',
        titulo: 'Las Tablas de San Andrés',
        tipo: 'festividad',
        fechaInicio: '2099-11-29T00:00:00.000Z',
        fechaFin: '2099-11-30T00:00:00.000Z',
        lugarReferencia: null,
        afinidad: 0,
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/eventos/recomendados') {
        return { data: recomendadosMock } as unknown as AxiosResponse
      }
      return { data: recomendadosMock } as unknown as AxiosResponse
    })

    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Pepe', email: 'pepe@test.com', rol: 'user' } as any

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    const badge = wrapper.get('.afinidad-badge')
    expect(badge.text()).toBe('Próximo evento')
    expect(badge.classes()).toContain('badge-proximo')
    expect(wrapper.text()).not.toContain('0% compatible')
    expect(wrapper.find('.rec-card a[href="/eventos/san-andres"]').exists()).toBe(true)
    expect(wrapper.find('.place-card a[href="/eventos/san-andres"]').exists()).toBe(true)
  })

  it('marks past events as "Finalizado" and leaves upcoming events unmarked', async () => {
    const eventos: Evento[] = [
      {
        _id: 'ev-futuro',
        titulo: 'Evento futuro',
        tipo: 'festividad',
        fechaInicio: '2099-11-29T00:00:00.000Z',
        fechaFin: '2099-11-30T00:00:00.000Z',
        lugarReferencia: null,
      },
      {
        _id: 'ev-pasado',
        titulo: 'Fiesta de San Mateo',
        tipo: 'evento local',
        fechaInicio: '2020-09-20T00:00:00.000Z',
        fechaFin: '2020-09-21T00:00:00.000Z',
        lugarReferencia: null,
      },
    ]
    vi.mocked(api.get).mockResolvedValue({ data: eventos } as AxiosResponse<Evento[]>)

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    const cards = wrapper.findAll('.place-card')
    expect(cards[0]!.classes()).not.toContain('evento-pasado')
    expect(cards[0]!.text()).not.toContain('Finalizado')
    expect(cards[1]!.classes()).toContain('evento-pasado')
    expect(cards[1]!.text()).toContain('Finalizado')
  })

  it('applies period, type and sort filters and resets them with the clear button', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Evento[]>)

    const wrapper = mount(EventosView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.find('.btn-limpiar').exists()).toBe(false)

    await wrapper.get('.btn-filtros').trigger('click')
    expect(wrapper.find('.filtros-panel').exists()).toBe(true)

    const botonChip = (grupoAria: string, texto: string) =>
      wrapper
        .get(`[aria-label="${grupoAria}"]`)
        .findAll('button')
        .find((b) => b.text().trim() === texto)!

    await botonChip('Filtrar por periodo', 'Próximos').trigger('click')
    await botonChip('Filtrar por tipo de evento', 'Festividad').trigger('click')

    await wrapper.get('#filtro-orden').trigger('click')
    await wrapper
      .findAll('[role="option"]')
      .find((b) => b.text().includes('Mayor valoración'))!
      .trigger('click')
    await flushPromises()

    expect(api.get).toHaveBeenLastCalledWith('/eventos', {
      params: {
        orden: 'valoracion',
        tipo: 'festividad',
        periodo: 'proximos',
      },
    })
    expect(wrapper.find('.btn-limpiar').exists()).toBe(true)

    await wrapper.get('.btn-limpiar').trigger('click')
    await flushPromises()

    expect(wrapper.find('.btn-limpiar').exists()).toBe(false)
    expect(api.get).toHaveBeenLastCalledWith('/eventos', { params: {} })
  })

  it('resolves a string lugar ID via /lugares/:id when lugarReferencia is not populated', async () => {
    // Simulates aggregate pipeline returning the raw ObjectId string instead of populated object
    const eventos: Evento[] = [
      {
        _id: 'fiesta-local',
        titulo: 'Fiesta local',
        tipo: 'festividad',
        fechaInicio: '2026-08-15T00:00:00.000Z',
        fechaFin: '2026-08-16T00:00:00.000Z',
        lugarReferencia: 'plaza-id-string',
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/eventos') return { data: eventos } as unknown as AxiosResponse
      if (url === '/lugares/plaza-id-string') return { data: { nombre: 'Plaza del Adelantado' } } as unknown as AxiosResponse
      return { data: [] } as unknown as AxiosResponse
    })

    const wrapper = mount(EventosView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/lugares/plaza-id-string')
    expect(wrapper.get('.place-card').text()).toContain('Plaza del Adelantado')
  })

  it('resolves lugar name via GET /eventos/:id when aggregate returns lugarReferencia:null', async () => {
    // Simulates the MongoDB aggregate $lookup failing (string ID stored, not ObjectId)
    // → aggregate overwrites lugarReferencia with null; we fall back to the detail endpoint
    const eventos: Evento[] = [
      {
        _id: 'feria-voluntariado',
        titulo: 'III Feria Insular de Voluntariado',
        tipo: 'evento local',
        fechaInicio: '2026-10-10T00:00:00.000Z',
        fechaFin: '2026-10-10T00:00:00.000Z',
        lugarReferencia: null,
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/eventos') return { data: eventos } as unknown as AxiosResponse
      if (url === '/eventos/feria-voluntariado')
        return {
          data: { lugarReferencia: { _id: 'parque-id', nombre: 'Parque García Sanabria (Santa Cruz)' } },
        } as unknown as AxiosResponse
      return { data: [] } as unknown as AxiosResponse
    })

    const wrapper = mount(EventosView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/eventos/feria-voluntariado')
    expect(wrapper.get('.place-card').text()).toContain('Parque García Sanabria (Santa Cruz)')
  })

  it('resolves lugar name for recommended event via GET /eventos/:id when lugarReferencia is null', async () => {
    // Same aggregate failure but in the recommendations endpoint
    const recomendadosMock = [
      {
        _id: 'carnaval-rec',
        titulo: 'Carnaval de Santa Cruz',
        tipo: 'festividad',
        fechaInicio: '2027-02-10T00:00:00.000Z',
        fechaFin: '2027-02-25T00:00:00.000Z',
        lugarReferencia: null,
        afinidad: 72,
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/eventos/recomendados') return { data: recomendadosMock } as unknown as AxiosResponse
      if (url === '/eventos/carnaval-rec')
        return {
          data: { lugarReferencia: { _id: 'recinto-id', nombre: 'Recinto Ferial del Sur' } },
        } as unknown as AxiosResponse
      return { data: [] } as unknown as AxiosResponse
    })

    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Ana', email: 'ana@test.com', rol: 'user' } as any

    const wrapper = mount(EventosView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/eventos/carnaval-rec')
    expect(wrapper.get('.rec-card').text()).toContain('Recinto Ferial del Sur')
  })

  it('resolves a string lugar ID in recommended events when lugarReferencia is not populated', async () => {
    const recomendadosMock = [
      {
        _id: 'carnaval',
        titulo: 'Carnaval de Santa Cruz',
        tipo: 'festividad',
        fechaInicio: '2027-02-10T00:00:00.000Z',
        fechaFin: '2027-02-25T00:00:00.000Z',
        lugarReferencia: 'recinto-id-string',
        afinidad: 72,
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/eventos/recomendados') return { data: recomendadosMock } as unknown as AxiosResponse
      if (url === '/lugares/recinto-id-string') return { data: { nombre: 'Recinto Ferial' } } as unknown as AxiosResponse
      return { data: [] } as unknown as AxiosResponse
    })

    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Ana', email: 'ana@test.com', rol: 'user' } as any

    const wrapper = mount(EventosView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/lugares/recinto-id-string')
    expect(wrapper.get('.rec-card').text()).toContain('Recinto Ferial')
  })
})
