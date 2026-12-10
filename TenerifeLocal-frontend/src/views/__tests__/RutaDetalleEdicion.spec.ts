import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { reiniciarDeteccionEndpointEdicion, type Ruta } from '@/stores/rutas'
import * as exportar from '@/utils/exportarRuta'
import RutaDetalleView from '../RutaDetalleView.vue'
import { nextTick } from 'vue'
import CustomTimePicker from '@/components/CustomTimePicker.vue'

vi.mock('@/api', () => ({
  default: { get: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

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
        { horaInicio: '09:00', horaFin: '12:00', tipo: 'lugar', titulo: 'Teide' },
        { horaInicio: '13:00', horaFin: '14:00', tipo: 'comida', titulo: 'Guachinche' },
        { horaInicio: '14:30', horaFin: '16:00', tipo: 'lugar', titulo: 'Masca' },
      ],
    },
    {
      diaNumero: 2,
      fecha: '2026-12-08T12:00:00.000Z',
      zona: 'Anaga',
      actividades: [{ horaInicio: '10:00', horaFin: '13:00', tipo: 'lugar', titulo: 'Anaga' }],
    },
  ],
}

function errorHttp(status: number, message = 'Error') {
  return new AxiosError(message, String(status), undefined, undefined, {
    status,
    data: { message },
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse)
}

async function montar() {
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
  return wrapper
}

type Wrapper = Awaited<ReturnType<typeof montar>>

const titulosDia = (wrapper: Wrapper, dia: number) =>
  wrapper
    .findAll('.day-card')
    [dia]!.findAll('.stop-title')
    .map((t) => t.text())

const horasDia = (wrapper: Wrapper, dia: number) =>
  wrapper
    .findAll('.day-card')
    [dia]!.findAll('.stop-meta time')
    .map((t) => t.text().replace(/\s/g, ''))

async function editar(wrapper: Wrapper) {
  await wrapper.get('.edit-toggle').trigger('click')
}

describe('RutaDetalleView · edición de paradas', () => {
  let wrapper: Wrapper | null = null

  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
    reiniciarDeteccionEndpointEdicion()
    vi.mocked(api.get).mockResolvedValue({ data: structuredClone(ruta) })
    vi.mocked(api.patch).mockImplementation((_url, body) =>
      Promise.resolve({ data: { ...ruta, ...(body as object) } }),
    )
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    vi.restoreAllMocks()
  })

  it('no deja quitar ni mover la única parada de un día (SCRUM-119)', async () => {
    wrapper = await montar()
    await editar(wrapper)

    const quitar = wrapper.findAll('.edit-quitar')
    const moverDia = wrapper.findAll('.edit-dia-select')
    // Día 1: 3 paradas (índices 0-2) · Día 2: 1 parada (índice 3)
    expect(quitar.map((b) => b.attributes('disabled') !== undefined)).toEqual([
      false,
      false,
      false,
      true,
    ])
    expect(moverDia[3]!.attributes('disabled')).toBeDefined()
    expect(quitar[3]!.attributes('title')).toContain('única parada del día')
  })

  it('los controles solo aparecen en modo edición', async () => {
    wrapper = await montar()
    expect(wrapper.find('.edit-controls').exists()).toBe(false)

    await editar(wrapper)
    expect(wrapper.get('.edit-toggle').attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.edit-controls')).toHaveLength(4)
    const primera = wrapper.findAll('.edit-controls')[0]!
    expect(primera.get('.edit-subir').attributes('disabled')).toBeDefined()
    expect(primera.get('.edit-bajar').attributes('aria-label')).toBe('Bajar «Teide»')
  })

  it('reordena una parada, recalcula horas, la guarda y mantiene el foco', async () => {
    wrapper = await montar()
    await editar(wrapper)

    await wrapper.findAll('.edit-bajar')[0]!.trigger('click')
    await flushPromises()

    expect(titulosDia(wrapper, 0)).toEqual(['Guachinche', 'Teide', 'Masca'])
    expect(horasDia(wrapper, 0)).toEqual(['09:00–10:00', '11:00–14:00', '14:30–16:00'])
    expect(api.patch).toHaveBeenCalledWith('/rutas/ruta-1', {
      dias: expect.arrayContaining([
        expect.objectContaining({
          diaNumero: 1,
          actividades: [
            expect.objectContaining({ titulo: 'Guachinche' }),
            expect.objectContaining({ titulo: 'Teide' }),
            expect.objectContaining({ titulo: 'Masca' }),
          ],
        }),
      ]),
    })
    expect(wrapper.get('.edit-status').text()).toContain(
      '«Teide» ahora es la parada 2. Cambios guardados.',
    )
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Bajar «Teide»')
  })

  it('permite deshacer el último cambio', async () => {
    wrapper = await montar()
    await editar(wrapper)
    await wrapper.findAll('.edit-subir')[2]!.trigger('click')
    await flushPromises()
    expect(titulosDia(wrapper, 0)).toEqual(['Teide', 'Masca', 'Guachinche'])

    await wrapper.get('.edit-undo').trigger('click')
    await flushPromises()
    expect(titulosDia(wrapper, 0)).toEqual(['Teide', 'Guachinche', 'Masca'])
    expect(wrapper.get('.edit-status').text()).toContain('Cambio deshecho.')
    expect(wrapper.find('.edit-undo').exists()).toBe(false)
  })

  it('mueve una parada a otro día', async () => {
    wrapper = await montar()
    await editar(wrapper)

    await wrapper.findAll('.edit-dia-select')[2]!.setValue('1')
    await flushPromises()

    expect(titulosDia(wrapper, 0)).toEqual(['Teide', 'Guachinche'])
    expect(titulosDia(wrapper, 1)).toEqual(['Anaga', 'Masca'])
    expect(horasDia(wrapper, 1)[1]).toBe('13:30–15:00')
  })

  it('pide confirmación antes de quitar una parada', async () => {
    wrapper = await montar()
    await editar(wrapper)

    await wrapper.findAll('.edit-quitar')[1]!.trigger('click')
    const dialogo = wrapper.get('[role="alertdialog"]')
    expect(dialogo.text()).toContain('Vas a quitar Guachinche (13:00–14:00)')
    expect(api.patch).not.toHaveBeenCalled()

    // Cancelar no cambia nada
    await dialogo.get('.dialog-cancel').trigger('click')
    expect(titulosDia(wrapper, 0)).toHaveLength(3)

    await wrapper.findAll('.edit-quitar')[1]!.trigger('click')
    await wrapper.get('[role="alertdialog"] .dialog-confirm').trigger('click')
    await flushPromises()
    expect(titulosDia(wrapper, 0)).toEqual(['Teide', 'Masca'])
    expect(wrapper.get('.edit-status').text()).toContain('«Guachinche» se ha quitado del día 1.')
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)
  })

  it('edita el horario y explica los solapes', async () => {
    wrapper = await montar()
    await editar(wrapper)
    await wrapper.findAll('.edit-horario')[1]!.trigger('click')

    const form = wrapper.get('.edit-horario-form')
    const [horaInicio, horaFin] = wrapper.findAllComponents(CustomTimePicker)

    horaInicio!.vm.$emit('update:modelValue', '11:00')
    await nextTick()
    await form.trigger('submit')
    expect(form.get('[role="alert"]').text()).toBe(
      'Se solapa con «Teide», que termina a las 12:00.',
    )
    expect(api.patch).not.toHaveBeenCalled()

    horaInicio!.vm.$emit('update:modelValue', '12:15')
    horaFin!.vm.$emit('update:modelValue', '14:00')
    await nextTick()
    await form.trigger('submit')
    await flushPromises()
    expect(horasDia(wrapper, 0)[1]).toBe('12:15–14:00')
    expect(wrapper.find('.edit-horario-form').exists()).toBe(false)
  })

  it('si falla el guardado, el itinerario no cambia y se muestra el error', async () => {
    vi.mocked(api.patch).mockRejectedValue(errorHttp(500, 'Error del servidor'))
    wrapper = await montar()
    await editar(wrapper)

    await wrapper.findAll('.edit-bajar')[0]!.trigger('click')
    await flushPromises()
    expect(titulosDia(wrapper, 0)).toEqual(['Teide', 'Guachinche', 'Masca'])
    expect(wrapper.get('.edit-error').text()).toBe('Error del servidor')
  })

  it('sin endpoint en el backend guarda en el navegador, lo avisa y permite restaurar', async () => {
    vi.mocked(api.patch).mockRejectedValue(errorHttp(404))
    wrapper = await montar()
    await editar(wrapper)

    await wrapper.findAll('.edit-bajar')[0]!.trigger('click')
    await flushPromises()
    expect(wrapper.get('.edit-status').text()).toContain('Guardado en este navegador.')
    expect(wrapper.get('.notice-local').text()).toContain('se guardan en este navegador')

    await wrapper.get('.notice-local button').trigger('click')
    await wrapper.get('[role="alertdialog"] .dialog-confirm').trigger('click')
    await flushPromises()
    expect(titulosDia(wrapper, 0)).toEqual(['Teide', 'Guachinche', 'Masca'])
    expect(wrapper.find('.notice-local').exists()).toBe(false)
  })
})

describe('RutaDetalleView · exportación', () => {
  let wrapper: Wrapper | null = null

  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
    vi.mocked(api.get).mockResolvedValue({ data: structuredClone(ruta) })
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    vi.restoreAllMocks()
  })

  it('cada día enlaza a Google Maps con sus paradas en una pestaña nueva', async () => {
    wrapper = await montar()
    const enlace = wrapper.findAll('.day-maps-link')[0]!
    const url = new URL(enlace.attributes('href')!)

    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/')
    expect(url.searchParams.get('origin')).toBe('Teide, Norte, Tenerife')
    expect(url.searchParams.get('waypoints')).toBe('Guachinche, Norte, Tenerife')
    expect(url.searchParams.get('destination')).toBe('Masca, Norte, Tenerife')
    expect(enlace.attributes('target')).toBe('_blank')
    expect(enlace.attributes('rel')).toContain('noopener')
  })

  it('copia el enlace de un día y avisa; si no se puede, lo explica', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    wrapper = await montar()

    await wrapper.findAll('.day-maps-copy')[1]!.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(
      'https://www.google.com/maps/search/?api=1&query=Anaga%2C%20Tenerife',
    )
    expect(wrapper.get('.notice-ok').text()).toBe('Enlace de Google Maps del día 2 copiado.')

    writeText.mockRejectedValue(new Error('Denegado'))
    await wrapper.get('.export-maps').trigger('click')
    await flushPromises()
    expect(wrapper.find('.notice-ok').exists()).toBe(false)
    expect(wrapper.get('[role="alert"]').text()).toContain('No hemos podido copiar el enlace')
  })

  it('exporta a PDF con el documento de la ruta y explica cómo guardarlo', async () => {
    const imprimir = vi
      .spyOn(exportar, 'imprimirDocumento')
      .mockReturnValue(document.createElement('iframe'))
    wrapper = await montar()

    await wrapper.get('.export-pdf').trigger('click')
    expect(imprimir).toHaveBeenCalledTimes(1)
    const html = imprimir.mock.calls[0]![0]
    expect(html).toContain('<h1>Norte y Anaga</h1>')
    expect(html.indexOf('Teide')).toBeLessThan(html.indexOf('Guachinche'))
    expect(wrapper.get('.notice-ok').text()).toContain('elige «Guardar como PDF»')

    imprimir.mockImplementation(() => {
      throw new Error('bloqueado')
    })
    await wrapper.get('.export-pdf').trigger('click')
    expect(wrapper.get('[role="alert"]').text()).toBe(
      'No se ha podido preparar el PDF. Inténtalo de nuevo.',
    )
  })
})
