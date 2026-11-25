import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AxiosResponse } from 'axios'
import api from '@/api'
import LugarView from '../LugarView.vue'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('@/components/Resenas.vue', () => ({
  default: {
    props: ['referenciaId', 'tipoReferencia'],
    template: '<div data-testid="reviews">Reseñas del lugar</div>',
  },
}))

async function montarVista(id: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/lugares', component: { template: '<div />' } },
      { path: '/lugares/:id', component: LugarView },
    ],
  })
  await router.push(`/lugares/${id}`)
  await router.isReady()

  return mount(LugarView, {
    global: { plugins: [createPinia(), router] },
  })
}

describe('LugarView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads detailed place information and lets visitors browse its gallery', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        _id: 'anaga',
        nombre: 'Parque Rural de Anaga',
        descripcion: 'Bosque de laurisilva y senderos.',
        etiquetaVisual: 'turquesa',
        categorias: ['Naturaleza', 'Senderismo'],
        direccion: 'Santa Cruz de Tenerife',
        imagenes: ['anaga-1.jpg', 'anaga-2.jpg'],
        sitioWeb: 'https://example.com/anaga',
        datosLogisticos: {
          horarioApertura: '08:00',
          horarioCierre: '18:00',
          tiempoEstimadoVisita: 180,
        },
      },
    } as AxiosResponse)

    const wrapper = await montarVista('anaga')
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/lugares/anaga')
    expect(wrapper.text()).toContain('Parque Rural de Anaga')
    expect(wrapper.text()).toContain('Santa Cruz de Tenerife')
    expect(wrapper.text()).toContain('08:00 – 18:00')
    expect(wrapper.get('[data-testid="reviews"]').text()).toBe('Reseñas del lugar')
    expect(wrapper.get('.hero-image').attributes('src')).toBe('anaga-1.jpg')

    await wrapper.get('button[aria-label="Ver imagen 2"]').trigger('click')
    expect(wrapper.get('.hero-image').attributes('src')).toBe('anaga-2.jpg')
  })

  it('shows a retry action when the place cannot be loaded', async () => {
    vi.mocked(api.get)
      .mockRejectedValueOnce(new Error('No se pudo conectar'))
      .mockResolvedValueOnce({
        data: {
          _id: 'teide',
          nombre: 'P.N. del Teide',
          descripcion: 'Paisaje volcánico.',
          etiquetaVisual: 'rojo',
          categorias: [],
        },
      } as AxiosResponse)

    const wrapper = await montarVista('teide')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo conectar')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('P.N. del Teide')
  })

  it('displays similar places and upcoming related events', async () => {
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/lugares/teide') {
        return {
          data: {
            _id: 'teide',
            nombre: 'P.N. del Teide',
            descripcion: 'Paisaje volcánico.',
            etiquetaVisual: 'rojo',
            categorias: ['Naturaleza', 'Senderismo'],
            imagenes: [],
          },
        } as unknown as AxiosResponse
      }

      if (url === '/lugares/teide/similares') {
        return {
          data: {
            similares: [
              {
                _id: 'anaga',
                nombre: 'Parque Rural de Anaga',
                descripcion: 'Senderos entre laurisilva.',
                etiquetaVisual: 'turquesa',
                promedioValoracion: 4.9,
              },
            ],
            eventosRelacionados: [
              {
                _id: 'ev-1',
                titulo: 'Observación de estrellas',
                tipo: 'actividad cultural',
                fechaInicio: '2026-12-10T00:00:00.000Z',
                fechaFin: '2026-12-10T00:00:00.000Z',
              },
            ],
          },
        } as unknown as AxiosResponse
      }

      return { data: [] } as unknown as AxiosResponse
    })

    const wrapper = await montarVista('teide')
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/lugares/teide/similares')
    expect(wrapper.text()).toContain('También te podría interesar')
    expect(wrapper.text()).toContain('Parque Rural de Anaga')
    expect(wrapper.find('a[href="/lugares/anaga"]').exists()).toBe(true)

    expect(wrapper.text()).toContain('Próximos eventos en P.N. del Teide')
    expect(wrapper.text()).toContain('Observación de estrellas')
  })

  it('keeps the main place visible if loading similar places fails', async () => {
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/lugares/teide') {
        return {
          data: {
            _id: 'teide',
            nombre: 'P.N. del Teide',
            descripcion: 'Paisaje volcánico.',
            etiquetaVisual: 'rojo',
            categorias: [],
            imagenes: [],
          },
        } as unknown as AxiosResponse
      }

      if (url === '/lugares/teide/similares') {
        throw new Error('Error de red')
      }

      return { data: [] } as unknown as AxiosResponse
    })

    const wrapper = await montarVista('teide')
    await flushPromises()

    expect(wrapper.text()).toContain('P.N. del Teide')
    expect(wrapper.text()).not.toContain('También te podría interesar')
    expect(wrapper.find('.error-card').exists()).toBe(false)
  })
})