import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import EventoView from '@/views/EventoView.vue'
import api from '@/api'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

const mockApiGet = vi.mocked(api.get)

function crearRouterPrueba() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/eventos', component: { template: '<div />' } },
      { path: '/eventos/:id', name: 'Evento', component: EventoView },
      { path: '/lugares/:id', name: 'Lugar', component: { template: '<div />' } },
    ],
  })
}

const eventoFuturoMock = {
  _id: 'ev-1',
  titulo: 'Las Tablas de San Andrés',
  descripcion: 'Tradición popular en Icod de los Vinos.',
  tipo: 'festividad',
  fechaInicio: '2099-11-29T00:00:00.000Z',
  fechaFin: '2099-11-30T00:00:00.000Z',
  lugarReferencia: {
    _id: 'lug-1',
    nombre: 'Icod de los Vinos',
    direccion: 'Plaza de la Pila, Icod de los Vinos',
    categorias: ['Cultura', 'Tradición'],
    etiquetaVisual: 'turquesa',
  },
}

const similaresMock = [
  {
    _id: 'ev-2',
    titulo: 'Romería de San Marcos',
    tipo: 'festividad',
    fechaInicio: '2099-04-25T00:00:00.000Z',
    fechaFin: '2099-04-25T00:00:00.000Z',
    lugarReferencia: { _id: 'lug-2', nombre: 'Tegueste' },
    promedioValoracion: 4.8,
  },
]

describe('EventoView.vue (SCRUM-122)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('carga y muestra el detalle del evento, el lugar asociado y los eventos similares', async () => {
    mockApiGet.mockImplementation((url) => {
      if (url === '/eventos/ev-1') return Promise.resolve({ data: eventoFuturoMock })
      if (url === '/eventos/ev-1/similares') return Promise.resolve({ data: similaresMock })
      return Promise.reject(new Error('URL no esperada'))
    })

    const router = crearRouterPrueba()
    await router.push('/eventos/ev-1')
    await router.isReady()

    const wrapper = mount(EventoView, {
      global: {
        plugins: [router],
        stubs: { Resenas: { template: '<div class="resenas-stub" />' } },
      },
    })

    await flushPromises()

    expect(wrapper.find('h1').text()).toBe('Las Tablas de San Andrés')
    expect(wrapper.text()).toContain('Tradición popular en Icod de los Vinos.')
    expect(wrapper.text()).toContain('Próximamente')
    expect(wrapper.text()).toContain('Duración: 2 días')
    expect(wrapper.text()).toContain('Icod de los Vinos')
    expect(wrapper.text()).toContain('Cultura')

    // Enlace al lugar asociado
    const linkLugar = wrapper.find('a[href="/lugares/lug-1"]')
    expect(linkLugar.exists()).toBe(true)

    // Eventos similares
    expect(wrapper.text()).toContain('Eventos similares')
    expect(wrapper.text()).toContain('Romería de San Marcos')
    expect(wrapper.find('a[href="/eventos/ev-2"]').exists()).toBe(true)
  })

  it('marca como "Finalizado" un evento cuya fecha ya ha pasado', async () => {
    mockApiGet.mockImplementation((url) => {
      if (url === '/eventos/ev-pasado') {
        return Promise.resolve({
          data: {
            ...eventoFuturoMock,
            _id: 'ev-pasado',
            fechaInicio: '2020-09-20T00:00:00.000Z',
            fechaFin: '2020-09-21T00:00:00.000Z',
            lugarReferencia: null,
          },
        })
      }
      return Promise.resolve({ data: [] })
    })

    const router = crearRouterPrueba()
    await router.push('/eventos/ev-pasado')
    await router.isReady()

    const wrapper = mount(EventoView, {
      global: {
        plugins: [router],
        stubs: { Resenas: true },
      },
    })

    await flushPromises()

    expect(wrapper.text()).toContain('Finalizado')
    expect(wrapper.text()).toContain('Lugar por confirmar')
  })

  it('muestra el estado de error y permite reintentar la carga', async () => {
    mockApiGet
      .mockRejectedValueOnce(new Error('No se encontró el evento solicitado'))
      .mockResolvedValueOnce({ data: eventoFuturoMock })
      .mockResolvedValueOnce({ data: [] })

    const router = crearRouterPrueba()
    await router.push('/eventos/ev-1')
    await router.isReady()

    const wrapper = mount(EventoView, {
      global: {
        plugins: [router],
        stubs: { Resenas: true },
      },
    })

    await flushPromises()

    expect(wrapper.find('.error-card').exists()).toBe(true)
    expect(wrapper.text()).toContain('No se encontró el evento solicitado')

    await wrapper.find('.error-card button').trigger('click')
    await flushPromises()

    expect(wrapper.find('h1').text()).toBe('Las Tablas de San Andrés')
  })
})