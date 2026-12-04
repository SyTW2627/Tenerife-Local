import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { useUsuarioStore } from '@/stores/usuario'
import UserProfile from '../UserProfile.vue'

vi.mock('@/api', () => ({ default: { get: vi.fn(), put: vi.fn() } }))

describe('UserProfile · historial', () => {
  it('incluye el historial de reseñas y propuestas bajo las preferencias', async () => {
    vi.mocked(api.get).mockImplementation((url: string) =>
      Promise.resolve({
        data: url === '/usuarios/me/resenas' ? [] : { lugares: [], eventos: [] },
      }),
    )
    const pinia = createPinia()
    useUsuarioStore(pinia).iniciarSesion('token', {
      id: 'user-1',
      nombre: 'Ana Pérez',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    const wrapper = mount(UserProfile, { global: { plugins: [pinia, router] } })
    await flushPromises()

    const historial = wrapper.get('section.historial')
    expect(historial.get('h2').text()).toBe('Tu historial')
    expect(historial.findAll('[role="tab"]')).toHaveLength(2)
    expect(api.get).toHaveBeenCalledWith('/usuarios/me/resenas')
    expect(api.get).toHaveBeenCalledWith('/usuarios/me/propuestas')
  })
})
