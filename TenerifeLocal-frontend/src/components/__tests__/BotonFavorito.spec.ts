import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { useFavoritosStore, type NuevoFavorito } from '@/stores/favoritos'
import BotonFavorito from '../BotonFavorito.vue'

const item: NuevoFavorito = { tipo: 'lugar', id: 'teide', titulo: 'Teide' }

describe('BotonFavorito', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('es un interruptor accesible que guarda y quita el elemento', async () => {
    const wrapper = mount(BotonFavorito, { props: { item } })
    const boton = wrapper.get('button')

    expect(boton.attributes('aria-pressed')).toBe('false')
    expect(boton.attributes('aria-label')).toBe('Guardar «Teide» para después')

    await boton.trigger('click')
    expect(boton.attributes('aria-pressed')).toBe('true')
    expect(boton.classes()).toContain('guardado')
    expect(useFavoritosStore().esFavorito('lugar', 'teide')).toBe(true)
    expect(wrapper.emitted('cambio')).toEqual([[true]])

    await boton.trigger('click')
    expect(boton.attributes('aria-pressed')).toBe('false')
    expect(useFavoritosStore().total).toBe(0)
    expect(wrapper.emitted('cambio')![1]).toEqual([false])
  })

  it('en la variante completa muestra el estado sin cambiar de ancho', async () => {
    const wrapper = mount(BotonFavorito, { props: { item, variante: 'completo' } })
    const visibles = () => wrapper.findAll('.textos > span:not(.oculto)').map((span) => span.text())

    expect(wrapper.get('button').attributes('aria-label')).toBeUndefined()
    expect(visibles()).toEqual(['Guardar para después'])
    // Ambos textos siguen en el DOM (misma celda de rejilla) para reservar el ancho
    expect(wrapper.findAll('.textos > span')).toHaveLength(2)

    await wrapper.get('button').trigger('click')
    expect(visibles()).toEqual(['Guardado'])
    expect(wrapper.get('.textos .oculto').attributes('aria-hidden')).toBe('true')
  })

  it('refleja el estado compartido entre varios botones del mismo elemento', async () => {
    const a = mount(BotonFavorito, { props: { item } })
    const b = mount(BotonFavorito, { props: { item, variante: 'completo' } })

    await a.get('button').trigger('click')
    expect(b.get('button').attributes('aria-pressed')).toBe('true')
  })

  it('no propaga el clic a la tarjeta que lo contiene', async () => {
    let clicsTarjeta = 0
    const Tarjeta = defineComponent(
      () => () => h('div', { onClick: () => (clicsTarjeta += 1) }, [h(BotonFavorito, { item })]),
    )
    const wrapper = mount(Tarjeta)
    await wrapper.get('button').trigger('click')

    expect(clicsTarjeta).toBe(0)
    expect(useFavoritosStore().total).toBe(1)
  })
})
