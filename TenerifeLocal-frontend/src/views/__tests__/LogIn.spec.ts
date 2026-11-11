import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import api from '@/api'
import { useUsuarioStore } from '@/stores/usuario'
import LogIn from '../LogIn.vue'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn(),
  },
}))

describe('LogIn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
  })

  it('authenticates the user, stores the session, and links to their profile', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        token: 'test-token',
        usuario: {
          id: 'user-123',
          nombre: 'Ana',
          email: 'ana@example.com',
          rol: 'user',
          perfilViajero: {
            gustos: ['Senderismo'],
            presupuesto: 'medio',
            nivelMovilidad: 'estandar',
          },
        },
      },
    })
    const pinia = createPinia()
    const wrapper = mount(LogIn, { global: { plugins: [pinia], stubs: ['RouterLink'] } })
    await wrapper.get('#email').setValue(' ana@example.com ')
    await wrapper.get('#password').setValue('securepass')
    await wrapper.get('form').trigger('submit')

    expect(api.post).toHaveBeenCalledWith('/auth/signin', {
      email: 'ana@example.com',
      password: 'securepass',
    })
    expect(useUsuarioStore(pinia).usuario?.nombre).toBe('Ana')
    expect(sessionStorage.getItem('token')).toBe('test-token')
    expect(sessionStorage.getItem('usuario')).toContain('ana@example.com')
    expect(wrapper.get('h1').text()).toBe('¡Hola, Ana!')
    expect(
      wrapper.findAll('router-link-stub').some((link) => link.attributes('to') === '/profile'),
    ).toBe(true)
  })

  it('shows the server error when authentication fails', async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { message: 'Usuario o contraseña incorrectos' } },
    })
    const wrapper = mount(LogIn, {
      global: { plugins: [createPinia()], stubs: ['RouterLink'] },
    })
    await wrapper.get('#email').setValue('ana@example.com')
    await wrapper.get('#password').setValue('wrongpass')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('[role="alert"]').text()).toBe('Usuario o contraseña incorrectos')
    expect(sessionStorage.getItem('token')).toBeNull()
  })
})
