import { AxiosError, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { useUsuarioStore } from '@/stores/usuario'
import HistorialUsuario from '../HistorialUsuario.vue'

vi.mock('@/api', () => ({ default: { get: vi.fn() } }))

const resenas = [
  {
    _id: 'r1',
    tipoReferencia: 'Lugar',
    referenciaId: 'lugar-1',
    referencia: { _id: 'lugar-1', nombre: 'Playa de Benijo' },
    puntuacion: 5,
    comentario: 'Arena negra y atardeceres increíbles.',
    createdAt: '2026-03-10T10:00:00.000Z',
  },
  {
    _id: 'r2',
    tipoReferencia: 'Evento',
    referenciaId: 'evento-1',
    referencia: { _id: 'evento-1', titulo: 'Carnaval de Santa Cruz' },
    puntuacion: 4,
    comentario: 'Mucho ambiente.',
    createdAt: '2026-02-01T10:00:00.000Z',
  },
]

const propuestas = {
  lugares: [
    {
      _id: 'lugar-9',
      nombre: 'Charco del Viento',
      estado: 'pendiente',
      zona: 'Norte',
      categorias: ['Playa'],
      createdAt: '2026-03-01T00:00:00.000Z',
    },
    {
      _id: 'lugar-8',
      nombre: 'Mirador de Chipeque',
      estado: 'aprobado',
      createdAt: '2026-02-01T00:00:00.000Z',
    },
  ],
  eventos: [
    {
      _id: 'evento-7',
      titulo: 'Feria artesanal',
      estado: 'rechazado',
      tipo: 'mercado',
      fechaInicio: '2026-05-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
}

function noEncontrado() {
  return new AxiosError('Not Found', '404', undefined, undefined, {
    status: 404,
    data: {},
  } as AxiosResponse)
}

function rutasApi(respuestas: Record<string, unknown>) {
  vi.mocked(api.get).mockImplementation((url: string) => {
    if (!(url in respuestas)) return Promise.reject(noEncontrado())
    const valor = respuestas[url]
    return valor instanceof Error ? Promise.reject(valor) : Promise.resolve({ data: valor })
  })
}

async function montar() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/lugares', component: { template: '<div />' } },
      { path: '/lugares/nuevo', component: { template: '<div />' } },
      { path: '/lugares/:id', component: { template: '<div />' } },
      { path: '/eventos', component: { template: '<div />' } },
      { path: '/eventos/nuevo', component: { template: '<div />' } },
      { path: '/eventos/:id', component: { template: '<div />' } },
    ],
  })
  await router.push('/')
  await router.isReady()
  const wrapper = mount(HistorialUsuario, {
    global: { plugins: [pinia, router] },
    attachTo: document.body,
  })
  await flushPromises()
  return { wrapper, router }
}

let pinia: Pinia

describe('HistorialUsuario', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    sessionStorage.clear()
    vi.mocked(api.get).mockReset()
    pinia = createPinia()
    setActivePinia(pinia)
    useUsuarioStore().iniciarSesion('token', {
      id: 'user-1',
      nombre: 'Ana',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })
  })

  it('organiza el historial en pestañas accesibles con contadores', async () => {
    rutasApi({ '/usuarios/me/resenas': resenas, '/usuarios/me/propuestas': propuestas })
    const { wrapper } = await montar()

    const pestanas = wrapper.findAll('[role="tab"]')
    expect(pestanas.map((p) => p.text())).toEqual(['Mis reseñas 2', 'Mis propuestas 3'])
    expect(pestanas[0]!.attributes('aria-selected')).toBe('true')
    expect(pestanas[1]!.attributes('tabindex')).toBe('-1')
    const panel = wrapper.get(`#${pestanas[0]!.attributes('aria-controls')}`)
    expect(panel.attributes('role')).toBe('tabpanel')
    expect(panel.isVisible()).toBe(true)
    expect(wrapper.get('#panel-propuestas').isVisible()).toBe(false)
  })

  it('cambia de pestaña con clic y con las flechas del teclado', async () => {
    rutasApi({ '/usuarios/me/resenas': resenas, '/usuarios/me/propuestas': propuestas })
    const { wrapper } = await montar()

    await wrapper.get('#pestana-propuestas').trigger('click')
    expect(wrapper.get('#panel-propuestas').isVisible()).toBe(true)
    expect(wrapper.get('#panel-resenas').isVisible()).toBe(false)

    await wrapper.get('[role="tablist"]').trigger('keydown', { key: 'ArrowRight' })
    await flushPromises()
    expect(wrapper.get('#pestana-resenas').attributes('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(wrapper.get('#pestana-resenas').element)

    await wrapper.get('[role="tablist"]').trigger('keydown', { key: 'End' })
    expect(wrapper.get('#pestana-propuestas').attributes('aria-selected')).toBe('true')
  })

  it('muestra cada reseña con su ficha, estrellas, comentario y fecha, y navega a la ficha', async () => {
    rutasApi({ '/usuarios/me/resenas': resenas, '/usuarios/me/propuestas': propuestas })
    const { wrapper, router } = await montar()

    expect(wrapper.get('#panel-resenas .resumen').text()).toContain('2 reseñas')
    expect(wrapper.get('#panel-resenas .resumen').text()).toContain('valoración media 4,5')

    const [primera, segunda] = wrapper.findAll('.resena-item')
    expect(primera!.get('.chip').text()).toBe('Lugar')
    expect(primera!.get('.item-enlace').text()).toContain('Playa de Benijo')
    expect(primera!.get('.item-enlace').attributes('href')).toBe('/lugares/lugar-1')
    expect(primera!.get('.estrellas').attributes('aria-label')).toBe('5 de 5 estrellas')
    expect(primera!.get('.comentario').text()).toBe('Arena negra y atardeceres increíbles.')
    expect(primera!.get('time').attributes('datetime')).toBe('2026-03-10T10:00:00.000Z')
    expect(primera!.get('time').text()).toContain('mar 2026')
    expect(segunda!.get('.item-enlace').attributes('href')).toBe('/eventos/evento-1')
    expect(segunda!.get('.estrellas').text()).toBe('★★★★☆')

    await segunda!.get('.item-enlace').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/eventos/evento-1')
  })

  it('muestra las propuestas con su estado, datos clave y filtro por estado', async () => {
    rutasApi({ '/usuarios/me/resenas': resenas, '/usuarios/me/propuestas': propuestas })
    const { wrapper } = await montar()
    await wrapper.get('#pestana-propuestas').trigger('click')

    const items = wrapper.findAll('.propuesta-item')
    expect(items.map((i) => i.get('.item-titulo').text())).toEqual([
      'Charco del Viento',
      'Mirador de Chipeque →',
      'Feria artesanal',
    ])
    expect(items.map((i) => i.get('.estado-badge').text())).toEqual([
      'Pendiente',
      'Aprobada',
      'Rechazada',
    ])
    // Solo las aprobadas enlazan a una ficha pública
    expect(items[0]!.find('a').exists()).toBe(false)
    expect(items[1]!.get('a').attributes('href')).toBe('/lugares/lugar-8')
    expect(items[0]!.get('.estado-ayuda').text()).toContain('En revisión')
    expect(items[0]!.findAll('.datos li').map((d) => d.text())).toEqual(['Zona Norte', 'Playa'])
    expect(items[2]!.get('.chip').text()).toBe('Evento')
    expect(items[2]!.get('.datos').text()).toContain('Fecha del evento')
    expect(items[0]!.get('time').text()).toContain('Enviada el')

    const filtros = wrapper.findAll('.filtro')
    expect(filtros.map((f) => f.text())).toEqual([
      'Todas 3',
      'Pendientes 1',
      'Aprobadas 1',
      'Rechazadas 1',
    ])
    await filtros[1]!.trigger('click')
    expect(filtros[1]!.attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.propuesta-item').map((i) => i.get('.item-titulo').text())).toEqual([
      'Charco del Viento',
    ])
  })

  it('muestra estados vacíos con llamadas a la acción útiles', async () => {
    rutasApi({
      '/usuarios/me/resenas': [],
      '/usuarios/me/propuestas': { lugares: [], eventos: [] },
    })
    const { wrapper, router } = await montar()

    const vacioResenas = wrapper.get('#panel-resenas .estado-vacio')
    expect(vacioResenas.text()).toContain('Aún no has escrito ninguna reseña.')
    expect(vacioResenas.findAll('a').map((a) => a.attributes('href'))).toEqual([
      '/lugares',
      '/eventos',
    ])

    const vacioPropuestas = wrapper.get('#panel-propuestas .estado-vacio')
    expect(vacioPropuestas.text()).toContain('Todavía no has propuesto ningún lugar ni evento.')
    const acciones = vacioPropuestas.findAll('a')
    expect(acciones.map((a) => a.attributes('href'))).toEqual(['/lugares/nuevo', '/eventos/nuevo'])

    await wrapper.get('#pestana-propuestas').trigger('click')
    await acciones[0]!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/lugares/nuevo')
  })

  it('muestra un error por pestaña y permite reintentar solo esa carga', async () => {
    const fallo = new AxiosError('Error', '500', undefined, undefined, {
      status: 500,
      data: { message: 'Servidor no disponible' },
    } as AxiosResponse)
    rutasApi({ '/usuarios/me/resenas': fallo, '/usuarios/me/propuestas': propuestas })
    const { wrapper } = await montar()

    const alerta = wrapper.get('#panel-resenas [role="alert"]')
    expect(alerta.text()).toContain('No hemos podido cargar tus reseñas.')
    expect(alerta.text()).toContain('Servidor no disponible')
    expect(wrapper.get('#pestana-resenas').text()).toBe('Mis reseñas')
    expect(wrapper.findAll('.propuesta-item')).toHaveLength(3)

    rutasApi({ '/usuarios/me/resenas': resenas, '/usuarios/me/propuestas': propuestas })
    await alerta.get('button').trigger('click')
    await flushPromises()

    expect(wrapper.find('#panel-resenas [role="alert"]').exists()).toBe(false)
    expect(wrapper.findAll('.resena-item')).toHaveLength(2)
    // El reintento solo vuelve a pedir las reseñas, no las propuestas
    const llamadas = vi.mocked(api.get).mock.calls.map(([url]) => url)
    expect(llamadas.filter((url) => url === '/usuarios/me/propuestas')).toHaveLength(1)
    expect(llamadas.filter((url) => url === '/usuarios/me/resenas')).toHaveLength(2)
  })

  it('avisa cuando el historial es parcial porque el backend aún no ofrece el contrato', async () => {
    rutasApi({
      '/lugares': [{ _id: 'lugar-8', nombre: 'Mirador de Chipeque', creadoPor: 'user-1' }],
      '/eventos': [],
      '/resenas/Lugar/lugar-8': [],
    })
    const { wrapper } = await montar()

    expect(wrapper.get('#panel-resenas [role="note"]').text()).toContain('publicados')
    const notaPropuestas = wrapper.get('#panel-propuestas [role="note"]')
    expect(notaPropuestas.text()).toContain('solo podemos mostrarte las propuestas ya aprobadas')
    expect(wrapper.findAll('.propuesta-item')).toHaveLength(1)
  })

  it('muestra un skeleton accesible mientras carga', async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => {}))
    const { wrapper } = await montar()

    expect(wrapper.get('#panel-resenas [role="status"]').text()).toContain(
      'Cargando tus reseñas...',
    )
    expect(wrapper.get('#pestana-resenas').text()).toBe('Mis reseñas')
  })
})
