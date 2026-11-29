import { nextTick } from 'vue'
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CuestionarioGustos from '@/components/CuestionarioGustos.vue'
import type { PerfilViajero } from '@/stores/usuario'

describe('CuestionarioGustos.vue (SCRUM-124)', () => {
  it('permite seleccionar múltiples opciones en entorno (Playa y Montaña) y ocio a la vez', async () => {
    const wrapper = mount(CuestionarioGustos, {
      props: {
        modelValue: { gustos: [] },
      },
    })

    expect(wrapper.text()).toContain('Parques acuáticos y ocio')

    await wrapper.find('input[type="checkbox"][value="Playa"]').setValue(true)
    await wrapper.find('input[type="checkbox"][value="Montaña"]').setValue(true)
    await wrapper.find('input[type="checkbox"][value="Ocio Temático"]').setValue(true)
    await wrapper.find('input[type="checkbox"][value="Monumentos y Naturaleza"]').setValue(true)

    const emisiones = wrapper.emitted('update:modelValue')!
    expect(emisiones).toBeTruthy()

    const ultimoPerfil = emisiones[emisiones.length - 1]![0] as PerfilViajero
    expect(ultimoPerfil.gustos).toEqual(
      expect.arrayContaining([
        'Playa',
        'Montaña',
        'Ocio Temático',
        'Monumentos y Naturaleza',
      ]),
    )
  })

  it('incluye las nuevas opciones de compañía (Con amigos / En familia) y muestra la pregunta de hijos', async () => {
    const wrapper = mount(CuestionarioGustos, {
      props: {
        modelValue: { gustos: [] },
      },
    })

    // La pregunta de hijos no aparece hasta elegir compañía
    expect(wrapper.text()).not.toContain('¿Sueles viajar con hijos?')

    await wrapper.find('input[type="radio"][value="Con amigos"]').setValue(true)
    expect(wrapper.text()).toContain('¿Sueles viajar con hijos?')

    await wrapper.find('input[type="radio"][value="Sin Hijos"]').setValue(true)
    await wrapper.find('input[type="radio"][value="medio"]').setValue(true)
    await wrapper.find('input[type="radio"][value="estandar"]').setValue(true)

    const emisiones = wrapper.emitted('update:modelValue')!
    const ultimoPerfil = emisiones[emisiones.length - 1]![0] as PerfilViajero
    expect(ultimoPerfil.gustos).toContain('Con amigos')
    expect(ultimoPerfil.gustos).toContain('Sin Hijos')
    expect(ultimoPerfil.presupuesto).toBe('medio')
    expect(ultimoPerfil.nivelMovilidad).toBe('estandar')
  })

  it('precarga correctamente las selecciones múltiples y la compañía guardadas en modelValue', async () => {
    const wrapper = mount(CuestionarioGustos, {
      props: {
        modelValue: {
          gustos: ['Playa', 'Montaña', 'En familia', 'Con Hijos', 'Gastronomía'],
          presupuesto: 'alto',
          nivelMovilidad: 'alta',
        },
      },
    })

    await nextTick()

    expect(
      (wrapper.find('input[value="Playa"]').element as HTMLInputElement).checked,
    ).toBe(true)
    expect(
      (wrapper.find('input[value="Montaña"]').element as HTMLInputElement).checked,
    ).toBe(true)
    expect(
      (wrapper.find('input[value="En familia"]').element as HTMLInputElement).checked,
    ).toBe(true)
    expect(
      (wrapper.find('input[value="Con Hijos"]').element as HTMLInputElement).checked,
    ).toBe(true)
    expect(
      (wrapper.find('input[value="Gastronomía"]').element as HTMLInputElement).checked,
    ).toBe(true)
  })
})