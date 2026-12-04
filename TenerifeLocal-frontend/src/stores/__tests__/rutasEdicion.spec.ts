import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { reiniciarDeteccionEndpointEdicion, useRutasStore, type DiaRuta, type Ruta } from '../rutas'

vi.mock('@/api', () => ({
  default: { get: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const dia = (titulos: string[]): DiaRuta => ({
  diaNumero: 1,
  fecha: '2026-12-07T00:00:00.000Z',
  actividades: titulos.map((titulo) => ({
    titulo,
    tipo: 'lugar',
    horaInicio: '10:00',
    horaFin: '11:00',
  })),
})

const ruta: Ruta = {
  _id: 'ruta-1',
  usuario: 'u1',
  titulo: 'Ruta',
  fechaInicio: '2026-12-07T00:00:00.000Z',
  fechaFin: '2026-12-07T00:00:00.000Z',
  gustosAplicados: [],
  dias: [dia(['A', 'B'])],
}

const CLAVE = 'tenerifelocal:rutas-editadas:v1:ruta-1'

function errorHttp(status: number, message = 'Error') {
  return new AxiosError(message, String(status), undefined, undefined, {
    status,
    data: { message },
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse)
}

describe('useRutasStore · edición del itinerario', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
    reiniciarDeteccionEndpointEdicion()
    setActivePinia(createPinia())
  })

  it('guarda en el backend con PATCH cuando el endpoint existe', async () => {
    const nuevos = [dia(['B', 'A'])]
    vi.mocked(api.patch).mockResolvedValue({ data: { ...ruta, dias: nuevos } })
    const store = useRutasStore()
    store.rutaActual = ruta
    store.rutas = [ruta]

    await store.guardarItinerario('ruta-1', nuevos)

    expect(api.patch).toHaveBeenCalledWith('/rutas/ruta-1', { dias: nuevos })
    expect(store.rutaActual!.dias).toEqual(nuevos)
    expect(store.rutas[0]!.dias).toEqual(nuevos)
    expect(store.edicionLocal).toBe(false)
    expect(localStorage.getItem(CLAVE)).toBeNull()
  })

  it('si el backend no permite editar, guarda en local y lo aplica al volver a cargar', async () => {
    vi.mocked(api.patch).mockRejectedValue(errorHttp(404, 'Not found'))
    const store = useRutasStore()
    store.rutaActual = ruta
    const nuevos = [dia(['B'])]

    await store.guardarItinerario('ruta-1', nuevos)
    expect(store.edicionLocal).toBe(true)
    expect(store.rutaActual!.dias).toEqual(nuevos)
    expect(JSON.parse(localStorage.getItem(CLAVE)!).dias).toEqual(nuevos)

    // No vuelve a llamar a un endpoint que ya sabemos que no existe
    await store.guardarItinerario('ruta-1', [dia(['A'])])
    expect(api.patch).toHaveBeenCalledTimes(1)

    vi.mocked(api.get).mockResolvedValue({ data: ruta })
    await store.obtenerRuta('ruta-1')
    expect(store.rutaActual!.dias).toEqual([dia(['A'])])
    expect(store.edicionLocal).toBe(true)

    vi.mocked(api.get).mockResolvedValue({ data: [ruta] })
    await store.obtenerRutas()
    expect(store.rutas[0]!.dias).toEqual([dia(['A'])])
  })

  it('con otros errores no guarda nada y lanza el mensaje del backend', async () => {
    vi.mocked(api.patch).mockRejectedValue(errorHttp(403, 'No tienes permiso'))
    const store = useRutasStore()
    store.rutaActual = ruta

    await expect(store.guardarItinerario('ruta-1', [dia([])])).rejects.toThrow('No tienes permiso')
    expect(store.rutaActual!.dias).toEqual(ruta.dias)
    expect(localStorage.getItem(CLAVE)).toBeNull()
    expect(store.guardando).toBe(false)
  })

  it('restaurar el original o borrar la ruta elimina la copia local', async () => {
    localStorage.setItem(CLAVE, JSON.stringify({ dias: [dia(['X'])], editadaEn: 'hoy' }))
    vi.mocked(api.get).mockResolvedValue({ data: ruta })
    const store = useRutasStore()

    await store.descartarEdicionLocal('ruta-1')
    expect(store.rutaActual!.dias).toEqual(ruta.dias)
    expect(store.edicionLocal).toBe(false)

    localStorage.setItem(CLAVE, JSON.stringify({ dias: [dia(['X'])], editadaEn: 'hoy' }))
    vi.mocked(api.delete).mockResolvedValue({ data: {} })
    await store.eliminarRuta('ruta-1')
    expect(localStorage.getItem(CLAVE)).toBeNull()
  })

  it('ignora copias locales corruptas', async () => {
    localStorage.setItem(CLAVE, '{no es json')
    vi.mocked(api.get).mockResolvedValue({ data: ruta })
    const store = useRutasStore()
    await store.obtenerRuta('ruta-1')
    expect(store.rutaActual!.dias).toEqual(ruta.dias)
    expect(store.edicionLocal).toBe(false)
  })
})
