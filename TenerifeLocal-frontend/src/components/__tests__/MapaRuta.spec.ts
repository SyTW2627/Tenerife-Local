import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import type { DiaRuta } from '@/stores/rutas'
import { CENTROS_ZONA, LIMITES_TENERIFE } from '@/utils/geoTenerife'
import { registro } from '@/__tests__/leafletFalso'
import MapaRuta from '../MapaRuta.vue'

const dias: DiaRuta[] = [
  {
    diaNumero: 1,
    fecha: '2026-12-07T12:00:00.000Z',
    zona: 'Anaga',
    actividades: [
      { horaInicio: '09:00', horaFin: '11:00', tipo: 'lugar', titulo: 'Playa de Benijo' },
      { horaInicio: '12:00', horaFin: '13:00', tipo: 'comida', titulo: 'Casa Africa' },
      {
        horaInicio: '14:00',
        horaFin: '15:00',
        tipo: 'evento',
        titulo: 'Concierto',
        ubicacion: 'Plaza del Adelantado',
      },
    ],
  },
  {
    diaNumero: 2,
    fecha: '2026-12-08T12:00:00.000Z',
    actividades: [
      { horaInicio: '10:00', horaFin: '12:00', tipo: 'lugar', titulo: 'Sitio desconocido' },
    ],
  },
  { diaNumero: 3, fecha: '2026-12-09T12:00:00.000Z', actividades: [] },
]

function montar(props: Record<string, unknown> = {}) {
  return mount(MapaRuta, { props: { dias, ...props } })
}

function sinConexion() {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
}

// Sin conexión (o si no cargan los mapas de calles) se usa el mapa esquemático en SVG
describe('MapaRuta · mapa esquemático (sin conexión)', () => {
  beforeEach(() => {
    registro.reiniciar()
    sinConexion()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('no intenta crear el mapa de calles y explica que muestra el esquema', async () => {
    const wrapper = montar()
    await flushPromises()
    expect(registro.mapas).toHaveLength(0)
    expect(wrapper.get('.mapa-respaldo').text()).toContain(
      'Sin conexión: mostramos un mapa esquemático de la isla.',
    )
  })

  it('dibuja la isla, los marcadores numerados en orden y el recorrido entre ellos', () => {
    const wrapper = montar()

    expect(wrapper.get('svg .isla').attributes('d')).toMatch(/^M/)
    const marcadores = wrapper.findAll('.marcador')
    expect(marcadores.map((m) => m.text())).toEqual(['1', '2', '3'])
    expect(marcadores[0]!.attributes('aria-label')).toBe('Parada 1: Playa de Benijo, 09:00')
    expect(marcadores[1]!.classes()).toEqual(
      expect.arrayContaining(['marcador-comida', 'marcador-aprox']),
    )
    expect(marcadores[1]!.attributes('aria-label')).toContain('ubicación aproximada')
    expect(marcadores[0]!.attributes('style')).toMatch(/left: [\d.]+%; top: [\d.]+%/)
    expect(wrapper.get('polyline.recorrido').attributes('points')!.split(' ')).toHaveLength(3)
    expect(wrapper.get('.zona-etiqueta.activa').text()).toBe('Anaga')
    expect(wrapper.get('.mapa-nota').text()).toContain('1 parada se sitúa en el centro de su zona')
  })

  it('al pulsar un marcador lo selecciona, muestra su ficha y sincroniza la lista', async () => {
    const wrapper = montar()

    await wrapper.findAll('.marcador')[2]!.trigger('click')
    expect(wrapper.emitted('update:parada')).toEqual([[2]])
    await wrapper.setProps({ parada: 2 })

    expect(wrapper.findAll('.marcador')[2]!.attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.mapa-lista-item')[2]!.classes()).toContain('activa')
    const ficha = wrapper.get('.mapa-ficha')
    expect(ficha.get('.ficha-titulo').text()).toBe('Concierto')
    expect(ficha.text()).toContain('14:00–15:00')
    expect(ficha.text()).toContain('Plaza del Adelantado')
    const llegar = new URL(ficha.get('.ficha-llegar').attributes('href')!)
    expect(llegar.searchParams.get('query')).toBe('Concierto, Plaza del Adelantado, Tenerife')

    await ficha.get('.ficha-itinerario').trigger('click')
    expect(wrapper.emitted('ir-a-parada')).toEqual([[0, 2]])

    // Volver a pulsar la parada seleccionada la deselecciona
    await wrapper.findAll('.mapa-lista-item')[2]!.trigger('click')
    const emitidos = wrapper.emitted('update:parada')!
    expect(emitidos[emitidos.length - 1]).toEqual([null])
  })

  it('la selección que llega desde fuera (el itinerario) se refleja en el mapa', () => {
    const wrapper = montar({ parada: 0 })
    expect(wrapper.get('.marcador-activo').text()).toBe('1')
    expect(wrapper.get('.ficha-titulo').text()).toBe('Playa de Benijo')
  })

  it('cambia de día y limpia la selección', async () => {
    const wrapper = montar({ parada: 1 })
    const botones = wrapper.findAll('.mapa-dia')
    expect(botones.map((b) => b.attributes('aria-pressed'))).toEqual(['true', 'false', 'false'])

    await botones[1]!.trigger('click')
    expect(wrapper.emitted('update:dia')).toEqual([[1]])
    expect(wrapper.emitted('update:parada')).toEqual([[null]])
  })

  it('si no puede situar ninguna parada, lo explica y ofrece Google Maps', () => {
    const wrapper = montar({ dia: 1 })

    expect(wrapper.findAll('.marcador')).toHaveLength(0)
    expect(wrapper.find('polyline').exists()).toBe(false)
    const aviso = wrapper.get('.mapa-aviso[role="note"]')
    expect(aviso.text()).toContain('No hemos podido situar las paradas de este día')
    expect(aviso.get('a').attributes('href')).toContain('google.com/maps')
    expect(wrapper.get('.mapa-lista-item').classes()).toContain('sin-ubicacion')
    expect(wrapper.get('.mapa-lista-item').text()).toContain('Sin ubicación en el mapa')
    // La isla se sigue dibujando: nunca queda un hueco vacío
    expect(wrapper.find('svg .isla').exists()).toBe(true)
  })

  it('un día libre muestra un aviso en lugar del mapa vacío', () => {
    const wrapper = montar({ dia: 2 })
    expect(wrapper.get('.mapa-aviso').text()).toBe(
      'Día libre: no hay paradas que mostrar en el mapa.',
    )
    expect(wrapper.find('.mapa-lista').exists()).toBe(false)
  })

  it('limpia una selección que deja de existir tras editar el itinerario', async () => {
    const wrapper = montar({ parada: 2 })
    await wrapper.setProps({
      dias: [{ ...dias[0]!, actividades: dias[0]!.actividades.slice(0, 1) }],
    })
    expect(wrapper.emitted('update:parada')).toEqual([[null]])
  })

  it('sin días muestra un aviso', () => {
    const wrapper = montar({ dias: [] })
    expect(wrapper.text()).toContain('Esta ruta todavía no tiene días que mostrar en el mapa.')
  })
})

// ---------------------------------------------------------------- Mapa de calles (Leaflet)

const OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const OSM_HOT = 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png'

async function montarConMapa(props: Record<string, unknown> = {}) {
  const wrapper = mount(MapaRuta, { props: { dias, ...props }, attachTo: document.body })
  await vi.waitFor(() => {
    if (!registro.mapa) throw new Error('El mapa aún no se ha creado')
  })
  await flushPromises()
  return wrapper
}

type Envoltorio = Awaited<ReturnType<typeof montarConMapa>>

const pines = (wrapper: Envoltorio) => wrapper.findAll('.leaflet-marker-icon')

function fallarTeselas(veces = 3) {
  const capa = registro.teselasActivas!
  for (let i = 0; i < veces; i++) capa.fire('tileerror')
}

describe('MapaRuta · mapa de calles con Leaflet', () => {
  let wrapper: Envoltorio | null = null

  beforeEach(() => {
    registro.reiniciar()
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('sin red en test'))
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('monta el mapa con teselas de OpenStreetMap y su atribución', async () => {
    wrapper = await montarConMapa()

    const mapa = registro.mapa!
    expect(mapa.contenedor).toBe(wrapper.get('.mapa-leaflet').element)
    expect(mapa.opciones).toMatchObject({ scrollWheelZoom: false })
    expect(mapa.attributionControl.prefijo).toContain('Leaflet')
    const teselas = registro.teselasActivas!
    expect(teselas.url).toBe(OSM)
    expect(teselas.opciones.attribution).toContain('OpenStreetMap</a> contributors')

    // Mientras no llega ninguna tesela se indica que está cargando
    expect(wrapper.get('.mapa-leaflet').attributes('aria-busy')).toBe('true')
    expect(wrapper.find('.mapa-cargando').exists()).toBe(true)
    teselas.fire('tileload')
    await flushPromises()
    expect(wrapper.get('.mapa-leaflet').attributes('aria-busy')).toBe('false')
    expect(wrapper.find('.mapa-cargando').exists()).toBe(false)
    expect(wrapper.find('.mapa-respaldo').exists()).toBe(false)
  })

  it('pinta las paradas numeradas por tipo, con borde distinto si son aproximadas, y el recorrido', async () => {
    wrapper = await montarConMapa()

    const marcadores = pines(wrapper)
    expect(marcadores.map((m) => m.text())).toEqual(['1', '2', '3'])
    expect(marcadores[0]!.attributes('aria-label')).toBe('Parada 1: Playa de Benijo, 09:00')
    expect(marcadores[0]!.attributes('role')).toBe('button')
    expect(marcadores[0]!.get('.mapa-pin').classes()).toContain('pin-lugar')
    expect(marcadores[1]!.get('.mapa-pin').classes()).toEqual(
      expect.arrayContaining(['pin-comida', 'pin-aprox']),
    )
    expect(marcadores[1]!.attributes('aria-label')).toContain('ubicación aproximada')
    expect(marcadores[2]!.get('.mapa-pin').classes()).toContain('pin-evento')

    // Recorrido en orden con coordenadas reales: Benijo → (zona Anaga) → Plaza del Adelantado
    const recorrido = registro.recorrido!
    expect(recorrido.puntos).toHaveLength(3)
    expect(recorrido.puntos[0]).toEqual([28.5762, -16.1882])
    expect(recorrido.puntos[2]).toEqual([28.488, -16.314])
    expect(recorrido.opciones.className).toBe('mapa-recorrido')

    expect(registro.mapa!.fitBounds).toHaveBeenCalledWith(
      { puntos: recorrido.puntos },
      expect.objectContaining({ padding: [40, 40], maxZoom: 14 }),
    )
  })

  it('al pulsar un marcador selecciona la parada y la ficha y la lista lo reflejan', async () => {
    wrapper = await montarConMapa()

    await pines(wrapper)[2]!.trigger('click')
    expect(wrapper.emitted('update:parada')).toEqual([[2]])
    await wrapper.setProps({ parada: 2 })

    const pin = pines(wrapper)[2]!
    expect(pin.get('.mapa-pin').classes()).toContain('pin-activo')
    expect(pin.attributes('aria-pressed')).toBe('true')
    expect(pines(wrapper)[0]!.attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('.mapa-ficha .ficha-titulo').text()).toBe('Concierto')
    expect(wrapper.findAll('.mapa-lista-item')[2]!.classes()).toContain('activa')
  })

  it('la selección desde el itinerario resalta el marcador y lo acerca si está fuera de la vista', async () => {
    wrapper = await montarConMapa()
    registro.marcadoresVisibles = false

    await wrapper.setProps({ parada: 0 })
    expect(pines(wrapper)[0]!.get('.mapa-pin').classes()).toContain('pin-activo')
    expect(registro.mapa!.panTo).toHaveBeenCalledWith(
      { lat: 28.5762, lng: -16.1882 },
      { animate: true },
    )

    // Cambiar a otra parada quita el resaltado de la anterior
    await wrapper.setProps({ parada: 1 })
    expect(pines(wrapper)[0]!.get('.mapa-pin').classes()).not.toContain('pin-activo')
    expect(pines(wrapper)[1]!.get('.mapa-pin').classes()).toContain('pin-activo')
  })

  it('al cambiar de día limpia las capas y ajusta la vista a las nuevas paradas', async () => {
    wrapper = await montarConMapa()
    const mapa = registro.mapa!

    await wrapper.findAll('.mapa-dia')[1]!.trigger('click')
    await wrapper.setProps({ dia: 1, parada: null })

    // Sigue siendo la misma instancia de Leaflet: solo se rehacen marcadores y línea
    expect(registro.mapas).toHaveLength(1)
    expect(pines(wrapper)).toHaveLength(0)
    expect(registro.recorrido).toBeUndefined()
    // Sin paradas situables, se ve toda la isla y se ofrece Google Maps
    expect(mapa.fitBounds).toHaveBeenLastCalledWith(
      { puntos: LIMITES_TENERIFE },
      expect.any(Object),
    )
    const aviso = wrapper.get('.mapa-aviso[role="note"]')
    expect(aviso.text()).toContain('No hemos podido situar las paradas de este día')
    expect(aviso.get('a').attributes('href')).toContain('google.com/maps')
  })

  it('separa en pantalla las paradas que se tapan y las recoloca al hacer zoom', async () => {
    // Dos paradas sin lugar conocido: ambas caen en el centro de la zona Norte
    const cercanas: DiaRuta = {
      diaNumero: 1,
      fecha: '2026-12-07T12:00:00.000Z',
      zona: 'Norte',
      actividades: [
        { horaInicio: '09:00', horaFin: '10:00', tipo: 'lugar', titulo: 'Mirador escondido' },
        { horaInicio: '10:30', horaFin: '11:00', tipo: 'comida', titulo: 'Bodega familiar' },
      ],
    }
    wrapper = await montarConMapa({ dias: [cercanas] })

    // A 10 000 px/grado (doble de Leaflet) se reparten a 20 px del centro: 40 px entre sí
    const separacion = () => {
      const [a, b] = registro.recorrido!.puntos
      return Math.hypot(a![0] - b![0], a![1] - b![1])
    }
    expect(separacion() * 10_000).toBeCloseTo(40)
    const [a] = registro.recorrido!.puntos
    expect(a![0]).not.toBe(CENTROS_ZONA.Norte!.lat)

    // Tras acercar el zoom (100 veces más píxeles por grado) siguen a 40 px, ahora casi juntos
    const mapa = registro.mapa!
    mapa.latLngToLayerPoint = ([lat, lng]) => ({ x: lng * 1e6, y: -lat * 1e6 })
    mapa.layerPointToLatLng = ({ x, y }) => ({ lat: -y / 1e6, lng: x / 1e6 })
    mapa.fire('zoomend')
    expect(separacion() * 1e6).toBeCloseTo(40)
    expect(registro.recorrido!.puntos[0]![0]).toBeCloseTo(CENTROS_ZONA.Norte!.lat, 4)
  })

  it('con una sola parada centra el mapa en ella', async () => {
    wrapper = await montarConMapa({
      dias: [{ ...dias[0]!, actividades: dias[0]!.actividades.slice(0, 1) }],
    })
    expect(registro.mapa!.setView).toHaveBeenCalledWith([28.5762, -16.1882], 13, {
      animate: true,
    })
  })

  it('si fallan las teselas de OpenStreetMap prueba con el estilo HOT de OSM France', async () => {
    wrapper = await montarConMapa()
    const osm = registro.teselasActivas!

    fallarTeselas()
    expect(osm.eliminada).toBe(true)
    const hot = registro.teselasActivas!
    expect(hot.url).toBe(OSM_HOT)
    expect(hot.opciones.attribution).toContain('OpenStreetMap')
    expect(hot.opciones.attribution).toContain('OSM France')
    expect(registro.mapa!.eliminado).toBe(false)
  })

  it('unos pocos errores sueltos no cambian de fuente si ya han cargado teselas', async () => {
    wrapper = await montarConMapa()
    const osm = registro.teselasActivas!
    osm.fire('tileload')
    fallarTeselas(5)
    expect(registro.teselasActivas).toBe(osm)
  })

  it('si no carga ningún mapa de calles muestra el esquema con aviso, Google Maps y reintento', async () => {
    wrapper = await montarConMapa()
    const mapa = registro.mapa!

    fallarTeselas() // OpenStreetMap
    fallarTeselas() // OSM France (HOT)
    await flushPromises()

    expect(mapa.remove).toHaveBeenCalled()
    expect(wrapper.find('.mapa-leaflet').exists()).toBe(false)
    expect(wrapper.findAll('.esquema .marcador')).toHaveLength(3)
    const respaldo = wrapper.get('.mapa-respaldo[role="status"]')
    expect(respaldo.text()).toContain('No se ha podido cargar el mapa de calles')
    expect(respaldo.get('a').attributes('href')).toContain('google.com/maps')
    // La lista de paradas sigue disponible
    expect(wrapper.findAll('.mapa-lista-item')).toHaveLength(3)

    await respaldo.get('.mapa-reintentar').trigger('click')
    await vi.waitFor(() => {
      if (registro.mapas.length < 2) throw new Error('Sin reintento')
    })
    await flushPromises()
    expect(registro.teselasActivas!.url).toBe(OSM)
    expect(wrapper.find('.mapa-leaflet').exists()).toBe(true)
    expect(pines(wrapper)).toHaveLength(3)
  })

  it('si la red no responde (sin errores ni teselas) agota el tiempo y pasa al esquema', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    wrapper = await montarConMapa()

    vi.advanceTimersByTime(10_000)
    expect(registro.teselasActivas!.url).toBe(OSM_HOT)
    vi.advanceTimersByTime(10_000)
    await flushPromises()
    expect(wrapper.find('.esquema').exists()).toBe(true)
  })

  it('al perder la conexión mientras carga pasa al esquema y lo reintenta al volver', async () => {
    wrapper = await montarConMapa()
    const enLinea = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)

    window.dispatchEvent(new Event('offline'))
    await flushPromises()
    expect(registro.mapa!.remove).toHaveBeenCalled()
    expect(wrapper.get('.mapa-respaldo').text()).toContain('Sin conexión')

    enLinea.mockReturnValue(true)
    window.dispatchEvent(new Event('online'))
    await vi.waitFor(() => {
      if (registro.mapas.length < 2) throw new Error('Sin reintento')
    })
    await flushPromises()
    expect(wrapper.find('.mapa-leaflet').exists()).toBe(true)
  })

  it('respeta la preferencia de reducir el movimiento', async () => {
    // jsdom no implementa matchMedia: se define solo para este test
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (consulta: string) => ({ matches: consulta.includes('reduce'), media: consulta }),
    })
    onTestFinished(() => {
      delete (window as { matchMedia?: unknown }).matchMedia
    })
    wrapper = await montarConMapa()
    expect(registro.mapa!.opciones).toMatchObject({
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    })
    expect(registro.mapa!.fitBounds).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ animate: false }),
    )
  })

  it('destruye la instancia de Leaflet y sus temporizadores al desmontar', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    wrapper = await montarConMapa()
    const mapa = registro.mapa!
    const teselas = registro.teselasActivas!

    wrapper.unmount()
    wrapper = null
    expect(mapa.remove).toHaveBeenCalledTimes(1)
    // El temporizador de las teselas ya no hace nada
    vi.advanceTimersByTime(20_000)
    expect(registro.teselas).toHaveLength(1)
    expect(teselas.eliminada).toBe(false)
  })

  it('reemplaza la línea recta por la ruta OSRM cuando el servicio responde', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: 12_000,
              duration: 1_500,
              geometry: {
                coordinates: [
                  [-16.1882, 28.5762],
                  [-16.25, 28.53],
                  [-16.314, 28.488],
                ],
              },
            },
          ],
        }),
        { status: 200 },
      ),
    )
    wrapper = await montarConMapa()
    await vi.waitFor(() => {
      if (registro.polilineas.length < 2) throw new Error('La ruta por carretera aún no se ha dibujado')
    })

    const [lineaRecta, lineaCarretera] = registro.polilineas
    expect(lineaRecta!.remove).toHaveBeenCalledOnce()
    expect(lineaRecta!.eliminada).toBe(true)
    expect(lineaCarretera!.puntos).toEqual([
      [28.5762, -16.1882],
      [28.53, -16.25],
      [28.488, -16.314],
    ])
    expect(lineaCarretera!.opciones.className).toBe('mapa-recorrido mapa-recorrido--carretera')
    expect(registro.recorrido).toBe(lineaCarretera)
    expect(wrapper.text()).toContain('12 km · 25 min en coche')
  })
})
