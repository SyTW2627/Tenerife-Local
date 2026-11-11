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
    useUsuarioStore(pinia).iniciarSesion('test-token', {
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
    const wrapper = mount(UserProfile, { global: { plugins: [createPinia()] } })

    expect(wrapper.get('h1').text()).toBe('Mi perfil')
    expect(wrapper.text()).toContain('Ana Pérez')
    expect(wrapper.text()).toContain('ana@example.com')
    expect(wrapper.text()).toContain('Naturaleza y senderismo')
    expect(wrapper.text()).toContain('Gastronomía local y cultura')
    expect(wrapper.text()).toContain('Medio')
    expect(wrapper.text()).toContain('Estándar')
    expect(wrapper.findAll('.traveler-card')).toHaveLength(2)
  })

  it('asks signed-out visitors to log in', () => {
    const wrapper = mount(UserProfile, {
      global: { plugins: [createPinia()], stubs: ['RouterLink'] },
    })

    expect(wrapper.text()).toContain('Inicia sesión para consultar los datos de tu cuenta.')
    expect(wrapper.get('router-link-stub').attributes('to')).toBe('/login')
  })
})
