import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import CuestionarioGustos from '@/components/CuestionarioGustos.vue'
import type { PerfilViajero } from '@/stores/usuario'

describe('CuestionarioGustos.vue (SCRUM-110 / SCRUM-124)', () => {
  it('permite seleccionar múltiples categorías de la taxonomía cerrada sin mezclar compañía ni hijos', async () => {
    const wrapper = mount(CuestionarioGustos, {
      props: { modelValue: { gustos: [] } },
    })

    expect(wrapper.text()).toContain('Parques acuáticos y ocio')

    await wrapper.find('input[type="checkbox"][value="Playa"]').setValue(true)
    await wrapper.find('input[type="checkbox"][value="Montaña"]').setValue(true)
    await wrapper.find('input[type="checkbox"][value="Ocio Temático"]').setValue(true)
    await wrapper.find('input[type="checkbox"][value="Monumentos y Naturaleza"]').setValue(true)

    const emisiones = wrapper.emitted('update:modelValue')!
    const ultimoPerfil = emisiones[emisiones.length - 1]![0] as PerfilViajero
    expect(ultimoPerfil.gustos).toEqual(
      expect.arrayContaining(['Playa', 'Montaña', 'Ocio Temático', 'Monumentos y Naturaleza']),
    )
  })

  it('guarda compania e hijos como campos propios fuera del array gustos', async () => {
    const wrapper = mount(CuestionarioGustos, {
      props: { modelValue: { gustos: [] } },
    })

    expect(wrapper.text()).not.toContain('¿Sueles viajar con hijos?')

    await wrapper.find('input[type="radio"][value="amigos"]').setValue(true)
    expect(wrapper.text()).toContain('¿Sueles viajar con hijos?')

    await wrapper.find('input[type="radio"][value="false"]').setValue(true)
    await wrapper.find('input[type="radio"][value="medio"]').setValue(true)
    await wrapper.find('input[type="radio"][value="estandar"]').setValue(true)

    const emisiones = wrapper.emitted('update:modelValue')!
    const ultimoPerfil = emisiones[emisiones.length - 1]![0] as PerfilViajero
    expect(ultimoPerfil.gustos).toEqual([])
    expect(ultimoPerfil.compania).toBe('amigos')
    expect(ultimoPerfil.hijos).toBe(false)
    expect(ultimoPerfil.presupuesto).toBe('medio')
    expect(ultimoPerfil.nivelMovilidad).toBe('estandar')
  })

  it('precarga correctamente gustos, compania e hijos guardados en modelValue', async () => {
    const wrapper = mount(CuestionarioGustos, {
      props: {
        modelValue: {
          gustos: ['Playa', 'Montaña', 'Gastronomía'],
          compania: 'familia',
          hijos: true,
          presupuesto: 'alto',
          nivelMovilidad: 'alta',
        },
      },
    })

    await nextTick()

    expect((wrapper.find('input[value="Playa"]').element as HTMLInputElement).checked).toBe(true)
    expect((wrapper.find('input[value="Montaña"]').element as HTMLInputElement).checked).toBe(true)
    expect((wrapper.find('input[value="Gastronomía"]').element as HTMLInputElement).checked).toBe(true)
    expect((wrapper.find('input[value="familia"]').element as HTMLInputElement).checked).toBe(true)
    expect((wrapper.find('input[value="true"]').element as HTMLInputElement).checked).toBe(true)
  })
})