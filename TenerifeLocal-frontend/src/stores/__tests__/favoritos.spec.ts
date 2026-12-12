import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import {
  CLAVE_INVITADO,
  PREFIJO_CLAVE,
  favoritoDeEvento,
  favoritoDeLugar,
  useFavoritosStore,
} from '@/stores/favoritos'
import { useUsuarioStore } from '@/stores/usuario'

vi.mock('@/api', () => ({ default: { get: vi.fn() } }))

const teide = favoritoDeLugar({
  _id: 'teide',
  nombre: 'Teide',
  descripcion: 'Volcán',
  etiquetaVisual: 'rojo',
  categorias: ['Montaña', 'Monumentos y Naturaleza', 'Relax', 'Deportes'],
  imagenes: ['', 'https://example.com/teide.jpg'],
  zona: 'Teide',
})

const carnaval = favoritoDeEvento({
  _id: 'carnaval',
  titulo: 'Carnaval',
  tipo: 'festividad',
  fechaInicio: '2027-02-10T00:00:00.000Z',
  fechaFin: '2027-02-14T00:00:00.000Z',
  lugarReferencia: { _id: 'l1', nombre: 'Santa Cruz' },
})

function iniciarSesion(id = 'user-1') {
  useUsuarioStore().iniciarSesion('token', {
    id,
    nombre: 'Ana',
    email: 'ana@example.com',
    rol: 'user',
    perfilViajero: null,
  })
}

function guardadoEnDisco(clave: string) {
  return JSON.parse(localStorage.getItem(clave) ?? '[]') as { id: string }[]
}

describe('useFavoritosStore', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    vi.mocked(api.get).mockReset()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('crea la foto mínima de lugares y eventos', () => {
    expect(teide).toEqual({
      tipo: 'lugar',
      id: 'teide',
      titulo: 'Teide',
      imagen: 'https://example.com/teide.jpg',
      etiquetaVisual: 'rojo',
      categorias: ['Montaña', 'Monumentos y Naturaleza', 'Relax'],
      zona: 'Teide',
    })
    expect(carnaval).toMatchObject({ tipo: 'evento', lugarNombre: 'Santa Cruz' })
  })

  it('guarda la primera imagen válida del evento y la refresca al sincronizar', async () => {
    const conImagen = favoritoDeEvento({
      _id: 'surf',
      titulo: 'Surfest',
      fechaInicio: '2027-02-10T00:00:00.000Z',
      fechaFin: '2027-02-14T00:00:00.000Z',
      imagenes: ['  ', 42, ' /img/eventos/surf-1.jpg '],
    })
    expect(conImagen.imagen).toBe('/img/eventos/surf-1.jpg')
    expect(carnaval.imagen).toBeUndefined()

    // Un favorito antiguo (guardado sin imagen) la recupera del catálogo
    const favoritos = useFavoritosStore()
    favoritos.guardar({ ...carnaval, imagen: undefined })
    vi.mocked(api.get).mockResolvedValue({
      data: [
        {
          _id: 'carnaval',
          titulo: 'Carnaval',
          fechaInicio: '2027-02-10T00:00:00.000Z',
          fechaFin: '2027-02-14T00:00:00.000Z',
          imagenes: ['/img/eventos/carnaval-1.jpg'],
          lugarReferencia: null,
        },
      ],
    })
    await favoritos.sincronizar()
    expect(favoritos.favoritos[0]).toMatchObject({
      imagen: '/img/eventos/carnaval-1.jpg',
      // El lugar sin poblar no borra el nombre que ya conocíamos
      lugarNombre: 'Santa Cruz',
    })
    expect(JSON.parse(localStorage.getItem(CLAVE_INVITADO)!)[0].imagen).toBe(
      '/img/eventos/carnaval-1.jpg',
    )
  })

  it('guarda, consulta, alterna y quita favoritos persistiéndolos como invitado', () => {
    const favoritos = useFavoritosStore()
    favoritos.guardar(teide)
    expect(favoritos.alternar(carnaval)).toBe(true)

    expect(favoritos.esFavorito('lugar', 'teide')).toBe(true)
    expect(favoritos.esFavorito('evento', 'teide')).toBe(false)
    expect(favoritos.total).toBe(2)
    expect(guardadoEnDisco(CLAVE_INVITADO).map((f) => f.id)).toEqual(['carnaval', 'teide'])

    // Guardar dos veces no duplica
    favoritos.guardar(teide)
    expect(favoritos.total).toBe(2)

    expect(favoritos.alternar(carnaval)).toBe(false)
    const quitado = favoritos.quitar('lugar', 'teide')
    expect(quitado?.titulo).toBe('Teide')
    expect(favoritos.total).toBe(0)
    expect(guardadoEnDisco(CLAVE_INVITADO)).toEqual([])

    favoritos.restaurar(quitado!)
    expect(favoritos.favoritos[0]!.guardadoEn).toBe(quitado!.guardadoEn)
  })

  it('separa los favoritos por usuario y fusiona los de invitado al iniciar sesión', async () => {
    localStorage.setItem(
      `${PREFIJO_CLAVE}user-1`,
      JSON.stringify([{ ...teide, guardadoEn: '2026-01-01T00:00:00.000Z' }]),
    )
    const favoritos = useFavoritosStore()
    favoritos.guardar(teide)
    favoritos.guardar(carnaval)
    expect(favoritos.total).toBe(2)

    iniciarSesion('user-1')
    await nextTick()

    // Sin duplicar el Teide que ya tenía la cuenta
    expect(favoritos.favoritos.map((f) => f.id)).toEqual(['teide', 'carnaval'])
    expect(favoritos.favoritos[0]!.guardadoEn).toBe('2026-01-01T00:00:00.000Z')
    expect(localStorage.getItem(CLAVE_INVITADO)).toBeNull()
    expect(guardadoEnDisco(`${PREFIJO_CLAVE}user-1`)).toHaveLength(2)

    // Otro usuario no ve los guardados del anterior
    useUsuarioStore().cerrarSesion()
    iniciarSesion('user-2')
    await nextTick()
    expect(favoritos.total).toBe(0)
  })

  it('ignora datos corruptos en el almacenamiento', () => {
    localStorage.setItem(
      CLAVE_INVITADO,
      JSON.stringify([{ tipo: 'otro', id: 'x', titulo: 'X' }, { ...teide, guardadoEn: 'x' }, 42]),
    )
    expect(useFavoritosStore().favoritos.map((f) => f.id)).toEqual(['teide'])

    setActivePinia(createPinia())
    localStorage.setItem(CLAVE_INVITADO, '{no es json')
    expect(useFavoritosStore().total).toBe(0)
  })

  it('sigue funcionando en memoria y avisa si no se puede escribir en disco', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Cuota excedida', 'QuotaExceededError')
    })
    const favoritos = useFavoritosStore()
    favoritos.guardar(teide)

    expect(favoritos.esFavorito('lugar', 'teide')).toBe(true)
    expect(favoritos.errorPersistencia).toContain('No hemos podido guardar en este dispositivo')
  })

  it('sincroniza la información con el catálogo y marca lo que ya no está disponible', async () => {
    const favoritos = useFavoritosStore()
    favoritos.guardar(teide)
    favoritos.guardar(carnaval)
    vi.mocked(api.get).mockImplementation((url: string) =>
      Promise.resolve({
        data:
          url === '/lugares'
            ? [{ _id: 'teide', nombre: 'Parque Nacional del Teide', etiquetaVisual: 'rojo' }]
            : [],
      }),
    )

    await favoritos.sincronizar()

    const [evento, lugar] = favoritos.favoritos
    expect(lugar).toMatchObject({ titulo: 'Parque Nacional del Teide', noDisponible: undefined })
    expect(evento).toMatchObject({ titulo: 'Carnaval', noDisponible: true })
    expect(favoritos.sincronizando).toBe(false)
  })

  it('conserva los datos guardados si falla la sincronización', async () => {
    const favoritos = useFavoritosStore()
    favoritos.guardar(teide)
    vi.mocked(api.get).mockRejectedValue(new Error('Sin conexión'))

    await favoritos.sincronizar()

    expect(favoritos.errorSincronizacion).toBe('No se pudo actualizar la información: Sin conexión')
    expect(favoritos.favoritos[0]!.titulo).toBe('Teide')
    expect(api.get).toHaveBeenCalledWith('/lugares')
    expect(api.get).not.toHaveBeenCalledWith('/eventos')
  })

  it('no hace peticiones al sincronizar una lista vacía', async () => {
    await useFavoritosStore().sincronizar()
    expect(api.get).not.toHaveBeenCalled()
  })
})
