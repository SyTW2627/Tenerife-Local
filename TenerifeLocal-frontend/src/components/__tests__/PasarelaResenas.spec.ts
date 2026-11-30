import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PasarelaResenas from '../PasarelaResenas.vue'

const routerLinkStub = { props: ['to'], template: '<a :href="to"><slot /></a>' }

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/api', () => ({ default: { get } }))

const lugares = [
  {
    _id: 'lugar-1',
    nombre: 'Teide',
    descripcion: 'Volcán',
    etiquetaVisual: 'rojo' as const,
    categorias: [],
  },
  {
    _id: 'lugar-2',
    nombre: 'Anaga',
    descripcion: 'Parque rural',
    etiquetaVisual: 'turquesa' as const,
    categorias: [],
  },
  {
    _id: 'lugar-3',
    nombre: 'Garachico',
    descripcion: 'Pueblo costero',
    etiquetaVisual: 'rojo' as const,
    categorias: [],
  },
  {
    _id: 'lugar-4',
    nombre: 'La Orotava',
    descripcion: 'Villa histórica',
    etiquetaVisual: 'turquesa' as const,
    categorias: [],
  },
]

function respuestaApi(resumenes: unknown[]) {
  get.mockImplementation((ruta: string) => {
    if (ruta === '/lugares') return Promise.resolve({ data: lugares })
    if (ruta === '/resenas/resumen/lugares') {
      return Promise.resolve({ data: resumenes })
    }
    return Promise.reject(new Error(`Ruta inesperada: ${ruta}`))
  })
}

describe('PasarelaResenas', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    get.mockReset()
  })

  it('muestra los tres lugares con mejor promedio y permite navegar', async () => {
    respuestaApi([
      { referenciaId: 'lugar-1', promedio: 4.1, total: 10 },
      { referenciaId: 'lugar-2', promedio: 4.9, total: 2 },
      { referenciaId: 'lugar-3', promedio: 4.7, total: 5 },
      { referenciaId: 'lugar-4', promedio: 4.2, total: 6 },
    ])

    const wrapper = mount(PasarelaResenas, { global: { stubs: { RouterLink: routerLinkStub } } })
    await flushPromises()

    expect(wrapper.get('h3').text()).toBe('Anaga')
    await wrapper.get('[aria-label="Siguiente lugar"]').trigger('click')
    expect(wrapper.get('h3').text()).toBe('Garachico')
    expect(wrapper.text()).toContain('4.7 / 5')
    expect(wrapper.findAll('.indicadores button')).toHaveLength(3)
  })

  it('enlaza la tarjeta actual del carrusel con la ficha del lugar', async () => {
    respuestaApi([
      { referenciaId: 'lugar-1', promedio: 4.1, total: 10 },
      { referenciaId: 'lugar-2', promedio: 4.9, total: 2 },
      { referenciaId: 'lugar-3', promedio: 4.7, total: 5 },
    ])

    const wrapper = mount(PasarelaResenas, { global: { stubs: { RouterLink: routerLinkStub } } })
    await flushPromises()

    expect(wrapper.get('.lugar-card a.ver-lugar').attributes('href')).toBe('/lugares/lugar-2')
    await wrapper.get('[aria-label="Siguiente lugar"]').trigger('click')
    expect(wrapper.get('.lugar-card a.ver-lugar').attributes('href')).toBe('/lugares/lugar-3')
  })

  it('elige tres lugares aleatorios cuando hay menos de tres reseñados', async () => {
    respuestaApi([{ referenciaId: 'lugar-2', promedio: 4.9, total: 2 }])
    vi.spyOn(Math, 'random').mockReturnValue(0)

    const wrapper = mount(PasarelaResenas, { global: { stubs: { RouterLink: routerLinkStub } } })
    await flushPromises()

    expect(wrapper.get('#pasarela-titulo').text()).toBe('Lugares para descubrir')
    expect(wrapper.findAll('.indicadores button')).toHaveLength(3)
    expect(wrapper.text()).toContain('Aún no hay tres lugares con reseñas.')
  })
})
