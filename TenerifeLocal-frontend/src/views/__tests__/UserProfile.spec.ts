import { config, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { useUsuarioStore, type UsuarioAutenticado } from '@/stores/usuario'
import UserProfile from '../UserProfile.vue'

vi.mock('@/api', () => ({
  default: {
    put: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
}))

// El historial (reseñas y propuestas) tiene sus propios tests en HistorialUsuario.spec.ts;
// aquí se sustituye por un stub para no depender de la API ni del router.
config.global.stubs = { ...config.global.stubs, HistorialUsuario: true }

describe('UserProfile', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('renders the signed-in user and their traveler preferences', () => {
    const pinia = createPinia()
    const usuarioStore = useUsuarioStore(pinia)
    usuarioStore.iniciarSesion('test-token', {
      id: 'user-123',
      nombre: 'Ana Pérez',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: {
        gustos: ['Montaña', 'Gastronomía'],
        compania: 'pareja',
        hijos: false,
        presupuesto: 'medio',
        nivelMovilidad: 'estandar',
      },
    })
    const wrapper = mount(UserProfile, { global: { plugins: [pinia] } })

    expect(wrapper.get('h1').text()).toBe('Mi perfil')
    expect(wrapper.text()).toContain('Ana Pérez')
    expect(wrapper.text()).toContain('ana@example.com')
    expect(wrapper.text()).toContain('Montaña')
    expect(wrapper.text()).toContain('Gastronomía')
    expect(wrapper.text()).toContain('En pareja')
    expect(wrapper.text()).toContain('No')
    expect(wrapper.text()).toContain('Medio')
    expect(wrapper.text()).toContain('Estándar')
    expect(wrapper.get('.profile-count .count').text()).toBe('2')
    expect(wrapper.findAll('.traveler-card')).toHaveLength(1)
    expect(wrapper.text()).toContain('Tus Intereses')
    expect(wrapper.text()).toContain('Logística habitual')
    expect(wrapper.get('.logout-button').text()).toBe('Cerrar sesión')
  })

  it('normaliza perfiles legacy mostrando compañía e hijos en logística y no como intereses', () => {
    const pinia = createPinia()
    const usuarioStore = useUsuarioStore(pinia)
    usuarioStore.iniciarSesion('test-token', {
      id: 'user-123',
      nombre: 'Ana Pérez',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: {
        gustos: [
          'Playa',
          'En familia',
          'Con Hijos',
        ] as unknown as UsuarioAutenticado['perfilViajero'] extends infer P
          ? P extends { gustos: infer G }
            ? G
            : never
          : never,
      },
    })
    const wrapper = mount(UserProfile, { global: { plugins: [pinia] } })

    const tags = wrapper.findAll('.gusto-tag').map((el) => el.text())
    expect(tags).toEqual(['Playa'])
    expect(wrapper.get('.profile-count .count').text()).toBe('1')
    expect(wrapper.text()).toContain('En familia')
    expect(wrapper.text()).toContain('Sí')
  })

  it('clears the session and shows the login prompt when signing out', async () => {
    const pinia = createPinia()
    const usuarioStore = useUsuarioStore(pinia)
    usuarioStore.iniciarSesion('test-token', {
      id: 'user-123',
      nombre: 'Ana Pérez',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })
    const wrapper = mount(UserProfile, {
      global: { plugins: [pinia], stubs: ['RouterLink'] },
    })

    await wrapper.get('.logout-button').trigger('click')

    expect(usuarioStore.usuario).toBeNull()
    expect(sessionStorage.getItem('token')).toBeNull()
    expect(sessionStorage.getItem('usuario')).toBeNull()
    expect(wrapper.text()).toContain('Inicia sesión para consultar los datos de tu cuenta.')
    expect(wrapper.find('.logout-button').exists()).toBe(false)
  })

  it('asks signed-out visitors to log in', () => {
    const wrapper = mount(UserProfile, {
      global: { plugins: [createPinia()], stubs: ['RouterLink'] },
    })

    expect(wrapper.text()).toContain('Inicia sesión para consultar los datos de tu cuenta.')
    expect(wrapper.get('router-link-stub').attributes('to')).toBe('/login')
  })

  it('shows the account type as an informative badge, separate from the logout action', () => {
    const pinia = createPinia()
    useUsuarioStore(pinia).iniciarSesion('test-token', {
      id: 'user-123',
      nombre: 'Ana Pérez',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })
    const wrapper = mount(UserProfile, { global: { plugins: [pinia] } })

    expect(wrapper.get('.identity-card .account-badge').text()).toContain('Cuenta personal')
    expect(wrapper.get('.account-badge').element.tagName).toBe('SPAN')
    expect(wrapper.get('.account-actions').findAll('button')).toHaveLength(1)
    expect(wrapper.find('.account-actions .account-badge').exists()).toBe(false)
  })

  it('confirms visually when the travel preferences are saved', async () => {
    const pinia = createPinia()
    const usuarioStore = useUsuarioStore(pinia)
    const usuario: UsuarioAutenticado = {
      id: 'user-123',
      nombre: 'Ana Pérez',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: { gustos: ['Montaña'] },
    }
    usuarioStore.iniciarSesion('test-token', usuario)
    vi.mocked(api.put).mockResolvedValue({
      data: { ...usuario, perfilViajero: { gustos: ['Montaña', 'Relax'] } },
    })
    const wrapper = mount(UserProfile, { global: { plugins: [pinia] } })

    await wrapper.get('.btn-editar').trigger('click')
    await wrapper.get('.btn-guardar').trigger('click')
    await flushPromises()

    const banner = wrapper.get('.feedback-exito')
    expect(banner.attributes('role')).toBe('status')
    expect(banner.text()).toContain('¡Gustos guardados!')
    expect(wrapper.get('.traveler-card').classes()).toContain('recien-guardado')
    expect(wrapper.text()).toContain('Relax')
  })
})
