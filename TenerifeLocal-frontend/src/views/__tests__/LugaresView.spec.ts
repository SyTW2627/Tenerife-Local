import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AxiosResponse } from 'axios'
import api from '@/api'
import type { Lugar } from '@/stores/lugares'
import { useUsuarioStore } from '@/stores/usuario'
import { useFavoritosStore } from '@/stores/favoritos'
import LugaresView from '../LugaresView.vue'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

const routerLinkStub = {
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

describe('LugaresView', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
    vi.mocked(api.get).mockReset()
    setActivePinia(createPinia())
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
        stubs: { RouterLink: routerLinkStub },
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
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain(
      'La API no devolvió una lista válida de lugares.',
    )
    expect(wrapper.findAll('.place-card')).toHaveLength(0)
  })

  it('hides submission and admin buttons when no user is logged in', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Lugar[]>)

    const wrapper = mount(LugaresView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.find('.btn-proponer').exists()).toBe(false)
    expect(wrapper.find('.btn-admin').exists()).toBe(false)
  })

  it('shows only "+ Proponer lugar" for a regular logged-in user', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Lugar[]>)
    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Pepe', email: 'pepe@test.com', rol: 'user' } as any

    const wrapper = mount(LugaresView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.find('a[href="/lugares/nuevo"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/admin/lugares"]').exists()).toBe(false)
  })

  it('shows both "+ Proponer lugar" and "Revisar pendientes" for an admin user', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Lugar[]>)
    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = {
      _id: '2',
      nombre: 'Admin',
      email: 'admin@test.com',
      rol: 'admin',
    } as any

    const wrapper = mount(LugaresView, {
      global: {
        stubs: { RouterLink: routerLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.find('a[href="/lugares/nuevo"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/admin/lugares"]').exists()).toBe(true)
  })

  it('loads and displays personalized recommendations with affinity when logged in', async () => {
    const recomendadosMock = [
      {
        _id: 'anaga',
        nombre: 'Parque Rural de Anaga',
        descripcion: 'Bosque de laurisilva en el norte.',
        etiquetaVisual: 'turquesa',
        afinidad: 92,
        promedioValoracion: 4.8,
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/lugares/recomendados') {
        return { data: recomendadosMock } as unknown as AxiosResponse
      }
      return { data: [] } as unknown as AxiosResponse
    })

    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Pepe', email: 'pepe@test.com', rol: 'user' } as any

    const wrapper = mount(LugaresView, {
      global: {
        stubs: { RouterLink: routerLinkStub, Resenas: true },
      },
    })
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/lugares/recomendados')
    expect(wrapper.find('.recomendados-section').exists()).toBe(true)
    expect(wrapper.text()).toContain('Recomendados para ti')
    expect(wrapper.text()).toContain('Parque Rural de Anaga')
    expect(wrapper.text()).toContain('92% compatible')
  })

  it('hides recommendations when the user is not logged in or applies a search filter', async () => {
    const recomendadosMock = [
      {
        _id: 'anaga',
        nombre: 'Parque Rural de Anaga',
        descripcion: 'Bosque de laurisilva.',
        etiquetaVisual: 'turquesa',
        afinidad: 85,
      },
    ]

    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/lugares/recomendados') {
        return { data: recomendadosMock } as unknown as AxiosResponse
      }
      return { data: [] } as unknown as AxiosResponse
    })

    const usuarioStore = useUsuarioStore()
    usuarioStore.usuario = { _id: '1', nombre: 'Pepe', email: 'pepe@test.com', rol: 'user' } as any

    const wrapper = mount(LugaresView, {
      global: {
        stubs: { RouterLink: routerLinkStub, Resenas: true },
      },
    })
    await flushPromises()

    expect(wrapper.find('.recomendados-section').exists()).toBe(true)

    // Al escribir en el buscador, la sección de recomendados debe ocultarse
    await wrapper.find('.search-box input').setValue('Teide')
    expect(wrapper.find('.recomendados-section').exists()).toBe(false)
  })

  it('shows a compact rating summary instead of the full review form in each card', async () => {
    const lugares: Lugar[] = [
      {
        _id: 'teide',
        nombre: 'P.N. del Teide',
        categorias: [],
        descripcion: 'El pico más alto de España.',
        etiquetaVisual: 'rojo',
        cantidadResenas: 2,
        promedioValoracion: 4.5,
      },
      {
        _id: 'anaga',
        nombre: 'Anaga',
        categorias: [],
        descripcion: 'Laurisilva.',
        etiquetaVisual: 'turquesa',
        cantidadResenas: 0,
        promedioValoracion: 0,
      },
    ]
    vi.mocked(api.get).mockResolvedValue({ data: lugares } as AxiosResponse<Lugar[]>)

    const wrapper = mount(LugaresView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()

    const cards = wrapper.findAll('.place-card')
    expect(cards).toHaveLength(2)
    expect(wrapper.find('.place-card form').exists()).toBe(false)
    expect(wrapper.find('.place-card textarea').exists()).toBe(false)
    expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining('/resenas/'))
    expect(cards[0]!.get('.valoracion-resumen').text()).toContain('4.5')
    expect(cards[0]!.get('.valoracion-resumen').text()).toContain('2 reseñas')
    expect(cards[1]!.get('.valoracion-resumen').text()).toContain('Sin reseñas todavía')
  })

  it('shows an accessible skeleton loader while places are loading', async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => {}))

    const wrapper = mount(LugaresView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await wrapper.vm.$nextTick()

    const loader = wrapper.get('.skeleton-loader')
    expect(loader.attributes('role')).toBe('status')
    expect(loader.text()).toContain('Cargando lugares...')
    expect(loader.findAll('.skeleton').length).toBeGreaterThan(0)
  })

  it('gives each card an editorial cover: the place photo when there is one, otherwise a duotone by type', async () => {
    const lugares: Lugar[] = [
      {
        _id: 'teide',
        nombre: 'Teide',
        categorias: ['Montaña'],
        descripcion: 'Volcán.',
        etiquetaVisual: 'rojo',
      },
      {
        _id: 'garachico',
        nombre: 'Garachico',
        categorias: [],
        descripcion: 'Piscinas naturales.',
        etiquetaVisual: 'turquesa',
        imagenes: ['/fotos/garachico.jpg'],
      },
    ]
    vi.mocked(api.get).mockResolvedValue({ data: lugares } as AxiosResponse<Lugar[]>)

    const wrapper = mount(LugaresView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()

    const [teide, garachico] = wrapper.findAll('.place-card')
    expect(teide!.get('.card-cover').classes()).toContain('cover-rojo')
    expect(teide!.get('.card-cover').attributes('aria-hidden')).toBe('true')
    expect(teide!.find('.card-cover img').exists()).toBe(false)
    expect(teide!.get('.cover-index').text()).toBe('01')
    expect(teide!.get('.place-tag').text()).toBe('Imprescindible')
    expect(teide!.get('h2').text()).toBe('Teide')
    expect(garachico!.get('.card-cover img').attributes('src')).toBe('/fotos/garachico.jpg')
    expect(garachico!.get('.place-tag').text()).toBe('Joya local')
  })

  it('permite guardar un lugar para después desde su tarjeta', async () => {
    localStorage.clear()
    const lugares: Lugar[] = [
      {
        _id: 'teide',
        nombre: 'P.N. del Teide',
        categorias: ['Montaña'],
        descripcion: 'El pico más alto de España.',
        etiquetaVisual: 'rojo',
      },
    ]
    vi.mocked(api.get).mockResolvedValue({ data: lugares } as AxiosResponse<Lugar[]>)
    const wrapper = mount(LugaresView, { global: { stubs: { RouterLink: routerLinkStub } } })
    await flushPromises()

    const boton = wrapper.get('.place-card .card-fav')
    expect(boton.attributes('aria-label')).toBe('Guardar «P.N. del Teide» para después')
    await boton.trigger('click')

    expect(boton.attributes('aria-pressed')).toBe('true')
    expect(useFavoritosStore().favoritos[0]).toMatchObject({
      tipo: 'lugar',
      id: 'teide',
      titulo: 'P.N. del Teide',
      categorias: ['Montaña'],
    })
    localStorage.clear()
  })

  it('aplica zona, presupuesto, accesibilidad y orden en la consulta', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Lugar[]>)

    const wrapper = mount(LugaresView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()
    await wrapper.get('.btn-filtros').trigger('click')
    await wrapper
      .findAll('.chips-row[aria-label="Filtrar por zona"] .filter-chip')
      .find((boton) => boton.text() === 'Norte')!
      .trigger('click')
    await wrapper
      .findAll('.chips-row[aria-label="Filtrar por presupuesto"] .filter-chip')
      .find((boton) => boton.text().includes('Económico'))!
      .trigger('click')
    await wrapper
      .findAll('.chips-row[aria-label="Filtrar por accesibilidad"] .filter-chip')
      .find((boton) => boton.text().includes('Alta'))!
      .trigger('click')

    await wrapper.get('[aria-label="Ordenar lugares por"]').trigger('click')
    await wrapper.findAll('[role="option"]')[1]!.trigger('click')
    await flushPromises()

    const llamadas = vi.mocked(api.get).mock.calls.filter(([url]) => url === '/lugares')
    expect(llamadas[llamadas.length - 1]?.[1]).toEqual({
      params: {
        orden: 'valoracion',
        zona: 'Norte',
        presupuesto: 'bajo',
        accesibilidad: 'alta',
      },
    })

    await wrapper.get('.btn-restablecer-panel').trigger('click')
    await flushPromises()
    const trasRestablecer = vi.mocked(api.get).mock.calls.filter(([url]) => url === '/lugares')
    expect(trasRestablecer[trasRestablecer.length - 1]?.[1]).toEqual({ params: {} })
    expect(wrapper.find('.btn-restablecer-panel').exists()).toBe(false)
    expect(wrapper.find('.filtros-badge').exists()).toBe(false)
  })

  it('envía los gustos de la persona al activar el filtro personalizado', async () => {
    useUsuarioStore().iniciarSesion('token', {
      id: 'usuario-1',
      nombre: 'Ana',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: { gustos: ['Playa', 'Relax'] },
    })
    vi.mocked(api.get).mockImplementation(async () => ({
      data: [],
    }) as unknown as AxiosResponse)

    const wrapper = mount(LugaresView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()
    await wrapper.get('.btn-filtros').trigger('click')
    await wrapper.get('.switch-gustos input').setValue(true)
    await flushPromises()

    const llamadas = vi.mocked(api.get).mock.calls.filter(([url]) => url === '/lugares')
    expect(llamadas[llamadas.length - 1]?.[1]).toEqual({
      params: { gustos: 'Playa,Relax' },
    })
    expect(wrapper.get('.filtros-badge').text()).toBe('1')
  })

  it('aplica inmediatamente la búsqueda manual con el texto normalizado', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] } as unknown as AxiosResponse<Lugar[]>)

    const wrapper = mount(LugaresView, {
      global: { stubs: { RouterLink: routerLinkStub } },
    })
    await flushPromises()
    await wrapper.get('.search-box input').setValue('  Anaga  ')
    await wrapper.get('.search-box input').trigger('keyup.enter')
    await flushPromises()

    const llamadas = vi.mocked(api.get).mock.calls.filter(([url]) => url === '/lugares')
    expect(llamadas[llamadas.length - 1]?.[1]).toEqual({ params: { texto: 'Anaga' } })
    expect(vi.mocked(api.get).mock.calls.filter(([url]) => url === '/lugares')).toHaveLength(2)
  })
})
