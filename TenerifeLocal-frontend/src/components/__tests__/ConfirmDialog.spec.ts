import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import ConfirmDialog from '../ConfirmDialog.vue'

function montar(props: Record<string, unknown> = {}) {
  return mount(ConfirmDialog, {
    props: { open: true, title: '¿Eliminar esta ruta?', ...props },
    slots: { default: '<p>Esta acción no se puede deshacer.</p>' },
    attachTo: document.body,
  })
}

describe('ConfirmDialog', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.body.style.overflow = ''
  })

  it('no renderiza nada mientras está cerrado', () => {
    const wrapper = montar({ open: false })
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('es un diálogo modal etiquetado y enfoca la opción segura al abrirse', async () => {
    const wrapper = montar()
    await nextTick()

    const dialogo = wrapper.get('[role="alertdialog"]')
    expect(dialogo.attributes('aria-modal')).toBe('true')
    const titulo = wrapper.get(`#${dialogo.attributes('aria-labelledby')}`)
    expect(titulo.text()).toBe('¿Eliminar esta ruta?')
    expect(wrapper.get(`#${dialogo.attributes('aria-describedby')}`).text()).toContain(
      'no se puede deshacer',
    )
    expect(document.activeElement).toBe(wrapper.get('.dialog-cancel').element)
    expect(wrapper.get('.dialog-cancel').text()).toBe('Cancelar')
    expect(wrapper.get('.dialog-confirm').text()).toBe('Eliminar')
    expect(document.body.style.overflow).toBe('hidden')
    wrapper.unmount()
  })

  it('emite confirm y cancel desde los botones, Escape y el fondo', async () => {
    const wrapper = montar()
    await nextTick()

    await wrapper.get('.dialog-confirm').trigger('click')
    await wrapper.get('.dialog-cancel').trigger('click')
    await wrapper.get('[role="alertdialog"]').trigger('keydown', { key: 'Escape' })
    await wrapper.get('.dialog-backdrop').trigger('click')

    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('cancel')).toHaveLength(3)
    wrapper.unmount()
  })

  it('atrapa el foco con Tab dentro del diálogo', async () => {
    const wrapper = montar()
    await nextTick()
    const cancelar = wrapper.get('.dialog-cancel').element as HTMLElement
    const confirmar = wrapper.get('.dialog-confirm').element as HTMLElement

    confirmar.focus()
    await wrapper.get('[role="alertdialog"]').trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(cancelar)

    await wrapper.get('[role="alertdialog"]').trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(confirmar)
    wrapper.unmount()
  })

  it('bloquea los botones y no se cierra mientras está ocupado', async () => {
    const wrapper = montar({ busy: true })
    await nextTick()

    expect(wrapper.get('.dialog-confirm').text()).toBe('Eliminando...')
    expect(wrapper.get('.dialog-confirm').attributes('disabled')).toBeDefined()
    await wrapper.get('[role="alertdialog"]').trigger('keydown', { key: 'Escape' })
    await wrapper.get('.dialog-backdrop').trigger('click')
    expect(wrapper.emitted('cancel')).toBeUndefined()
    wrapper.unmount()
  })

  it('devuelve el foco al elemento que lo abrió y restaura el scroll al cerrarse', async () => {
    const disparador = document.createElement('button')
    document.body.appendChild(disparador)
    disparador.focus()

    const wrapper = mount(ConfirmDialog, {
      props: { open: false, title: 'Confirmar' },
      attachTo: document.body,
    })
    await wrapper.setProps({ open: true })
    await nextTick()
    expect(document.activeElement).toBe(wrapper.get('.dialog-cancel').element)

    await wrapper.setProps({ open: false })
    expect(document.activeElement).toBe(disparador)
    expect(document.body.style.overflow).toBe('')
    wrapper.unmount()
  })
})
