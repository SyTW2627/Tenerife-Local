import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useResenasStore } from '../resenas'

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))

vi.mock('@/api', () => ({ default: { get, post } }))

describe('useResenasStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    get.mockReset()
    post.mockReset()
  })

  it('carga reseñas por tipo e id y actualiza el estado de carga', async () => {
    const resenas = [{ _id: 'r1', puntuacion: 5, comentario: 'Muy bien' }]
    get.mockResolvedValue({ data: resenas })
    const store = useResenasStore()

    await store.cargarResenas('Lugar', 'teide')

    expect(get).toHaveBeenCalledWith('/resenas/Lugar/teide')
    expect(store.porReferencia['Lugar:teide']).toEqual(resenas)
    expect(store.cargando['Lugar:teide']).toBe(false)
    expect(store.errores['Lugar:teide']).toBeNull()
  })

  it('registra el error de carga y siempre finaliza el estado de carga', async () => {
    get.mockRejectedValue(new Error('Sin conexión'))
    const store = useResenasStore()

    await store.cargarResenas('Evento', 'fiesta')

    expect(store.errores['Evento:fiesta']).toBe('Sin conexión')
    expect(store.cargando['Evento:fiesta']).toBe(false)
  })

  it('publica una reseña al principio de la lista correspondiente', async () => {
    const anterior = { _id: 'r1', puntuacion: 3, comentario: 'Normal' }
    const nueva = { _id: 'r2', puntuacion: 5, comentario: 'Excelente' }
    post.mockResolvedValue({ data: nueva })
    const store = useResenasStore()
    store.porReferencia['Lugar:teide'] = [anterior]

    const publicada = await store.publicarResena({
      usuario: 'u1',
      referenciaId: 'teide',
      tipoReferencia: 'Lugar',
      puntuacion: 5,
      comentario: 'Excelente',
    })

    expect(publicada).toBe(true)
    expect(post).toHaveBeenCalledWith('/resenas', {
      usuario: 'u1',
      referenciaId: 'teide',
      tipoReferencia: 'Lugar',
      puntuacion: 5,
      comentario: 'Excelente',
    })
    expect(store.porReferencia['Lugar:teide']).toEqual([nueva, anterior])
  })

  it('devuelve false y conserva el error cuando falla la publicación', async () => {
    post.mockRejectedValue(new Error('No autorizado'))
    const store = useResenasStore()

    const publicada = await store.publicarResena({
      usuario: 'u1',
      referenciaId: 'teide',
      tipoReferencia: 'Lugar',
      puntuacion: 4,
      comentario: 'Bonito',
    })

    expect(publicada).toBe(false)
    expect(store.errores['Lugar:teide']).toBe('No autorizado')
    expect(store.porReferencia['Lugar:teide']).toBeUndefined()
  })
})
