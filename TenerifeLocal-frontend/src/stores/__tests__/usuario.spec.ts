import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import { useUsuarioStore, type PerfilViajero, type UsuarioAutenticado } from '../usuario'

vi.mock('@/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

const usuario: UsuarioAutenticado = {
  id: 'usuario-1',
  nombre: 'Ana',
  email: 'ana@example.com',
  rol: 'user',
  perfilViajero: {
    gustos: ['Playa', 'Montaña'],
    compania: 'amigos',
    hijos: true,
    presupuesto: 'medio',
    nivelMovilidad: 'estandar',
  },
}

describe('useUsuarioStore', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.mocked(api.get).mockReset()
    vi.mocked(api.post).mockReset()
    vi.mocked(api.put).mockReset()
    setActivePinia(createPinia())
  })

  it('restaura token, usuario y perfil válido desde sessionStorage', () => {
    sessionStorage.setItem('token', 'token-guardado')
    sessionStorage.setItem('usuario', JSON.stringify(usuario))

    const store = useUsuarioStore()

    expect(store.token).toBe('token-guardado')
    expect(store.usuario).toEqual(usuario)
  })

  it('persiste el inicio de sesión y elimina ambos valores al cerrar sesión', () => {
    const store = useUsuarioStore()
    store.iniciarSesion('token-nuevo', usuario)

    expect(store.token).toBe('token-nuevo')
    expect(store.usuario).toEqual(usuario)
    expect(sessionStorage.getItem('token')).toBe('token-nuevo')
    expect(JSON.parse(sessionStorage.getItem('usuario')!)).toEqual(usuario)

    store.cerrarSesion()
    expect(store.token).toBeNull()
    expect(store.usuario).toBeNull()
    expect(sessionStorage.getItem('token')).toBeNull()
    expect(sessionStorage.getItem('usuario')).toBeNull()
  })

  it.each([
    ['rol no admitido', { ...usuario, rol: 'editor' }],
    ['gustos con tipos no válidos', { ...usuario, perfilViajero: { gustos: ['Playa', 2] } }],
    ['compañía no admitida', { ...usuario, perfilViajero: { gustos: [], compania: 'grupo' } }],
    ['presupuesto no admitido', { ...usuario, perfilViajero: { gustos: [], presupuesto: 'gratis' } }],
    [
      'movilidad no admitida',
      { ...usuario, perfilViajero: { gustos: [], nivelMovilidad: 'extrema' } },
    ],
    ['valor de hijos no booleano', { ...usuario, perfilViajero: { gustos: [], hijos: 'sí' } }],
  ])('rechaza datos de sesión inválidos (%s)', (_caso, datos) => {
    sessionStorage.setItem('usuario', JSON.stringify(datos))

    expect(() => useUsuarioStore()).toThrow('Los datos de usuario guardados en la sesión no son válidos.')
  })

  it('propaga errores si el JSON de sesión está corrupto', () => {
    sessionStorage.setItem('usuario', '{usuario')

    expect(() => useUsuarioStore()).toThrow(SyntaxError)
  })

  it('envía los datos de registro y devuelve la respuesta del servidor', async () => {
    const respuesta = { id: 'usuario-2' }
    vi.mocked(api.post).mockResolvedValue({ data: respuesta })
    const datos = {
      nombre: 'Luis',
      email: 'luis@example.com',
      password: 'clave-segura',
      perfilViajero: { gustos: ['Relax'] } satisfies PerfilViajero,
    }

    await expect(useUsuarioStore().registrar(datos)).resolves.toEqual(respuesta)
    expect(api.post).toHaveBeenCalledWith('/auth/signup', datos)
  })

  it('actualiza el perfil y persiste el usuario devuelto por la API', async () => {
    const store = useUsuarioStore()
    store.iniciarSesion('token', usuario)
    const perfilActualizado: PerfilViajero = { gustos: ['Cultura'], presupuesto: 'alto' }
    const actualizado = {
      ...usuario,
      perfilViajero: perfilActualizado,
    }
    vi.mocked(api.put).mockResolvedValue({ data: actualizado })

    await store.actualizarGustos(perfilActualizado)

    expect(api.put).toHaveBeenCalledWith('/auth/perfil/usuario-1', perfilActualizado)
    expect(store.usuario).toEqual(actualizado)
    expect(JSON.parse(sessionStorage.getItem('usuario')!)).toEqual(actualizado)
  })

  it('no intenta actualizar el perfil si no hay sesión activa', async () => {
    await useUsuarioStore().actualizarGustos({ gustos: ['Playa'] })

    expect(api.put).not.toHaveBeenCalled()
  })

  it('registra y vuelve a lanzar errores de las operaciones de cuenta', async () => {
    const error = new Error('Servicio no disponible')
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(api.post).mockRejectedValueOnce(error)
    vi.mocked(api.put).mockRejectedValueOnce(error)
    const store = useUsuarioStore()
    store.iniciarSesion('token', usuario)
    const datosRegistro = { nombre: 'Luis', email: 'luis@example.com', password: 'clave' }

    await expect(store.registrar(datosRegistro)).rejects.toBe(error)
    await expect(store.actualizarGustos({ gustos: ['Cultura'] })).rejects.toBe(error)

    expect(consola).toHaveBeenCalledTimes(2)
    consola.mockRestore()
  })
})
