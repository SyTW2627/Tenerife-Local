import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useUsuarioStore } from '@/stores/usuario'
import UserProfile from '../UserProfile.vue'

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
        gustos: ['Naturaleza y senderismo', 'Gastronomía local y cultura'],
        presupuesto: 'medio',
        nivelMovilidad: 'estandar',
      },
    })
    const wrapper = mount(UserProfile, { global: { plugins: [pinia] } })

    expect(wrapper.get('h1').text()).toBe('Mi perfil')
    expect(wrapper.text()).toContain('Ana Pérez')
    expect(wrapper.text()).toContain('ana@example.com')
    expect(wrapper.text()).toContain('Naturaleza y senderismo')
    expect(wrapper.text()).toContain('Gastronomía local y cultura')
    expect(wrapper.text()).toContain('Medio')
    expect(wrapper.text()).toContain('Estándar')
    expect(wrapper.findAll('.traveler-card')).toHaveLength(1)
    expect(wrapper.text()).toContain('Tus Intereses')
    expect(wrapper.text()).toContain('Logística habitual')
    expect(wrapper.get('.logout-button').text()).toBe('Cerrar sesión')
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
})
