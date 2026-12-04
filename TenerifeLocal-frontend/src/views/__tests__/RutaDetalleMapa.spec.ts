import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import api from '@/api'
import type { Ruta } from '@/stores/rutas'
import { registro } from '@/__tests__/leafletFalso'
import RutaDetalleView from '../RutaDetalleView.vue'

vi.mock('@/api', () => ({ default: { get: vi.fn(), patch: vi.fn(), delete: vi.fn() } }))

const ruta: Ruta = {
  _id: 'ruta-1',
  usuario: 'u1',
  titulo: 'Norte y Anaga',
  fechaInicio: '2026-12-07T12:00:00.000Z',
  fechaFin: '2026-12-08T12:00:00.000Z',
  gustosAplicados: [],
  dias: [
    {
      diaNumero: 1,
      fecha: '2026-12-07T12:00:00.000Z',
      zona: 'Norte',
      actividades: [
        { horaInicio: '09:00', horaFin: '11:00', tipo: 'lugar', titulo: 'Garachico' },
        { horaInicio: '12:00', horaFin: '13:00', tipo: 'lugar', titulo: 'Loro Parque' },
      ],
    },
    {
      diaNumero: 2,
      fecha: '2026-12-08T12:00:00.000Z',
      zona: 'Anaga',
      actividades: [
        { horaInicio: '10:00', horaFin: '12:00', tipo: 'lugar', titulo: 'Playa de Benijo' },
      ],
    },
  ],
}

async function montar(datos: Ruta = ruta, esperarMapa = true) {
  vi.mocked(api.get).mockResolvedValue({ data: structuredClone(datos) })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/rutas', name: 'Mis rutas', component: { template: '<div />' } },
      { path: '/rutas/nueva', name: 'Crear ruta', component: { template: '<div />' } },
      { path: '/rutas/:id', name: 'Detalle ruta', component: { template: '<div />' } },
      { path: '/lugares', component: { template: '<div />' } },
      { path: '/lugares/:id', name: 'Lugar', component: { template: '<div />' } },
      { path: '/eventos/:id', name: 'Evento', component: { template: '<div />' } },
    ],
  })
  await router.push('/rutas/ruta-1')
  await router.isReady()
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(RutaDetalleView, {
    attachTo: document.body,
    global: { plugins: [pinia, router] },
  })
  await flushPromises()
  // El mapa de calles (Leaflet, sustituido por un doble en los tests) se crea de forma asíncrona
  if (esperarMapa) {
    await vi.waitFor(() => {
      if (!wrapper.find('.leaflet-marker-icon').exists()) throw new Error('Mapa sin marcadores')
    })
  }
  return wrapper
}

const marcadores = (wrapper: Awaited<ReturnType<typeof montar>>) =>
  wrapper.findAll('.leaflet-marker-icon')

describe('RutaDetalleView · mapa de la ruta', () => {
  let wrapper: Awaited<ReturnType<typeof montar>> | null = null

  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
    registro.reiniciar()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
  })

  it('muestra el mapa del primer día con sus paradas', async () => {
    wrapper = await montar()
    expect(wrapper.get('#mapa-ruta-titulo').text()).toBe('Mapa del recorrido')
    expect(marcadores(wrapper).map((m) => m.attributes('aria-label'))).toEqual([
      'Parada 1: Garachico, 09:00',
      'Parada 2: Loro Parque, 12:00',
    ])
  })

  it('al pulsar una parada del itinerario se selecciona en el mapa, incluso de otro día', async () => {
    wrapper = await montar()

    await wrapper.findAll('.day-card')[1]!.get('.stop-toggle').trigger('click')
    expect(wrapper.get('.mapa-dia[aria-pressed="true"]').text()).toBe('Día 2')
    const activo = marcadores(wrapper).find((m) => m.attributes('aria-pressed') === 'true')!
    expect(activo.attributes('aria-label')).toContain('Playa de Benijo')
    expect(activo.get('.mapa-pin').classes()).toContain('pin-activo')
    expect(wrapper.get('.mapa-ficha .ficha-titulo').text()).toBe('Playa de Benijo')
    expect(wrapper.findAll('.day-card')[1]!.get('.stop').classes()).toContain('en-mapa')
  })

  it('desde el mapa lleva el foco a la parada en el itinerario', async () => {
    wrapper = await montar()
    const scroll = vi.fn()
    const original = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = scroll
    onTestFinished(() => {
      Element.prototype.scrollIntoView = original
    })

    await marcadores(wrapper)[1]!.trigger('click')
    expect(wrapper.findAll('.stop')[1]!.classes()).toContain('en-mapa')
    await wrapper.get('.ficha-itinerario').trigger('click')
    await flushPromises()

    expect(scroll).toHaveBeenCalled()
    expect(document.activeElement).toBe(wrapper.findAll('.stop-toggle')[1]!.element)
  })

  it('no muestra el mapa si la ruta no tiene paradas', async () => {
    wrapper = await montar(
      { ...ruta, dias: ruta.dias.map((d) => ({ ...d, actividades: [] })) },
      false,
    )
    expect(wrapper.find('.mapa-ruta').exists()).toBe(false)
  })
})
