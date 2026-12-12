import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { CLAVE_INVITADO, useFavoritosStore, type Favorito } from '@/stores/favoritos'
import { useUsuarioStore } from '@/stores/usuario'
import GuardadosView from '../GuardadosView.vue'

vi.mock('@/api', () => ({ default: { get: vi.fn() } }))

const guardados: Favorito[] = [
  {
    tipo: 'lugar',
    id: 'teide',
    titulo: 'Teide',
    zona: 'Teide',
    categorias: ['Montaña'],
    etiquetaVisual: 'rojo',
    guardadoEn: '2026-11-01T10:00:00.000Z',
  },
  {
    tipo: 'evento',
    id: 'carnaval',
    titulo: 'Carnaval',
    tipoEvento: 'festividad',
    fechaInicio: '2027-02-10T00:00:00.000Z',
    fechaFin: '2027-02-14T00:00:00.000Z',
    lugarNombre: 'Santa Cruz',
    guardadoEn: '2026-11-20T10:00:00.000Z',
  },
  {
    tipo: 'evento',
    id: 'romeria',
    titulo: 'Anaga en fiestas',
    fechaInicio: '2020-05-01T00:00:00.000Z',
    fechaFin: '2020-05-01T00:00:00.000Z',
    guardadoEn: '2026-10-01T10:00:00.000Z',
  },
]

/** El catálogo público devuelve todo lo guardado, salvo lo indicado */
function catalogo(sin: string[] = []) {
  vi.mocked(api.get).mockImplementation((url: string) =>
    Promise.resolve({
      data:
        url === '/lugares'
          ? [
              {
                _id: 'teide',
                nombre: 'Teide',
                etiquetaVisual: 'rojo',
                zona: 'Teide',
                categorias: ['Montaña'],
              },
            ]
          : guardados
              .filter((g) => g.tipo === 'evento' && !sin.includes(g.id))
              .map((g) => ({
                _id: g.id,
                titulo: g.titulo,
                tipo: g.tipoEvento,
                fechaInicio: g.fechaInicio,
                fechaFin: g.fechaFin,
                imagenes: g.imagen ? [g.imagen] : [],
                lugarReferencia: g.lugarNombre ? { _id: 'l', nombre: g.lugarNombre } : null,
              })),
    }),
  )
}

async function montar() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/guardados', component: GuardadosView },
      { path: '/lugares', component: { template: '<div />' } },
      { path: '/lugares/:id', component: { template: '<div />' } },
      { path: '/eventos', component: { template: '<div />' } },
      { path: '/eventos/:id', component: { template: '<div />' } },
      { path: '/login', component: { template: '<div />' } },
    ],
  })
  await router.push('/guardados')
  await router.isReady()
  const wrapper = mount(GuardadosView, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

const titulos = (wrapper: Awaited<ReturnType<typeof montar>>['wrapper']) =>
  wrapper.findAll('.guardado-card .titulo').map((t) => t.text())

describe('GuardadosView', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    vi.mocked(api.get).mockReset()
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date('2026-12-04T10:00:00.000Z'))
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra un estado vacío con llamadas a explorar que navegan', async () => {
    const { wrapper, router } = await montar()

    expect(wrapper.get('.vacio h2').text()).toBe('Aún no has guardado nada')
    const enlaces = wrapper.findAll('.vacio .acciones a')
    expect(enlaces.map((a) => [a.text(), a.attributes('href')])).toEqual([
      ['Explorar lugares →', '/lugares'],
      ['Ver eventos', '/eventos'],
    ])
    expect(api.get).not.toHaveBeenCalled()

    await enlaces[0]!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/lugares')
  })

  it('lista los guardados con su información, más recientes primero, y enlaza a cada ficha', async () => {
    localStorage.setItem(CLAVE_INVITADO, JSON.stringify(guardados))
    catalogo()
    const { wrapper, router } = await montar()

    expect(titulos(wrapper)).toEqual(['Carnaval', 'Teide', 'Anaga en fiestas'])
    const [carnaval, teide, pasado] = wrapper.findAll('.guardado-card')
    expect(carnaval!.findAll('.chip').map((c) => c.text())).toEqual(['Evento', 'Próximo'])
    expect(carnaval!.get('.datos').text()).toContain('Santa Cruz')
    expect(carnaval!.get('.calendario-dia').text()).toBe('10')
    expect(teide!.get('.datos').text()).toContain('Zona Teide')
    expect(teide!.get('.guardado-en').text()).toBe('Guardado el 1 nov 2026')
    expect(pasado!.findAll('.chip').map((c) => c.text())).toContain('Finalizado')
    expect(pasado!.classes()).toContain('evento-finalizado')

    expect(teide!.get('.titulo-enlace').attributes('href')).toBe('/lugares/teide')
    await carnaval!.get('.ver-ficha').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/eventos/carnaval')
  })

  it('pinta la imagen de los eventos guardados y usa la portada de respaldo si falta o falla', async () => {
    const conImagen = guardados.map((g) =>
      g.id === 'carnaval' ? { ...g, imagen: '/img/eventos/carnaval-1.jpg' } : g,
    )
    localStorage.setItem(CLAVE_INVITADO, JSON.stringify(conImagen))
    vi.mocked(api.get).mockImplementation((url: string) =>
      Promise.resolve({
        data:
          url === '/lugares'
            ? [{ _id: 'teide', nombre: 'Teide', zona: 'Teide', categorias: ['Montaña'] }]
            : conImagen
                .filter((g) => g.tipo === 'evento')
                .map((g) => ({
                  _id: g.id,
                  titulo: g.titulo,
                  fechaInicio: g.fechaInicio,
                  fechaFin: g.fechaFin,
                  imagenes: g.imagen ? [g.imagen] : [],
                })),
      }),
    )
    const { wrapper } = await montar()

    const [carnaval, teide, pasado] = wrapper.findAll('.guardado-card')
    const img = carnaval!.get('.portada img')
    expect(img.attributes('src')).toBe('/img/eventos/carnaval-1.jpg')
    expect(carnaval!.get('.portada').classes()).not.toContain('portada-sin-imagen')
    // Sin imagen: portada de respaldo con el calendario del evento
    expect(pasado!.find('.portada img').exists()).toBe(false)
    expect(pasado!.get('.portada').classes()).toContain('portada-sin-imagen')
    expect(pasado!.find('.portada .contour').exists()).toBe(true)
    expect(teide!.find('.portada img').exists()).toBe(false)

    // Si la URL no carga, se sustituye por el respaldo
    await img.trigger('error')
    expect(carnaval!.find('.portada img').exists()).toBe(false)
    expect(carnaval!.get('.portada').classes()).toContain('portada-sin-imagen')
    expect(carnaval!.get('.calendario-dia').text()).toBe('10')
  })

  it('filtra por tipo y ordena por nombre o por próximos eventos', async () => {
    localStorage.setItem(CLAVE_INVITADO, JSON.stringify(guardados))
    catalogo()
    const { wrapper } = await montar()

    const filtros = wrapper.findAll('.filtro')
    expect(filtros.map((f) => f.text())).toEqual(['Todos 3', 'Lugares 1', 'Eventos 2'])
    await filtros[2]!.trigger('click')
    expect(filtros[2]!.attributes('aria-pressed')).toBe('true')
    expect(titulos(wrapper)).toEqual(['Carnaval', 'Anaga en fiestas'])

    await filtros[0]!.trigger('click')
    await wrapper.get('select').setValue('nombre')
    expect(titulos(wrapper)).toEqual(['Anaga en fiestas', 'Carnaval', 'Teide'])
    await wrapper.get('select').setValue('proximos')
    expect(titulos(wrapper)).toEqual(['Carnaval', 'Teide', 'Anaga en fiestas'])
  })

  it('indica el filtro sin resultados y permite volver a todos', async () => {
    localStorage.setItem(CLAVE_INVITADO, JSON.stringify([guardados[0]]))
    catalogo()
    const { wrapper } = await montar()

    await wrapper.findAll('.filtro')[2]!.trigger('click')
    expect(wrapper.get('.vacio-filtro').text()).toContain('No tienes eventos guardados.')
    expect(wrapper.get('.vacio-filtro a').attributes('href')).toBe('/eventos')
    await wrapper.get('.vacio-filtro button').trigger('click')
    expect(titulos(wrapper)).toEqual(['Teide'])
  })

  it('quita un guardado con opción de deshacer durante unos segundos', async () => {
    localStorage.setItem(CLAVE_INVITADO, JSON.stringify(guardados))
    catalogo()
    const { wrapper } = await montar()

    await wrapper.get('[aria-label="Quitar «Teide» de guardados"]').trigger('click')
    expect(titulos(wrapper)).not.toContain('Teide')
    expect(useFavoritosStore().esFavorito('lugar', 'teide')).toBe(false)
    expect(wrapper.get('.toast').text()).toContain('«Teide» se ha quitado de tus guardados.')

    await wrapper.get('.toast-deshacer').trigger('click')
    expect(titulos(wrapper)).toContain('Teide')
    expect(wrapper.find('.toast').exists()).toBe(false)

    await wrapper.get('[aria-label="Quitar «Teide» de guardados"]').trigger('click')
    vi.advanceTimersByTime(6000)
    await flushPromises()
    expect(wrapper.find('.toast').exists()).toBe(false)
    expect(titulos(wrapper)).not.toContain('Teide')
  })

  it('marca lo que ya no está disponible y no enlaza a su ficha', async () => {
    localStorage.setItem(CLAVE_INVITADO, JSON.stringify(guardados))
    catalogo(['carnaval'])
    const { wrapper } = await montar()

    const carnaval = wrapper.findAll('.guardado-card')[0]!
    expect(carnaval.classes()).toContain('no-disponible')
    expect(carnaval.text()).toContain('Ya no está disponible')
    expect(carnaval.find('.titulo a').exists()).toBe(false)
    expect(carnaval.find('.ver-ficha').exists()).toBe(false)
    expect(carnaval.find('.quitar').exists()).toBe(true)
  })

  it('si falla la actualización mantiene la lista y permite reintentar', async () => {
    localStorage.setItem(CLAVE_INVITADO, JSON.stringify(guardados))
    vi.mocked(api.get).mockRejectedValue(new Error('Sin conexión'))
    const { wrapper } = await montar()

    const alerta = wrapper.get('[role="alert"]')
    expect(alerta.text()).toContain('Sin conexión')
    expect(alerta.text()).toContain('Te mostramos los datos guardados.')
    expect(titulos(wrapper)).toHaveLength(3)

    catalogo()
    await alerta.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('avisa a los invitados de dónde se guarda su lista y lo oculta con sesión', async () => {
    const { wrapper } = await montar()
    expect(wrapper.get('[role="note"]').text()).toContain('se conserva en este navegador')
    expect(wrapper.get('[role="note"] a').attributes('href')).toBe('/login')

    useUsuarioStore().iniciarSesion('token', {
      id: 'user-1',
      nombre: 'Ana',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })
    await flushPromises()
    expect(wrapper.find('[role="note"]').exists()).toBe(false)
  })
})
