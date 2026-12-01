import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PasarelaEventos from '../PasarelaEventos.vue'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/api', () => ({ default: { get } }))

const eventos = [
  {
    _id: 'evento-pasado',
    titulo: 'Evento pasado',
    fechaInicio: '2000-05-01T10:00:00.000Z',
    fechaFin: '2000-05-01T12:00:00.000Z',
  },
  {
    _id: 'evento-dos',
    titulo: 'Fiesta del pueblo',
    tipo: 'festividad',
    fechaInicio: '2099-06-10T10:00:00.000Z',
    fechaFin: '2099-06-10T12:00:00.000Z',
    lugarReferencia: { _id: 'lugar-1', nombre: 'La Laguna' },
  },
  {
    _id: 'evento-uno',
    titulo: 'Concierto en la plaza',
    fechaInicio: '2099-05-10T10:00:00.000Z',
    fechaFin: '2099-05-10T12:00:00.000Z',
  },
]

function montarPasarela() {
  return mount(PasarelaEventos, {
    global: {
      plugins: [createPinia()],
      stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } },
    },
  })
}

describe('PasarelaEventos', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    get.mockReset().mockResolvedValue({ data: eventos })
  })

  it('muestra eventos futuros en orden cronológico y permite navegar', async () => {
    const wrapper = montarPasarela()
    await flushPromises()

    expect(wrapper.get('h3').text()).toBe('Concierto en la plaza')
    expect(wrapper.text()).not.toContain('Evento pasado')
    expect(wrapper.text()).toContain('10 may 2099')

    await wrapper.get('[aria-label="Siguiente evento"]').trigger('click')
    expect(wrapper.get('h3').text()).toBe('Fiesta del pueblo')
    expect(wrapper.text()).toContain('La Laguna')
  })

  it('presenta la fecha de inicio como calendario y un contador de posición', async () => {
    const wrapper = montarPasarela()
    await flushPromises()

    const calendario = wrapper.get('.pasarela-eventos__calendario')
    expect(calendario.get('.calendario-dia').text()).toBe('10')
    expect(calendario.get('.calendario-mes').text()).toContain('mayo')
    expect(wrapper.get('.contador').text()).toContain('01')

    await wrapper.get('[aria-label="Siguiente evento"]').trigger('click')
    expect(wrapper.get('.calendario-dia').text()).toBe('10')
    expect(wrapper.get('.calendario-mes').text()).toContain('junio')
    expect(wrapper.get('.contador').text()).toContain('02')
  })

  it('indica cuando no hay eventos próximos', async () => {
    get.mockResolvedValue({ data: [eventos[0]] })

    const wrapper = montarPasarela()
    await flushPromises()

    expect(wrapper.text()).toContain('No hay eventos próximos por el momento.')
    expect(wrapper.find('.pasarela-eventos__tarjeta').exists()).toBe(false)
  })

  it('enlaza el evento mostrado con su página de detalle', async () => {
    const wrapper = montarPasarela()
    await flushPromises()

    expect(
      wrapper.get('.pasarela-eventos__tarjeta a[href="/eventos/evento-uno"]').text(),
    ).toContain('Ver evento')
    await wrapper.get('[aria-label="Siguiente evento"]').trigger('click')
    expect(wrapper.find('.pasarela-eventos__tarjeta a[href="/eventos/evento-dos"]').exists()).toBe(
      true,
    )
  })
})
