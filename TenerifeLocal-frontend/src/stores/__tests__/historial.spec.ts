import { AxiosError, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { useHistorialStore } from '@/stores/historial'
import { useUsuarioStore } from '@/stores/usuario'

vi.mock('@/api', () => ({ default: { get: vi.fn() } }))

const USUARIO = 'user-1'

function error(status: number, message?: string) {
  return new AxiosError('Error', String(status), undefined, undefined, {
    status,
    data: message ? { message } : {},
  } as AxiosResponse)
}

function rutasApi(respuestas: Record<string, unknown>) {
  vi.mocked(api.get).mockImplementation((url: string) => {
    if (!(url in respuestas)) return Promise.reject(error(404))
    const valor = respuestas[url]
    return valor instanceof Error ? Promise.reject(valor) : Promise.resolve({ data: valor })
  })
}

describe('useHistorialStore', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.mocked(api.get).mockReset()
    setActivePinia(createPinia())
    useUsuarioStore().iniciarSesion('token', {
      id: USUARIO,
      nombre: 'Ana',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })
  })

  it('usa los endpoints del contrato y ordena por fecha más reciente', async () => {
    rutasApi({
      '/usuarios/me/resenas': [
        {
          _id: 'r1',
          tipoReferencia: 'Lugar',
          referenciaId: 'l1',
          referencia: { _id: 'l1', nombre: 'Teide' },
          puntuacion: 5,
          comentario: 'Espectacular',
          createdAt: '2026-01-01T10:00:00.000Z',
        },
        {
          _id: 'r2',
          tipoReferencia: 'Evento',
          referenciaId: { _id: 'e1' },
          referencia: { _id: 'e1', titulo: 'Carnaval' },
          puntuacion: 3.6,
          comentario: 'Bien',
          createdAt: '2026-03-01T10:00:00.000Z',
        },
        { _id: 'invalida', tipoReferencia: 'Otro', referenciaId: 'x', puntuacion: 4 },
      ],
      '/usuarios/me/propuestas': {
        lugares: [{ _id: 'l9', nombre: 'Charco', estado: 'pendiente', zona: 'Norte' }],
        eventos: [
          {
            _id: 'e9',
            titulo: 'Feria',
            estado: 'rechazado',
            fechaInicio: '2026-05-01T00:00:00.000Z',
            createdAt: '2026-02-01T00:00:00.000Z',
          },
        ],
      },
    })
    const historial = useHistorialStore()
    await historial.cargarHistorial()

    expect(historial.modoResenas).toBe('completo')
    expect(historial.resenas.map((r) => [r._id, r.nombreReferencia, r.puntuacion])).toEqual([
      ['r2', 'Carnaval', 4],
      ['r1', 'Teide', 5],
    ])
    expect(historial.modoPropuestas).toBe('completo')
    expect(historial.propuestas.map((p) => [p.nombre, p.tipo, p.estado])).toEqual([
      ['Feria', 'evento', 'rechazado'],
      ['Charco', 'lugar', 'pendiente'],
    ])
    expect(api.get).not.toHaveBeenCalledWith('/lugares')
  })

  it('si el contrato no existe (404) reconstruye el historial con datos públicos', async () => {
    rutasApi({
      '/lugares': [
        { _id: 'l1', nombre: 'Teide', creadoPor: USUARIO, createdAt: '2026-01-02' },
        { _id: 'l2', nombre: 'Anaga', creadoPor: 'otro' },
      ],
      '/eventos': [{ _id: 'e1', titulo: 'Carnaval', creadoPor: { _id: USUARIO } }],
      '/resenas/Lugar/l1': [
        {
          _id: 'r1',
          usuario: { _id: USUARIO, nombre: 'Ana' },
          referenciaId: 'l1',
          tipoReferencia: 'Lugar',
          puntuacion: 4,
          comentario: 'Muy bonito',
        },
        {
          _id: 'r-otro',
          usuario: { _id: 'otro', nombre: 'Luis' },
          referenciaId: 'l1',
          tipoReferencia: 'Lugar',
          puntuacion: 1,
          comentario: 'No',
        },
      ],
      '/resenas/Lugar/l2': [],
      '/resenas/Evento/e1': [
        {
          _id: 'r2',
          usuario: USUARIO,
          referenciaId: 'e1',
          tipoReferencia: 'Evento',
          puntuacion: 5,
          comentario: 'Genial',
        },
      ],
    })
    const historial = useHistorialStore()
    await historial.cargarHistorial()

    expect(historial.modoResenas).toBe('parcial')
    expect(historial.resenas.map((r) => [r._id, r.nombreReferencia]).sort()).toEqual([
      ['r1', 'Teide'],
      ['r2', 'Carnaval'],
    ])
    expect(historial.modoPropuestas).toBe('parcial')
    expect(historial.propuestas.map((p) => [p.nombre, p.estado])).toEqual([
      ['Teide', 'aprobado'],
      ['Carnaval', 'aprobado'],
    ])
    // Los listados públicos se piden una sola vez para ambos respaldos
    expect(vi.mocked(api.get).mock.calls.filter(([url]) => url === '/lugares')).toHaveLength(1)
  })

  it('muestra el mensaje del servidor ante errores que no son 404, sin usar el respaldo', async () => {
    rutasApi({
      '/usuarios/me/resenas': error(500, 'Base de datos no disponible'),
      '/usuarios/me/propuestas': error(401, 'Sesión caducada'),
    })
    const historial = useHistorialStore()
    await historial.cargarHistorial()

    expect(historial.errorResenas).toBe('Base de datos no disponible')
    expect(historial.errorPropuestas).toBe('Sesión caducada')
    expect(api.get).not.toHaveBeenCalledWith('/lugares')
    expect(historial.cargandoResenas).toBe(false)
  })

  it('pide iniciar sesión si no hay usuario', async () => {
    useUsuarioStore().cerrarSesion()
    const historial = useHistorialStore()
    await historial.cargarResenas()

    expect(historial.errorResenas).toBe('Inicia sesión para ver tu historial.')
    expect(api.get).not.toHaveBeenCalled()
  })
})
