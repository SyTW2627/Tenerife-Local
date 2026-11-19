import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import SignUp from '../SignUp.vue'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn(),
  },
}))

describe('SignUp', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
  })

  it('does not send the form when passwords do not match', async () => {
    const wrapper = mount(SignUp, {
      global: { plugins: [createPinia()], stubs: ['RouterLink'] },
    })
    await wrapper.get('#name').setValue('Ana')
    await wrapper.get('#email').setValue('ana@example.com')
    await wrapper.get('#password').setValue('securepass')
    await wrapper.get('#confirm-password').setValue('differentpass')
    await wrapper.get('form').trigger('submit')

    expect(api.post).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toBe('Las contraseñas no coinciden.')
  })

  it('registers the user and shows a success message', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: { message: 'ok' } })
    const wrapper = mount(SignUp, {
      global: { plugins: [createPinia()], stubs: ['RouterLink'] },
    })
    await wrapper.get('#name').setValue(' Ana ')
    await wrapper.get('#email').setValue(' ana@example.com ')
    await wrapper.get('#password').setValue('securepass')
    await wrapper.get('#confirm-password').setValue('securepass')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/auth/signup', {
      nombre: 'Ana',
      email: 'ana@example.com',
      password: 'securepass',
      perfilViajero: { gustos: [] },
    })
    expect(wrapper.get('h1').text()).toBe('Cuenta creada')
  })
})
