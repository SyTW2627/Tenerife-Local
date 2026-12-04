import { computed, ref, watch, type Ref } from 'vue'

/** Distancia horizontal mínima (px) para considerar un gesto como deslizamiento */
const UMBRAL_SWIPE = 40

export type DireccionPasarela = 'siguiente' | 'anterior'

/**
 * Lógica compartida de las pasarelas: índice circular, dirección del cambio
 * (para animar hacia el lado correcto), teclado (flechas, Inicio, Fin) y
 * deslizamiento táctil.
 */
export function usePasarela(total: Ref<number>) {
  const indiceActual = ref(0)
  const direccion = ref<DireccionPasarela>('siguiente')

  // Si cambia el número de elementos (recarga), el índice nunca queda fuera de rango
  watch(total, (nuevoTotal) => {
    if (indiceActual.value >= nuevoTotal) indiceActual.value = 0
  })

  const posicion = computed(() => ({
    actual: String(indiceActual.value + 1).padStart(2, '0'),
    total: String(total.value).padStart(2, '0'),
  }))

  function irA(indice: number) {
    const n = total.value
    if (n === 0) return
    const destino = ((indice % n) + n) % n
    if (destino === indiceActual.value) return
    direccion.value = destino > indiceActual.value ? 'siguiente' : 'anterior'
    indiceActual.value = destino
  }

  function siguiente() {
    if (total.value < 2) return
    direccion.value = 'siguiente'
    indiceActual.value = (indiceActual.value + 1) % total.value
  }

  function anterior() {
    if (total.value < 2) return
    direccion.value = 'anterior'
    indiceActual.value = (indiceActual.value - 1 + total.value) % total.value
  }

  function alPulsarTecla(evento: KeyboardEvent) {
    const objetivo = evento.target as HTMLElement | null
    if (objetivo?.closest('input, textarea, select, [contenteditable="true"]')) return

    const acciones: Record<string, () => void> = {
      ArrowRight: siguiente,
      ArrowLeft: anterior,
      Home: () => irA(0),
      End: () => irA(total.value - 1),
    }
    const accion = acciones[evento.key]
    if (!accion || total.value < 2) return
    evento.preventDefault()
    accion()
  }

  let inicioX: number | null = null
  let inicioY = 0

  function alEmpezarGesto(evento: PointerEvent) {
    // El ratón ya tiene flechas e indicadores; el gesto es para pantallas táctiles
    if (evento.pointerType === 'mouse') return
    inicioX = evento.clientX
    inicioY = evento.clientY
  }

  function alTerminarGesto(evento: PointerEvent) {
    if (inicioX === null) return
    const dx = evento.clientX - inicioX
    const dy = evento.clientY - inicioY
    inicioX = null
    // Solo gestos claramente horizontales, para no interferir con el scroll vertical
    if (Math.abs(dx) < UMBRAL_SWIPE || Math.abs(dx) < Math.abs(dy)) return
    if (dx < 0) siguiente()
    else anterior()
  }

  function cancelarGesto() {
    inicioX = null
  }

  return {
    indiceActual,
    direccion,
    posicion,
    irA,
    siguiente,
    anterior,
    alPulsarTecla,
    gestos: {
      onPointerdown: alEmpezarGesto,
      onPointerup: alTerminarGesto,
      onPointercancel: cancelarGesto,
    },
  }
}
