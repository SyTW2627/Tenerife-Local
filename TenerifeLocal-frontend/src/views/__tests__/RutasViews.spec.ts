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
      { path: '/lugares', name: 'Lugares', component: { template: '<div />' } },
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

function crearRuta(
  parcial: Partial<Ruta> & Pick<Ruta, '_id' | 'titulo' | 'fechaInicio' | 'fechaFin'>,
): Ruta {
  return {
    usuario: 'usuario-1',
    gustosAplicados: [],
    dias: [],
    ...parcial,
  }
}

describe('RutasView · presentación mejorada', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    // Solo se congela la fecha; los temporizadores reales siguen funcionando para flushPromises
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-04T10:00:00'))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  const pasada = crearRuta({
    _id: 'pasada',
    titulo: 'Escapada a Anaga',
    fechaInicio: '2026-10-01T12:00:00.000Z',
    fechaFin: '2026-10-02T12:00:00.000Z',
  })
  const enCurso = crearRuta({
    _id: 'en-curso',
    titulo: 'Puente en el sur',
    fechaInicio: '2026-12-03T12:00:00.000Z',
    fechaFin: '2026-12-05T12:00:00.000Z',
  })
  const proxima = crearRuta({
    _id: 'proxima',
    titulo: 'Navidad en el Teide',
    fechaInicio: '2026-12-24T12:00:00.000Z',
    fechaFin: '2026-12-25T12:00:00.000Z',
  })

  it('muestra un skeleton accesible mientras se cargan las rutas', async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => {}))
    const { wrapper } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    expect(wrapper.get('[role="status"]').text()).toContain('Cargando tus rutas...')
    expect(wrapper.find('.route-list').exists()).toBe(false)
  })

  it('el estado vacío ofrece crear la primera ruta o explorar lugares', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta([]))
    const { wrapper, router } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    const acciones = wrapper.findAll('.state-empty .state-actions a')
    expect(acciones.map((a) => a.text())).toEqual([
      expect.stringContaining('Crear mi primera ruta'),
      'Explorar lugares',
    ])
    expect(acciones[0]!.attributes('href')).toBe('/rutas/nueva')
    expect(acciones[1]!.attributes('href')).toBe('/lugares')
    await acciones[0]!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('Crear ruta')
  })

  it('muestra el error y permite reintentar la carga', async () => {
    vi.mocked(api.get)
      .mockRejectedValueOnce(new Error('Servidor no disponible'))
      .mockResolvedValueOnce(respuesta([proxima]))
    const { wrapper } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    const alerta = wrapper.get('[role="alert"]')
    expect(alerta.text()).toContain('No hemos podido cargar tus rutas')
    expect(alerta.text()).toContain('Servidor no disponible')

    await alerta.get('button').trigger('click')
    await flushPromises()

    expect(api.get).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain(proxima.titulo)
  })

  it('ordena las rutas (en curso y próximas primero) y etiqueta su estado', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta([pasada, proxima, enCurso]))
    const { wrapper } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    const tarjetas = wrapper.findAll('.route-card')
    expect(tarjetas.map((t) => t.get('.route-title').text())).toEqual([
      enCurso.titulo,
      proxima.titulo,
      pasada.titulo,
    ])
    expect(tarjetas.map((t) => t.get('.route-status').text())).toEqual([
      'En curso',
      'Próxima',
      'Finalizada',
    ])
    expect(tarjetas[2]!.classes()).toContain('route-pasada')
    expect(wrapper.get('.resumen').text()).toContain('3 rutas guardadas')
  })

  it('filtra entre próximas y pasadas, y ofrece volver a todas si no hay resultados', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta([pasada, proxima, enCurso]))
    const { wrapper } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    const filtros = wrapper.findAll('.filtro')
    expect(filtros.map((f) => f.text())).toEqual(['Todas 3', 'Próximas 2', 'Pasadas 1'])

    await filtros[2]!.trigger('click')
    expect(filtros[2]!.attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.route-card').map((t) => t.get('.route-title').text())).toEqual([
      pasada.titulo,
    ])

    await filtros[1]!.trigger('click')
    expect(wrapper.findAll('.route-card')).toHaveLength(2)

    // Solo rutas futuras: el filtro "Pasadas" queda vacío con salida clara
    vi.mocked(api.get).mockResolvedValue(respuesta([proxima]))
    const { wrapper: otra } = await montarVista(RutasView, '/rutas')
    await flushPromises()
    await otra.findAll('.filtro')[2]!.trigger('click')
    expect(otra.get('.state-filtro').text()).toContain('Aún no has completado ninguna ruta.')
    await otra.get('.state-filtro button').trigger('click')
    expect(otra.findAll('.route-card')).toHaveLength(1)
  })

  it('resume las paradas por tipo, las zonas y la temática de cada ruta', async () => {
    const completa = crearRuta({
      _id: 'completa',
      titulo: 'Norte y gastronomía',
      fechaInicio: '2026-12-10T12:00:00.000Z',
      fechaFin: '2026-12-11T12:00:00.000Z',
      gustosAplicados: ['Playa', 'Montaña', 'Cultura', 'Gastronomía', 'Relax'],
      dias: [
        {
          diaNumero: 1,
          fecha: '2026-12-10T12:00:00.000Z',
          zona: 'Norte',
          actividades: [
            { horaInicio: '10:00', horaFin: '12:00', tipo: 'lugar', titulo: 'Lago Martiánez' },
            { horaInicio: '13:00', horaFin: '14:30', tipo: 'comida', titulo: 'Guachinche' },
            { horaInicio: '16:00', horaFin: '18:00', tipo: 'lugar', titulo: 'Jardín Botánico' },
          ],
        },
        {
          diaNumero: 2,
          fecha: '2026-12-11T12:00:00.000Z',
          zona: 'Norte',
          actividades: [
            { horaInicio: '20:00', horaFin: '22:00', tipo: 'evento', titulo: 'Concierto' },
          ],
        },
      ],
    })
    vi.mocked(api.get).mockResolvedValue(respuesta([completa]))
    const { wrapper } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    const tarjeta = wrapper.get('.route-card')
    expect(tarjeta.get('.route-cover-dias').text()).toBe('2')
    expect(tarjeta.get('.route-cover-label').text()).toBe('días')
    expect(tarjeta.get('.route-days').text()).toBe('4 paradas')
    expect(tarjeta.findAll('.breakdown-chip').map((c) => c.text())).toEqual([
      '2 lugares',
      '1 comida',
      '1 evento',
    ])
    // La zona no se repite aunque aparezca en varios días
    expect(tarjeta.findAll('.tag-zona').map((t) => t.text())).toEqual(['🗺️ Norte'])
    expect(tarjeta.findAll('.tag:not(.tag-zona):not(.tag-more)').map((t) => t.text())).toEqual([
      'Playa',
      'Montaña',
      'Cultura',
    ])
    expect(tarjeta.get('.tag-more').text()).toBe('+2')
    expect(tarjeta.get('.route-dates').text()).toContain('10 dic')
    expect(tarjeta.get('.route-dates').text()).toContain('11 dic 2026')
  })

  it('usa singular y muestra una sola fecha en rutas de un día', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta([ruta]))
    const { wrapper } = await montarVista(RutasView, '/rutas')
    await flushPromises()

    expect(wrapper.get('.route-cover-label').text()).toBe('día')
    expect(wrapper.get('.route-days').text()).toBe('1 parada')
    expect(wrapper.get('.route-dates').text()).not.toContain('–')
    expect(wrapper.get('.resumen').text()).toContain('1 ruta guardada')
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
