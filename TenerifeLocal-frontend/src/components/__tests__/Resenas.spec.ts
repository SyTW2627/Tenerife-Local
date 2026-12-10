import { createPinia, setActivePinia } from 'pinia'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useResenasStore } from '@/stores/resenas'
import { useUsuarioStore } from '@/stores/usuario'
import Resenas from '../Resenas.vue'

enableAutoUnmount(afterEach)

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))

vi.mock('@/api', () => ({ default: { get, post } }))

const datosResenas = [
  {
    _id: 'antigua',
    puntuacion: 2,
    comentario: 'Tranquilo',
    usuario: 'usuario-borrado',
    createdAt: '2026-03-01T10:00:00.000Z',
  },
  {
    _id: 'reciente',
    puntuacion: 5,
    comentario: 'Increíble',
    usuario: { nombre: 'Ana' },
    createdAt: '2026-04-01T10:00:00.000Z',
  },
  {
    _id: 'intermedia',
    puntuacion: 4,
    comentario: 'Bonito',
    usuario: { nombre: 'Luis' },
    createdAt: '2026-03-15T10:00:00.000Z',
  },
]

const linkStub = { props: ['to'], template: '<a :href="to"><slot /></a>' }

function montar(props: Record<string, unknown> = {}, pinia = createPinia()) {
  setActivePinia(pinia)
  return mount(Resenas, {
    props: { referenciaId: 'teide', tipoReferencia: 'Lugar', ...props },
    global: { plugins: [pinia], stubs: { RouterLink: linkStub } },
  })
}

describe('Resenas', () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue({ data: datosResenas })
    post.mockReset()
    sessionStorage.clear()
    setActivePinia(createPinia())
  })

  it('carga y ordena reseñas recientes, limita la lista y enlaza al listado completo', async () => {
    const wrapper = montar({ limite: 2, verTodasTo: '/lugares/teide/resenas' })
    await flushPromises()

    expect(get).toHaveBeenCalledWith('/resenas/Lugar/teide')
    expect(wrapper.findAll('.resena-card').map((card) => card.text())).toEqual([
      expect.stringContaining('Increíble'),
      expect.stringContaining('Bonito'),
    ])
    expect(wrapper.get('.review-count').text()).toBe('3')
    expect(wrapper.get('.showing-note').text()).toContain('2 más recientes')
    expect(wrapper.get('.btn-ver-todas').attributes('href')).toBe('/lugares/teide/resenas')
    expect(wrapper.text()).not.toContain('Tranquilo')
  })

  it('filtra por puntuación y ordena de menor a mayor valoración', async () => {
    const wrapper = montar({ filtroPuntuacion: 5, orden: 'peor' })
    await flushPromises()

    expect(wrapper.findAll('.resena-card').map((card) => card.get('.review-stars').attributes('aria-label')))
      .toEqual(['5 de 5 estrellas'])
    expect(wrapper.get('.resena-card').text()).toContain('Increíble')
    expect(wrapper.find('.sin-resenas').exists()).toBe(false)
  })

  it('permite publicar reseñas con la sesión activa y limpia el comentario tras el éxito', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useUsuarioStore().iniciarSesion('token', {
      id: 'usuario-1',
      nombre: 'Marta',
      email: 'marta@example.com',
      rol: 'user',
      perfilViajero: null,
    })
    post.mockResolvedValue({
      data: {
        _id: 'nueva',
        puntuacion: 4,
        comentario: 'Muy recomendable',
        usuario: { nombre: 'Marta' },
        createdAt: '2026-05-01T10:00:00.000Z',
      },
    })

    const wrapper = montar({}, pinia)
    const store = useResenasStore()
    await flushPromises()
    await wrapper.get('[aria-label="4 estrellas"]').trigger('click')
    await wrapper.get('textarea').setValue('Muy recomendable')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(post).toHaveBeenCalledWith('/resenas', {
      usuario: 'usuario-1',
      referenciaId: 'teide',
      tipoReferencia: 'Lugar',
      puntuacion: 4,
      comentario: 'Muy recomendable',
    })
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('')
    expect(wrapper.text()).toContain('Muy recomendable')
    expect(store.porReferencia['Lugar:teide']?.[0]?._id).toBe('nueva')
  })

  it('invita a iniciar sesión cuando la persona no está autenticada', async () => {
    const wrapper = montar()
    await flushPromises()

    expect(wrapper.get('.login-prompt a').attributes('href')).toBe('/login')
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.findAll('.resena-card')).toHaveLength(3)
  })
})
