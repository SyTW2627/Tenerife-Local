import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { useFavoritosStore } from '@/stores/favoritos'
import { useUsuarioStore, type PerfilViajero } from '@/stores/usuario'
import QueHagoAhora from '../QueHagoAhora.vue'

vi.mock('@/api', () => ({ default: { get: vi.fn() } }))

const JUEVES_TARDE = new Date(2026, 11, 3, 17, 0)
const iso = (d: number, h: number) => new Date(2026, 11, d, h, 0).toISOString()

const LUGARES = [
  {
    _id: 'playa-teresitas',
    nombre: 'Playa de Las Teresitas',
    categorias: ['Playa', 'Relax'],
    etiquetaVisual: 'rojo',
    zona: 'Anaga',
  },
  {
    _id: 'museo-naturaleza',
    nombre: 'Museo de la Naturaleza',
    categorias: ['Cultura'],
    etiquetaVisual: 'turquesa',
    datosLogisticos: { horarioApertura: '10:00', horarioCierre: '19:00' },
  },
  {
    _id: 'mercado',
    nombre: 'Mercado de Nuestra Señora de África',
    categorias: ['Gastronomía'],
    datosLogisticos: { horarioApertura: '07:00', horarioCierre: '14:00' },
  },
]

const EVENTOS = [
  {
    _id: 'concierto',
    titulo: 'Concierto en la plaza',
    tipo: 'actividad cultural',
    fechaInicio: iso(3, 19),
    fechaFin: iso(3, 21),
    lugarReferencia: { _id: 'l1', nombre: 'Plaza del Adelantado' },
  },
]

function respuestas(lugares: unknown = LUGARES, eventos: unknown = EVENTOS) {
  vi.mocked(api.get).mockImplementation((url: string) => {
    const datos = url === '/lugares' ? lugares : eventos
    return datos instanceof Error ? Promise.reject(datos) : Promise.resolve({ data: datos })
  })
}

function iniciarSesion(perfilViajero: PerfilViajero | null) {
  useUsuarioStore().iniciarSesion('token', {
    id: 'user-1',
    nombre: 'Ana',
    email: 'ana@example.com',
    rol: 'user',
    perfilViajero,
  })
}

async function montar(props: Record<string, unknown> = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
  })
  await router.push('/')
  await router.isReady()
  const wrapper = mount(QueHagoAhora, { props, global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

const titulos = (wrapper: Awaited<ReturnType<typeof montar>>['wrapper']) =>
  wrapper.findAll('.sugerencia-titulo').map((t) => t.text())

describe('QueHagoAhora', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    vi.mocked(api.get).mockReset()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(JUEVES_TARDE)
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('sin sesión muestra sugerencias generales según el momento, con motivos y enlace a la ficha', async () => {
    respuestas()
    const { wrapper, router } = await montar()

    expect(api.get).toHaveBeenCalledWith('/lugares')
    expect(api.get).toHaveBeenCalledWith('/eventos', { params: { periodo: 'proximos' } })
    expect(wrapper.get('.contexto').text()).toBe(
      'Hoy, jueves, 3 de diciembre · por la tarde · entre semana',
    )
    expect(wrapper.get('.personalizacion').text()).toContain('Sugerencias generales')
    expect(wrapper.get('.personalizacion a').attributes('href')).toBe('/login')

    // El mercado cierra a las 14:00: no se propone por la tarde
    // El museo (horario confirmado y franja ideal) va por delante de la playa
    expect(titulos(wrapper)).toEqual([
      'Concierto en la plaza',
      'Museo de la Naturaleza',
      'Playa de Las Teresitas',
    ])
    const primera = wrapper.findAll('.sugerencia')[0]!
    expect(primera.classes()).toContain('destacada')
    expect(primera.text()).toContain('Mejor opción')
    expect(primera.get('.datos').text()).toContain('Hoy a las 19:00')
    expect(primera.get('.datos').text()).toContain('Plaza del Adelantado')
    expect(primera.findAll('.motivos li').map((m) => m.text())[0]).toBe(
      'Empieza por la tarde: hoy a las 19:00',
    )
    expect(wrapper.get('[aria-live="polite"]').text()).toBe('3 planes por la tarde')

    await primera.get('.ver-ficha').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/eventos/concierto')
  })

  it('con gustos ordena por afinidad y lo explica', async () => {
    iniciarSesion({ gustos: ['Playa'] })
    respuestas(LUGARES, [])
    const { wrapper } = await montar()

    expect(wrapper.get('.personalizacion').text()).toContain('Ordenado según tus gustos: Playa')
    expect(wrapper.get('.personalizacion a').attributes('href')).toBe('/profile')
    expect(titulos(wrapper)[0]).toBe('Playa de Las Teresitas')
    expect(wrapper.findAll('.sugerencia')[0]!.get('.motivos').text()).toContain(
      'Encaja con tus gustos: Playa',
    )
  })

  it('con sesión pero sin gustos invita a configurarlos sin dejar de sugerir', async () => {
    iniciarSesion(null)
    respuestas()
    const { wrapper } = await montar()

    expect(wrapper.get('.personalizacion').text()).toContain('Indica tus gustos')
    expect(wrapper.get('.personalizacion a').attributes('href')).toBe('/profile')
    expect(titulos(wrapper)).toHaveLength(3)
  })

  it('al cambiar el momento recalcula el contexto y las sugerencias', async () => {
    respuestas()
    const { wrapper } = await montar()

    await wrapper.get('input[value="manana"]').setValue(true)
    expect(wrapper.get('.contexto').text()).toBe(
      'Mañana, viernes, 4 de diciembre · por la mañana · entre semana',
    )
    expect(titulos(wrapper)).toContain('Mercado de Nuestra Señora de África')

    // De noche no se proponen la playa ni el museo (cerrado); sí el concierto en curso
    await wrapper.get('input[value="noche"]').setValue(true)
    expect(titulos(wrapper)).toEqual(['Concierto en la plaza'])
  })

  it('avisa cuando amplía la búsqueda porque no hay planes del tipo elegido', async () => {
    respuestas(LUGARES, [])
    const { wrapper } = await montar()

    await wrapper.get('input[value="gastronomia"]').setValue(true)
    expect(wrapper.get('.aviso[role="status"]').text()).toContain(
      'No hemos encontrado planes de «Comer y beber» para este momento',
    )
    expect(titulos(wrapper).length).toBeGreaterThan(0)
  })

  it('adelanta planes para la franja siguiente si a esta hora no hay nada abierto', async () => {
    vi.setSystemTime(new Date(2026, 11, 3, 23, 45))
    respuestas([LUGARES[1]], [])
    const { wrapper } = await montar()

    expect(wrapper.get('.aviso[role="status"]').text()).toBe(
      'A estas horas hay poco abierto. Te adelantamos planes para mañana por la mañana.',
    )
    expect(wrapper.get('.contexto').text()).toContain('Mañana, viernes, 4 de diciembre')
    expect(titulos(wrapper)).toEqual(['Museo de la Naturaleza'])
  })

  it('"Otras ideas" muestra la siguiente tanda y vuelve a empezar', async () => {
    respuestas()
    const { wrapper } = await montar({ porPagina: 2 })

    expect(titulos(wrapper)).toEqual(['Concierto en la plaza', 'Museo de la Naturaleza'])
    const boton = wrapper.get('.otras-ideas')
    expect(boton.text()).toContain('(1/2)')

    await boton.trigger('click')
    expect(titulos(wrapper)).toEqual(['Playa de Las Teresitas'])
    expect(wrapper.find('.destacada').exists()).toBe(false)

    await boton.trigger('click')
    expect(titulos(wrapper)[0]).toBe('Concierto en la plaza')
  })

  it('permite guardar una sugerencia para después', async () => {
    respuestas()
    const { wrapper } = await montar()

    const tarjeta = wrapper
      .findAll('.sugerencia')
      .find((s) => s.text().includes('Playa de Las Teresitas'))!
    const boton = tarjeta.get('.sugerencia-fav')
    await boton.trigger('click')
    expect(boton.attributes('aria-pressed')).toBe('true')
    expect(useFavoritosStore().esFavorito('lugar', 'playa-teresitas')).toBe(true)
  })

  it('sigue sugiriendo con un aviso si falla solo una de las cargas', async () => {
    respuestas(LUGARES, new Error('Sin agenda'))
    const { wrapper } = await montar()

    expect(wrapper.get('.aviso[role="note"]').text()).toContain('No hemos podido cargar la agenda')
    expect(titulos(wrapper)).toEqual(['Museo de la Naturaleza', 'Playa de Las Teresitas'])
  })

  it('muestra un error con reintento si fallan todas las cargas', async () => {
    respuestas(new Error('caída'), new Error('caída'))
    const { wrapper } = await montar()

    const alerta = wrapper.get('[role="alert"]')
    expect(alerta.text()).toContain('No hemos podido cargar lugares ni eventos')

    respuestas()
    await alerta.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(titulos(wrapper)).toHaveLength(3)
  })

  it('sin datos muestra un estado vacío útil en lugar de una lista vacía', async () => {
    respuestas([], [])
    const { wrapper } = await montar()

    expect(wrapper.get('.estado').text()).toContain('Ahora mismo no tenemos planes que proponerte.')
    expect(wrapper.findAll('.estado a').map((a) => a.attributes('href'))).toEqual([
      '/lugares',
      '/eventos',
    ])
  })

  it('muestra un skeleton accesible mientras carga', async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => {}))
    const { wrapper } = await montar()
    expect(wrapper.get('[role="status"]').text()).toContain('Buscando planes...')
  })
})
