import { ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { usePasarela } from '../usePasarela'

function tecla(key: string, target: EventTarget = document.body) {
  const evento = new KeyboardEvent('keydown', { key, cancelable: true })
  Object.defineProperty(evento, 'target', { value: target })
  return evento
}

function gesto(tipo: string, clientX: number, clientY = 0, pointerType = 'touch') {
  return { type: tipo, clientX, clientY, pointerType } as PointerEvent
}

describe('usePasarela', () => {
  it('avanza y retrocede de forma circular recordando la dirección', () => {
    const p = usePasarela(ref(3))
    expect(p.posicion.value).toEqual({ actual: '01', total: '03' })

    p.anterior()
    expect(p.indiceActual.value).toBe(2)
    expect(p.direccion.value).toBe('anterior')

    p.siguiente()
    expect(p.indiceActual.value).toBe(0)
    expect(p.direccion.value).toBe('siguiente')
  })

  it('irA calcula la dirección y no hace nada si ya está en ese elemento', () => {
    const p = usePasarela(ref(4))
    p.irA(3)
    expect(p.indiceActual.value).toBe(3)
    expect(p.direccion.value).toBe('siguiente')
    p.irA(1)
    expect(p.direccion.value).toBe('anterior')
    p.irA(1)
    expect(p.indiceActual.value).toBe(1)
  })

  it('responde a flechas, Inicio y Fin y evita el desplazamiento de la página', () => {
    const p = usePasarela(ref(3))
    const derecha = tecla('ArrowRight')
    p.alPulsarTecla(derecha)
    expect(p.indiceActual.value).toBe(1)
    expect(derecha.defaultPrevented).toBe(true)

    p.alPulsarTecla(tecla('End'))
    expect(p.indiceActual.value).toBe(2)
    p.alPulsarTecla(tecla('Home'))
    expect(p.indiceActual.value).toBe(0)
    p.alPulsarTecla(tecla('ArrowLeft'))
    expect(p.indiceActual.value).toBe(2)

    const otra = tecla('Enter')
    p.alPulsarTecla(otra)
    expect(otra.defaultPrevented).toBe(false)
  })

  it('ignora el teclado dentro de campos de texto y con un solo elemento', () => {
    const p = usePasarela(ref(3))
    p.alPulsarTecla(tecla('ArrowRight', document.createElement('input')))
    expect(p.indiceActual.value).toBe(0)

    const unico = usePasarela(ref(1))
    const evento = tecla('ArrowRight')
    unico.alPulsarTecla(evento)
    expect(unico.indiceActual.value).toBe(0)
    expect(evento.defaultPrevented).toBe(false)
  })

  it('cambia de elemento con un deslizamiento táctil horizontal', () => {
    const p = usePasarela(ref(3))
    p.gestos.onPointerdown(gesto('pointerdown', 200))
    p.gestos.onPointerup(gesto('pointerup', 100, 10))
    expect(p.indiceActual.value).toBe(1)

    p.gestos.onPointerdown(gesto('pointerdown', 100))
    p.gestos.onPointerup(gesto('pointerup', 220, 5))
    expect(p.indiceActual.value).toBe(0)
  })

  it('ignora gestos cortos, verticales, cancelados o hechos con ratón', () => {
    const p = usePasarela(ref(3))
    p.gestos.onPointerdown(gesto('pointerdown', 200))
    p.gestos.onPointerup(gesto('pointerup', 180))
    p.gestos.onPointerdown(gesto('pointerdown', 200, 0))
    p.gestos.onPointerup(gesto('pointerup', 120, 200))
    p.gestos.onPointerdown(gesto('pointerdown', 200))
    p.gestos.onPointercancel()
    p.gestos.onPointerup(gesto('pointerup', 50))
    p.gestos.onPointerdown(gesto('pointerdown', 200, 0, 'mouse'))
    p.gestos.onPointerup(gesto('pointerup', 50, 0, 'mouse'))
    expect(p.indiceActual.value).toBe(0)
  })

  it('reinicia el índice si el total disminuye por debajo de la posición actual', async () => {
    const total = ref(3)
    const p = usePasarela(total)
    p.irA(2)
    total.value = 2
    await Promise.resolve()
    expect(p.indiceActual.value).toBe(0)
  })
})
