import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SelectorImagen from '../SelectorImagen.vue'

enableAutoUnmount(afterEach)

const crearUrl = vi.fn((archivo: File) => `blob:${archivo.name}`)
const revocarUrl = vi.fn()

class ImagenFalsa {
  private fuente = ''
  onload: (() => void) | null = null
  onerror: (() => void) | null = null

  get naturalWidth() {
    return this.fuente.endsWith('horizontal.jpg') ? 1200 : 800
  }

  get naturalHeight() {
    return this.fuente.endsWith('horizontal.jpg') ? 800 : 1200
  }

  set src(url: string) {
    this.fuente = url
    this.onload?.()
  }
}

function cargarArchivos(wrapper: ReturnType<typeof mount>, archivos: File[]) {
  const input = wrapper.get('input[type="file"]')
  Object.defineProperty(input.element, 'files', { configurable: true, value: archivos })
  return input.trigger('change')
}

describe('SelectorImagen', () => {
  beforeEach(() => {
    crearUrl.mockClear()
    revocarUrl.mockClear()
    vi.stubGlobal('URL', { createObjectURL: crearUrl, revokeObjectURL: revocarUrl })
    vi.stubGlobal('Image', ImagenFalsa)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('muestra la etiqueta y las restricciones del selector', () => {
    const wrapper = mount(SelectorImagen, {
      props: { modelValue: [], label: 'Fotos del lugar', max: 3 },
    })

    expect(wrapper.get('.selector-label').text()).toBe('Fotos del lugar')
    expect(wrapper.get('.contador').text()).toBe('0 / 3')
    expect(wrapper.get('input[type="file"]').attributes('accept')).toBe(
      'image/jpeg,image/png,image/webp',
    )
    expect(wrapper.get('input[type="file"]').attributes('multiple')).toBeDefined()
  })

  it('rechaza formatos no admitidos y anuncia el motivo', async () => {
    const wrapper = mount(SelectorImagen, { props: { modelValue: [] } })
    await cargarArchivos(wrapper, [new File(['texto'], 'nota.txt', { type: 'text/plain' })])
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('formato no admitido')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(crearUrl).not.toHaveBeenCalled()
  })

  it('previsualiza imágenes válidas, permite marcar portada y quitar una foto', async () => {
    const wrapper = mount(SelectorImagen, {
      props: { modelValue: [], max: 2 },
    })
    const horizontal = new File(['img'], 'horizontal.jpg', { type: 'image/jpeg' })
    const vertical = new File(['img'], 'vertical.png', { type: 'image/png' })

    await cargarArchivos(wrapper, [horizontal, vertical])
    await flushPromises()

    expect(wrapper.get('.contador').text()).toBe('2 / 2')
    expect(wrapper.find('.drop-box').exists()).toBe(false)
    expect(wrapper.findAll('.preview-card')).toHaveLength(2)
    expect(wrapper.find('.aviso-vertical').exists()).toBe(false)
    expect(wrapper.find('.preview-card .badge-portada').exists()).toBe(true)

    await wrapper.get('.preview-card:nth-child(2) .preview-actions .btn-link').trigger('click')
    expect(wrapper.find('.aviso-vertical').exists()).toBe(true)
    const trasCambiarPortada = wrapper.emitted('update:modelValue')!
    expect(trasCambiarPortada[trasCambiarPortada.length - 1]?.[0]).toEqual([vertical, horizontal])

    await wrapper.get('.preview-card:first-child .btn-quitar').trigger('click')
    expect(wrapper.get('.contador').text()).toBe('1 / 2')
    expect(wrapper.find('.aviso-vertical').exists()).toBe(false)
    expect(revocarUrl).toHaveBeenCalledWith('blob:vertical.png')
    const trasQuitarFoto = wrapper.emitted('update:modelValue')!
    expect(trasQuitarFoto[trasQuitarFoto.length - 1]?.[0]).toEqual([horizontal])
  })
})
