import type { AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { useRutasStore, type Ruta } from '../rutas'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

const ruta: Ruta = {
  _id: 'ruta-123',
  usuario: 'usuario-1',
  titulo: 'Ruta por Tenerife',
  fechaInicio: '2026-12-07T12:00:00.000Z',
  fechaFin: '2026-12-07T12:00:00.000Z',
  gustosAplicados: ['Playa'],
  dias: [],
}

function respuesta<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

describe('useRutasStore', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  beforeEach(() => {
    vi.resetAllMocks()
    setActivePinia(createPinia())
  })

  it('carga las rutas guardadas del usuario', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta([ruta]))
    const store = useRutasStore()

    await store.obtenerRutas()

    expect(api.get).toHaveBeenCalledWith('/rutas')
    expect(store.rutas).toEqual([ruta])
    expect(store.error).toBeNull()
  })

  it('genera una ruta y la añade al estado local', async () => {
    vi.mocked(api.post).mockResolvedValue(respuesta(ruta))
    const store = useRutasStore()
    const datos = {
      fechaInicio: '2026-12-07',
      fechaFin: '2026-12-07',
      titulo: 'Ruta por Tenerife',
    }

    await expect(store.generarRuta(datos)).resolves.toEqual(ruta)

    expect(api.post).toHaveBeenCalledWith('/rutas/generar', datos)
    expect(store.rutaActual).toEqual(ruta)
    expect(store.rutas).toEqual([ruta])
  })

  it('elimina la ruta del servidor y del estado local', async () => {
    vi.mocked(api.delete).mockResolvedValue(respuesta({ message: 'Ruta eliminada' }))
    const store = useRutasStore()
    store.rutas = [ruta]
    store.rutaActual = ruta

    await store.eliminarRuta(ruta._id)

    expect(api.delete).toHaveBeenCalledWith('/rutas/ruta-123')
    expect(store.rutas).toEqual([])
    expect(store.rutaActual).toBeNull()
  })
})
