import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import ResenasDetalleView from '../ResenasDetalleView.vue'

vi.mock('@/api', () => ({ default: { get: vi.fn() } }))

const reseñas = [
  {
    _id: 'cinco',
    puntuacion: 5,
    comentario: 'Una visita estupenda',
    usuario: { nombre: 'Ana' },
    createdAt: '2026-04-01T10:00:00.000Z',
  },
  {
    _id: 'uno',
    puntuacion: 1,
    comentario: 'No me gustó',
    usuario: { nombre: 'Luis' },
    createdAt: '2026-03-01T10:00:00.000Z',
  },
  {
    _id: 'cuatro',
    puntuacion: 4,
    comentario: 'Muy bonito',
    usuario: { nombre: 'Marta' },
    createdAt: '2026-03-15T10:00:00.000Z',
  },
]

async function montar(tipoReferencia: 'Lugar' | 'Evento' = 'Lugar') {
  const listado = tipoReferencia === 'Lugar' ? 'lugares' : 'eventos'
  const id = tipoReferencia === 'Lugar' ? 'teide' : 'fiesta'
  const ruta = `/${listado}/:id/resenas`
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: ruta, component: ResenasDetalleView, props: { tipoReferencia } },
      { path: `/${listado}`, component: { template: '<div />' } },
      { path: `/${listado}/:id`, component: { template: '<div />' } },
      { path: '/login', component: { template: '<div />' } },
    ],
  })
  await router.push(`/${listado}/${id}/resenas`)
  await router.isReady()
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(ResenasDetalleView, {
    props: { tipoReferencia },
    global: { plugins: [router, pinia] },
  })
  await flushPromises()
  return { wrapper, router }
}

describe('ResenasDetalleView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/lugares/teide') return Promise.resolve({ data: { nombre: 'Teide' } })
      if (url === '/eventos/fiesta') return Promise.resolve({ data: { titulo: 'Fiesta local' } })
      if (url === '/resenas/Lugar/teide' || url === '/resenas/Evento/fiesta') {
        return Promise.resolve({ data: reseñas })
      }
      return Promise.reject(new Error(`Ruta inesperada: ${url}`))
    })
  })

  it('muestra la ficha, el promedio y la distribución, y permite filtrar reseñas', async () => {
    const { wrapper } = await montar()

    expect(wrapper.get('h1').text()).toBe('Teide')
    expect(wrapper.findAll('.breadcrumbs a').map((link) => link.attributes('href'))).toEqual([
      '/lugares',
      '/lugares/teide',
    ])
    expect(wrapper.get('.score-numero').text()).toBe('3.3')
    expect(wrapper.get('.score-total').text()).toBe('3 reseñas')
    expect(wrapper.findAll('.barra-row').map((row) => row.get('.barra-count').text())).toEqual([
      '1',
      '1',
      '0',
      '0',
      '1',
    ])

    await wrapper.findAll('.barra-row')[0]!.trigger('click')
    expect(wrapper.findAll('.resena-card').map((card) => card.text())).toEqual([
      expect.stringContaining('Una visita estupenda'),
    ])
    expect(wrapper.findAll('.barra-row')[0]!.attributes('aria-pressed')).toBe('true')

    await wrapper.get('.btn-quitar-filtro').trigger('click')
    expect(wrapper.findAll('.resena-card')).toHaveLength(3)
  })

  it('ordena las reseñas y crea los enlaces correctos para eventos', async () => {
    const { wrapper } = await montar('Evento')

    expect(wrapper.get('h1').text()).toBe('Fiesta local')
    expect(wrapper.findAll('.breadcrumbs a').map((link) => link.attributes('href'))).toEqual([
      '/eventos',
      '/eventos/fiesta',
    ])
    await wrapper.get('.custom-select-trigger').trigger('click')
    await wrapper.findAll('[role="option"]')[1]!.trigger('click')

    expect(wrapper.findAll('.resena-card').map((card) => card.get('.review-stars').attributes('aria-label')))
      .toEqual(['1 de 5 estrellas', '4 de 5 estrellas', '5 de 5 estrellas'])
  })
})
