import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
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

  it('authenticates the user, stores the token, and shows a welcome message', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        token: 'test-token',
        usuario: { nombre: 'Ana', email: 'ana@example.com' },
      },
    })
    const wrapper = mount(LogIn, { global: { stubs: ['RouterLink'] } })
    await wrapper.get('#email').setValue(' ana@example.com ')
    await wrapper.get('#password').setValue('securepass')
    await wrapper.get('form').trigger('submit')

    expect(api.post).toHaveBeenCalledWith('/auth/signin', {
      email: 'ana@example.com',
      password: 'securepass',
    })
    expect(sessionStorage.getItem('token')).toBe('test-token')
    expect(wrapper.get('h1').text()).toBe('¡Hola, Ana!')
  })

  it('shows the server error when authentication fails', async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { message: 'Usuario o contraseña incorrectos' } },
    })
    const wrapper = mount(LogIn, { global: { stubs: ['RouterLink'] } })
    await wrapper.get('#email').setValue('ana@example.com')
    await wrapper.get('#password').setValue('wrongpass')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('[role="alert"]').text()).toBe('Usuario o contraseña incorrectos')
    expect(sessionStorage.getItem('token')).toBeNull()
  })
})
