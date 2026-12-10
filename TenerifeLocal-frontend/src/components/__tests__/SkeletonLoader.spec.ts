import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SkeletonLoader from '../SkeletonLoader.vue'

describe('SkeletonLoader', () => {
  it('anuncia la carga y muestra tres tarjetas por defecto', () => {
    const wrapper = mount(SkeletonLoader, { props: { label: 'Cargando lugares' } })

    expect(wrapper.get('[role="status"]').attributes('aria-live')).toBe('polite')
    expect(wrapper.get('.sr-only').text()).toBe('Cargando lugares')
    expect(wrapper.get('.skeleton-loader').classes()).toContain('skeleton-loader--cards')
    expect(wrapper.findAll('.sk-grid .sk-card')).toHaveLength(3)
  })

  it('respeta la variante y la cantidad solicitadas', () => {
    const wrapper = mount(SkeletonLoader, {
      props: { label: 'Cargando rutas', variant: 'list', count: 2 },
    })

    expect(wrapper.get('.skeleton-loader').classes()).toContain('skeleton-loader--list')
    expect(wrapper.findAll('.sk-list-item')).toHaveLength(2)
  })

  it('usa la estructura de detalle sin repetir tarjetas según count', () => {
    const wrapper = mount(SkeletonLoader, {
      props: { label: 'Cargando detalle', variant: 'detail', count: 4 },
    })

    expect(wrapper.find('.sk-detail').exists()).toBe(true)
    expect(wrapper.findAll('.sk-detail-grid .sk-card')).toHaveLength(2)
    expect(wrapper.find('.sk-grid').exists()).toBe(false)
  })
})
