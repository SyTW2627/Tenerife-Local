import type { AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import type { Ruta } from '@/stores/rutas'
import CrearRutaView from '../CrearRutaView.vue'
import RutaDetalleView from '../RutaDetalleView.vue'
import RutasView from '../RutasView.vue'
import { nextTick, type Component } from 'vue'
import CustomDatePicker from '@/components/CustomDatePicker.vue'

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
      { path: '/lugares/:id', name: 'Lugar', component: { template: '<div />' } },
      { path: '/eventos/:id', name: 'Evento', component: { template: '<div />' } },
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
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  beforeEach(() => {
    vi.resetAllMocks()
    // "Hoy" fijo (4 dic 2026, 12:00 en Canarias): las fechas de los tests no caducan
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-04T12:00:00.000Z'))
  })

  it('muestra el mensaje del backend cuando no se puede generar la ruta', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('El rango de fechas no es válido.'))
    const { wrapper } = await montarVista(CrearRutaView, '/rutas/nueva')

    const [inicio, fin] = wrapper.findAllComponents(CustomDatePicker)
    inicio!.vm.$emit('update:modelValue', '2026-12-07')
    fin!.vm.$emit('update:modelValue', '2026-12-08')
    await nextTick()
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/rutas/generar', {
      fechaInicio: '2026-12-07',
      fechaFin: '2026-12-08',
      titulo: undefined,
    })
    expect(wrapper.get('[role="alert"]').text()).toContain('El rango de fechas no es válido.')
  })

  it('los selectores no ofrecen días pasados ni más de 14 días (SCRUM-119)', async () => {
    const { wrapper } = await montarVista(CrearRutaView, '/rutas/nueva')
    const [inicio, fin] = wrapper.findAllComponents(CustomDatePicker)

    expect(inicio!.props('min')).toBe('2026-12-04')
    inicio!.vm.$emit('update:modelValue', '2026-12-10')
    await nextTick()
    expect(fin!.props('min')).toBe('2026-12-10')
    expect(fin!.props('max')).toBe('2026-12-23')
  })

  it('bloquea una fecha pasada sin llamar al backend', async () => {
    const { wrapper } = await montarVista(CrearRutaView, '/rutas/nueva')

    const [inicio, fin] = wrapper.findAllComponents(CustomDatePicker)
    inicio!.vm.$emit('update:modelValue', '2026-12-03')
    fin!.vm.$emit('update:modelValue', '2026-12-05')
    await nextTick()
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(api.post).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('no puede ser anterior a hoy')
  })

  it('permite empezar hoy y envía las fechas tal cual, sin desfases de zona horaria', async () => {
    vi.mocked(api.post).mockResolvedValue(respuesta({ ...ruta, _id: 'nueva' }))
    const { wrapper, router } = await montarVista(CrearRutaView, '/rutas/nueva')

    const [inicio, fin] = wrapper.findAllComponents(CustomDatePicker)
    inicio!.vm.$emit('update:modelValue', '2026-12-04')
    fin!.vm.$emit('update:modelValue', '2026-12-04')
    await nextTick()
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/rutas/generar', {
      fechaInicio: '2026-12-04',
      fechaFin: '2026-12-04',
      titulo: undefined,
    })
    expect(router.currentRoute.value.params.id).toBe('nueva')
  })

  it('muestra la previsión de tráfico estimada en cuanto las fechas son válidas', async () => {
    vi.mocked(api.get).mockResolvedValue(
      respuesta({
        fuente: { tipo: 'estimacion', descripcion: 'Estimación' },
        dias: [
          {
            fecha: '2026-12-07',
            tipoDia: 'laborable',
            nivel: 'denso',
            franjas: [
              {
                zona: 'Norte',
                horaInicio: '07:00',
                horaFin: '09:30',
                nivel: 'denso',
                motivo: 'TF-5 en hora punta',
              },
            ],
            consejo: 'Evita la hora punta',
          },
        ],
      }),
    )
    const { wrapper } = await montarVista(CrearRutaView, '/rutas/nueva')
    expect(wrapper.find('.prevision-trafico').exists()).toBe(false)

    const [inicio, fin] = wrapper.findAllComponents(CustomDatePicker)
    // Rango inválido (fecha pasada): no se consulta
    inicio!.vm.$emit('update:modelValue', '2026-12-03')
    fin!.vm.$emit('update:modelValue', '2026-12-05')
    await flushPromises()
    expect(api.get).not.toHaveBeenCalled()

    inicio!.vm.$emit('update:modelValue', '2026-12-07')
    fin!.vm.$emit('update:modelValue', '2026-12-07')
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/rutas/trafico', {
      params: { fechaInicio: '2026-12-07', fechaFin: '2026-12-07' },
    })
    expect(wrapper.get('.prevision-trafico').text()).toContain('TF-5 en hora punta')
    expect(wrapper.get('.prevision-trafico .chip-tipo').text()).toBe('Laborable')
  })

  it('ajusta la fecha de fin si queda antes del nuevo inicio', async () => {
    const { wrapper } = await montarVista(CrearRutaView, '/rutas/nueva')
    const [inicio, fin] = wrapper.findAllComponents(CustomDatePicker)

    inicio!.vm.$emit('update:modelValue', '2026-12-05')
    await nextTick()
    fin!.vm.$emit('update:modelValue', '2026-12-06')
    await nextTick()
    inicio!.vm.$emit('update:modelValue', '2026-12-09')
    await nextTick()

    expect(fin!.props('modelValue')).toBe('2026-12-09')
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
    const { wrapper, router } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    expect(wrapper.text()).toContain('Playa de Benijo')
    await wrapper.get('.delete-button').trigger('click')
    // Se pide confirmación en un diálogo antes de borrar nada
    expect(api.delete).not.toHaveBeenCalled()
    await wrapper.get('[role="alertdialog"] .dialog-confirm').trigger('click')
    await flushPromises()

    expect(api.delete).toHaveBeenCalledWith('/rutas/ruta-123')
    expect(router.currentRoute.value.name).toBe('Mis rutas')
  })

  it('muestra el aviso de tráfico estimado de cada día', async () => {
    vi.mocked(api.get).mockResolvedValue(
      respuesta({
        ...ruta,
        dias: [
          {
            ...ruta.dias[0]!,
            zona: 'Teide',
            trafico: { nivel: 'denso', aviso: 'Tráfico denso previsto: Subida al Teide' },
          },
        ],
      }),
    )
    const { wrapper } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    const aviso = wrapper.get('.day-traffic')
    expect(aviso.text()).toContain('Subida al Teide')
    expect(aviso.text()).toContain('estimación')
    expect(aviso.classes()).toContain('day-traffic--denso')
  })

  it('no muestra aviso de tráfico en días fluidos o rutas antiguas', async () => {
    vi.mocked(api.get).mockResolvedValue(
      respuesta({ ...ruta, dias: [{ ...ruta.dias[0]!, trafico: { nivel: 'fluido' } }] }),
    )
    const { wrapper } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()
    expect(wrapper.find('.day-traffic').exists()).toBe(false)
  })

  it('muestra un error si falla la eliminación', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta(ruta))
    vi.mocked(api.delete).mockRejectedValue(new Error('No tienes permiso para borrar esta ruta'))
    const { wrapper } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    await wrapper.get('.delete-button').trigger('click')
    await wrapper.get('[role="alertdialog"] .dialog-confirm').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)

    expect(wrapper.get('[role="alert"]').text()).toContain(
      'No tienes permiso para borrar esta ruta',
    )
  })

  it('cancelar el diálogo de borrado no elimina la ruta', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta(ruta))
    const { wrapper, router } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    await wrapper.get('.delete-button').trigger('click')
    const dialogo = wrapper.get('[role="alertdialog"]')
    expect(dialogo.attributes('aria-modal')).toBe('true')
    expect(dialogo.text()).toContain('¿Eliminar esta ruta?')
    expect(dialogo.text()).toContain(ruta.titulo)
    expect(dialogo.text()).toContain('1 parada')

    await dialogo.get('.dialog-cancel').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)
    expect(api.delete).not.toHaveBeenCalled()
    expect(router.currentRoute.value.name).toBe('Detalle ruta')
    expect(wrapper.text()).toContain(ruta.titulo)
  })

  it('mantiene el itinerario visible y el diálogo ocupado mientras se elimina', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta(ruta))
    vi.mocked(api.delete).mockReturnValue(new Promise(() => {}))
    const { wrapper } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    await wrapper.get('.delete-button').trigger('click')
    await wrapper.get('.dialog-confirm').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Playa de Benijo')
    expect(wrapper.get('.dialog-confirm').text()).toBe('Eliminando...')
    expect(wrapper.get('.dialog-confirm').attributes('disabled')).toBeDefined()
    expect(wrapper.get('.dialog-cancel').attributes('disabled')).toBeDefined()
  })

  it('muestra la línea de tiempo con orden, duración, tramos y resumen por día', async () => {
    const rutaDosDias: Ruta = {
      ...ruta,
      fechaFin: '2026-12-08T12:00:00.000Z',
      dias: [
        {
          diaNumero: 1,
          fecha: '2026-12-07T12:00:00.000Z',
          zona: 'Anaga',
          actividades: [
            { horaInicio: '10:00', horaFin: '12:00', tipo: 'lugar', titulo: 'Playa de Benijo' },
            { horaInicio: '12:45', horaFin: '14:15', tipo: 'comida', titulo: 'Casa Africa' },
            { horaInicio: '14:15', horaFin: '15:00', tipo: 'lugar', titulo: 'Mirador' },
          ],
        },
        { diaNumero: 2, fecha: '2026-12-08T12:00:00.000Z', actividades: [] },
      ],
    }
    vi.mocked(api.get).mockResolvedValue(respuesta(rutaDosDias))
    const { wrapper } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    const dias = wrapper.findAll('section.day-card')
    expect(dias).toHaveLength(2)
    expect(dias[0]!.get('.day-summary').text()).toBe('3 paradas · 10:00–15:00')
    expect(dias[0]!.get('.day-zone').text()).toContain('Zona Anaga')

    const paradas = dias[0]!.findAll('li.stop')
    expect(paradas.map((p) => p.get('.stop-order').text())).toEqual(['1', '2', '3'])
    expect(paradas[0]!.get('.stop-duration').text()).toBe('2 h')
    expect(paradas[1]!.get('.stop-duration').text()).toBe('1 h 30 min')
    expect(paradas[0]!.get('.stop-gap').text()).toContain('45 min hasta la siguiente parada')
    expect(paradas[1]!.get('.stop-gap').text()).toContain('Continúa enseguida')
    expect(paradas[2]!.find('.stop-gap').exists()).toBe(false)

    // Día sin actividades y navegación rápida entre días
    expect(dias[1]!.get('.empty-day').text()).toContain('No hay actividades planificadas')
    const enlacesDia = wrapper.findAll('.day-nav a')
    expect(enlacesDia.map((a) => a.attributes('href'))).toEqual(['#dia-1', '#dia-2'])
    expect(dias[1]!.attributes('id')).toBe('dia-2')
  })

  it('despliega una parada al pulsarla y enlaza a la ficha del lugar o evento', async () => {
    const rutaConFichas: Ruta = {
      ...ruta,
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
              descripcion: 'Playa de arena negra en Anaga.',
              ubicacion: 'Benijo, Santa Cruz',
              referenciaId: 'lugar-1',
            },
            {
              horaInicio: '18:00',
              horaFin: '20:00',
              tipo: 'evento',
              titulo: 'Concierto',
              referenciaId: 'evento-9',
            },
          ],
        },
      ],
    }
    vi.mocked(api.get).mockResolvedValue(respuesta(rutaConFichas))
    const { wrapper, router } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    const [lugar, evento] = wrapper.findAll('li.stop')
    const boton = lugar!.get('button.stop-toggle')
    const detalle = lugar!.get('.stop-details')
    expect(boton.attributes('aria-expanded')).toBe('false')
    expect(boton.attributes('aria-controls')).toBe(detalle.attributes('id'))
    expect((detalle.element as HTMLElement).style.display).toBe('none')

    await boton.trigger('click')
    expect(boton.attributes('aria-expanded')).toBe('true')
    expect((detalle.element as HTMLElement).style.display).toBe('')
    expect(detalle.text()).toContain('Playa de arena negra en Anaga.')
    expect(detalle.get('.stop-mapa').attributes('href')).toContain(
      encodeURIComponent('Benijo, Santa Cruz, Tenerife'),
    )
    expect(detalle.get('.stop-mapa').attributes('rel')).toContain('noopener')

    await evento!.get('button.stop-toggle').trigger('click')
    expect(evento!.get('.stop-ficha').attributes('href')).toBe('/eventos/evento-9')
    expect(evento!.find('.stop-mapa').exists()).toBe(false)

    // Se vuelve a plegar con un segundo clic y se reabre para navegar a la ficha
    await boton.trigger('click')
    expect(boton.attributes('aria-expanded')).toBe('false')
    expect((detalle.element as HTMLElement).style.display).toBe('none')
    await boton.trigger('click')

    await detalle.get('.stop-ficha').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value).toMatchObject({ name: 'Lugar', params: { id: 'lugar-1' } })
    // Salir hacia la ficha no dispara una petición de ruta con el id del lugar
    expect(api.get).toHaveBeenCalledTimes(1)
  })

  it('muestra un error con reintento si no se puede cargar la ruta', async () => {
    vi.mocked(api.get)
      .mockRejectedValueOnce(new Error('Ruta no encontrada'))
      .mockResolvedValueOnce(respuesta(ruta))
    const { wrapper } = await montarVista(RutaDetalleView, `/rutas/${ruta._id}`)
    await flushPromises()

    const alerta = wrapper.get('[role="alert"]')
    expect(alerta.text()).toContain('No hemos podido abrir esta ruta')
    expect(alerta.text()).toContain('Ruta no encontrada')

    await alerta.get('button').trigger('click')
    await flushPromises()
    expect(api.get).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('Playa de Benijo')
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
