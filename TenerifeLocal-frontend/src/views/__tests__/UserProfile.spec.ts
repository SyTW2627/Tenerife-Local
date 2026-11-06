import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import UserProfile from '../UserProfile.vue'

describe('UserProfile', () => {
  it('renders the local user data and traveler preferences', () => {
    const wrapper = mount(UserProfile)

    expect(wrapper.get('h1').text()).toBe('Mi perfil')
    expect(wrapper.text()).toContain('Lucía Hernández')
    expect(wrapper.text()).toContain('lucia.hernandez@email.com')
    expect(wrapper.text()).toContain('Naturaleza y senderismo')
    expect(wrapper.text()).toContain('Gastronomía local y cultura')
    expect(wrapper.text()).toContain('Medio')
    expect(wrapper.text()).toContain('Estándar')
    expect(wrapper.findAll('.traveler-card')).toHaveLength(2)
  })
})
