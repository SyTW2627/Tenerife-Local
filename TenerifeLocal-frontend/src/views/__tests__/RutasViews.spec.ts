import type { AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import type { Component } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import type { Ruta } from '@/stores/rutas'
import CrearRutaView from '../CrearRutaView.vue'
import RutaDetalleView from '../RutaDetalleView.vue'
import RutasView from '../RutasView.vue'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

const ruta: Ruta = {
  _id: 'ruta-123',
  usuario: 'usuario-1',
  titulo: 'Fin de semana en Tenerife',
  fechaInicio: '2026-12-07T12:00:00.000Z',
  fechaFin: '2026-12-07T12:00:00.000Z',
  gustosAplicados: ['Playa'],
  dias: [
    {
      diaNumero: 1,
      fecha: '2026-12-07T12:00:00.000Z',
      actividades: [
        {
          horaInicio: '10:00',
          horaFin: '12:00',
          tipo: 'lugar',
          titulo: 'Playa de Benijo',
        },
      ],
    },
  ],
}

function respuesta<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

async function montarVista(componente: Component, path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/rutas', name: 'Mis rutas', component: { template: '<div />' } },
      { path: '/rutas/nueva', name: 'Crear ruta', component: { template: '<div />' } },
      { path: '/rutas/:id', name: 'Detalle ruta', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()

  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(componente, {
    global: { plugins: [pinia, router] },
  })

  return { wrapper, router }
}

describe('RutasView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  beforeEach(() => {
    vi.resetAllMocks()
    setActivePinia(createPinia())
  })

  it('muestra el estado vacío cuando el usuario no tiene rutas', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta([]))
    const { wrapper } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/rutas')
    expect(wrapper.text()).toContain('Todavía no tienes rutas guardadas.')
  })

  it('muestra las rutas guardadas y enlaza al detalle', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta([ruta]))
    const { wrapper, router } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    expect(wrapper.text()).toContain(ruta.titulo)
    // Portada con el número de días y pie con el total de paradas (dato, no botón)
    expect(wrapper.get('.route-cover-dias').text()).toBe(String(ruta.dias.length))
    const paradas = ruta.dias.reduce((total, dia) => total + dia.actividades.length, 0)
    expect(wrapper.get('.route-days').text()).toContain(String(paradas))
    await wrapper.get('.route-card a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value).toMatchObject({
      name: 'Detalle ruta',
      params: { id: ruta._id },
    })
  })
})

describe('CrearRutaView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('muestra el mensaje del backend cuando no se puede generar la ruta', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('El rango de fechas no es válido.'))
    const { wrapper } = await montarVista(CrearRutaView, '/rutas/nueva')

    await wrapper.get('input[type="date"]').setValue('2026-12-07')
    await wrapper.findAll('input[type="date"]')[1]!.setValue('2026-12-08')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/rutas/generar', {
      fechaInicio: '2026-12-07',
      fechaFin: '2026-12-08',
      titulo: undefined,
    })
    expect(wrapper.get('[role="alert"]').text()).toContain('El rango de fechas no es válido.')
  })
})

describe('RutaDetalleView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('muestra actividades y elimina la ruta al confirmarlo', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta(ruta))
    vi.mocked(api.delete).mockResolvedValue(respuesta({ message: 'Ruta eliminada correctamente' }))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { wrapper, router } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    expect(wrapper.text()).toContain('Playa de Benijo')
    await wrapper.get('.delete-button').trigger('click')
    await flushPromises()

    expect(api.delete).toHaveBeenCalledWith('/rutas/ruta-123')
    expect(router.currentRoute.value.name).toBe('Mis rutas')
  })

  it('muestra un error si falla la eliminación', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta(ruta))
    vi.mocked(api.delete).mockRejectedValue(new Error('No tienes permiso para borrar esta ruta'))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { wrapper } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    await wrapper.get('.delete-button').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain(
      'No tienes permiso para borrar esta ruta',
    )
  })

  it('etiqueta cada parada según su tipo y la presenta en una secuencia ordenada', async () => {
    const rutaVariada: Ruta = {
      ...ruta,
      dias: [
        {
          diaNumero: 1,
          fecha: '2026-12-07T12:00:00.000Z',
          actividades: [
            { horaInicio: '10:00', horaFin: '12:00', tipo: 'lugar', titulo: 'Playa de Benijo' },
            { horaInicio: '13:00', horaFin: '14:30', tipo: 'comida', titulo: 'Guachinche' },
            { horaInicio: '18:00', horaFin: '20:00', tipo: 'evento', titulo: 'Concierto' },
          ],
        },
      ],
    }
    vi.mocked(api.get).mockResolvedValue(respuesta(rutaVariada))
    const { wrapper } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    const paradas = wrapper.findAll('ol.timeline > li.stop')
    expect(paradas).toHaveLength(3)
    expect(paradas.map((p) => p.get('.stop-meta .stop-chip').text())).toEqual([
      'Lugar',
      'Comida',
      'Evento',
    ])
    expect(paradas[1]!.classes()).toContain('stop-comida')
    expect(wrapper.get('.route-stats').text()).toContain('3 paradas')
  })
})
