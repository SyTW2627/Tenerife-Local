import { describe, expect, it } from 'vitest'
import type { ActividadRuta } from '@/stores/rutas'
import {
  CENTROS_ZONA,
  LIENZO,
  RUTA_COSTA,
  buscarSitio,
  dentroDeTenerife,
  encuadrar,
  normalizar,
  proyectar,
  resolverParada,
  separarSolapados,
} from '../geoTenerife'

const parada = (titulo: string, ubicacion?: string): ActividadRuta => ({
  titulo,
  ubicacion,
  tipo: 'lugar',
  horaInicio: '10:00',
  horaFin: '11:00',
})

describe('geoTenerife', () => {
  it('normaliza tildes, mayúsculas y signos', () => {
    expect(normalizar('Güímar, ¡Playa del Médano!')).toBe(' guimar playa del medano ')
  })

  it('sitúa lugares conocidos por su nombre, aunque vaya dentro de un título más largo', () => {
    expect(resolverParada(parada('Playa de Benijo'))).toMatchObject({
      precision: 'lugar',
      referencia: 'Benijo',
    })
    expect(resolverParada(parada('Mercado de Nuestra Señora de África'))).toMatchObject({
      precision: 'lugar',
      referencia: 'Mercado de Nuestra Señora de África',
    })
  })

  it('usa las coordenadas guardadas por el planificador antes que el texto', () => {
    // Un restaurante nuevo que el diccionario no conoce, con la ubicación que guardó el backend
    const conCoordenadas = {
      ...parada('Bar del Muelle', 'Santa Cruz de Tenerife'),
      coordenadas: { lat: 28.2985, lng: -16.3735 },
    }
    expect(resolverParada(conCoordenadas, 'Sur')).toEqual({
      lat: 28.2985,
      lng: -16.3735,
      precision: 'lugar',
      referencia: 'Bar del Muelle',
    })
    // Coordenadas fuera de la isla (dato corrupto): se ignoran y se usa el texto
    const corruptas = { ...parada('Playa de Benijo'), coordenadas: { lat: 0, lng: 0 } }
    expect(resolverParada(corruptas)).toMatchObject({ precision: 'lugar', referencia: 'Benijo' })
  })

  it('reconoce los lugares añadidos para el mapa de calles', () => {
    expect(buscarSitio('Visita al Drago Milenario')).toMatchObject({
      precision: 'lugar',
      lat: 28.3665,
      lng: -16.7205,
    })
    expect(buscarSitio('Icod de los Vinos')).toMatchObject({ precision: 'municipio' })
    expect(buscarSitio('Ruta por el Barranco del Infierno')!.referencia).toBe(
      'Barranco del Infierno',
    )
    expect(buscarSitio('Playa de Fañabé')!.referencia).toBe('Playa de Fañabé')
    expect(buscarSitio('Casa de los Balcones, La Orotava')!.referencia).toBe('Casa de los Balcones')
  })

  it('no confunde un nombre contenido en otro más largo', () => {
    expect(buscarSitio('Santiago del Teide')!.referencia).toBe('Santiago del Teide')
    expect(buscarSitio('Mirador del Teide')!.referencia).toBe('Teide')
    expect(buscarSitio('Plaza de la Candelaria')!.referencia).toBe('Plaza de la Candelaria')
    expect(buscarSitio('Basílica de Candelaria')!.referencia).toBe('Basílica de Candelaria')
    expect(buscarSitio('Puerto de la Cruz')!.referencia).toBe('Puerto de la Cruz')
  })

  it('usa la ubicación si el título no basta, prefiriendo un lugar a un municipio', () => {
    expect(resolverParada(parada('Guachinche El Lagar', 'Calle Real, La Orotava'))).toMatchObject({
      precision: 'municipio',
      referencia: 'La Orotava',
    })
    expect(resolverParada(parada('Baño en El Caletón', 'Garachico'))!.referencia).toBe('El Caletón')
  })

  it('recurre al centro de la zona del día y, sin zona, no inventa una ubicación', () => {
    expect(resolverParada(parada('Bodega familiar'), 'Norte')).toEqual({
      ...CENTROS_ZONA.Norte,
      precision: 'zona',
      referencia: 'zona Norte',
    })
    expect(resolverParada(parada('Bodega familiar'))).toBeNull()
    expect(resolverParada(parada('Bodega familiar'), 'Lanzarote')).toBeNull()
  })

  it('todas las ubicaciones conocidas caen dentro del lienzo', () => {
    for (const nombre of ['Punta de Teno', 'Faro de Anaga', 'Las Galletas', 'Teide', 'Bajamar']) {
      const sitio = buscarSitio(nombre)!
      expect(dentroDeTenerife(sitio)).toBe(true)
      const { x, y } = proyectar(sitio)
      expect(x).toBeGreaterThan(0)
      expect(x).toBeLessThan(LIENZO.ancho)
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(LIENZO.alto)
    }
    // El norte queda arriba y el oeste a la izquierda
    const teno = proyectar(buscarSitio('Punta de Teno')!)
    const anaga = proyectar(buscarSitio('Faro de Anaga')!)
    const galletas = proyectar(buscarSitio('Las Galletas')!)
    expect(teno.x).toBeLessThan(anaga.x)
    expect(anaga.y).toBeLessThan(galletas.y)
    expect(RUTA_COSTA).toMatch(/^M[\d.]+ [\d.]+ (L[\d.]+ [\d.]+ )+Z$/)
  })

  it('separa los puntos que coinciden y deja los demás donde están', () => {
    const [a, b, c] = separarSolapados([
      { x: 100, y: 100 },
      { x: 100, y: 100 },
      { x: 300, y: 300 },
    ])
    expect(a).not.toEqual(b)
    expect(Math.hypot(a!.x - 100, a!.y - 100)).toBeCloseTo(14)
    expect(c).toEqual({ x: 300, y: 300 })
  })

  it('separa también los puntos muy cercanos según la distancia indicada', () => {
    const [a, b] = separarSolapados(
      [
        { x: 100, y: 100 },
        { x: 110, y: 100 },
      ],
      { distancia: 30, radio: 20 },
    )
    expect(Math.hypot(a!.x - b!.x, a!.y - b!.y)).toBeCloseTo(40)
  })

  it('encuadra el recorrido con margen y zoom mínimo, sin cortar las paradas', () => {
    expect(encuadrar([])).toEqual({ x: 0, y: 0, ancho: LIENZO.ancho, alto: LIENZO.alto })

    const garachico = proyectar(buscarSitio('Garachico')!)
    const icod = proyectar(buscarSitio('Icod')!)
    const vista = encuadrar([garachico, icod])
    expect(vista.ancho).toBe(200)
    expect(vista.ancho / vista.alto).toBeCloseTo(LIENZO.ancho / LIENZO.alto)
    for (const p of [garachico, icod]) {
      expect(p.x).toBeGreaterThan(vista.x)
      expect(p.x).toBeLessThan(vista.x + vista.ancho)
      expect(p.y).toBeGreaterThan(vista.y)
      expect(p.y).toBeLessThan(vista.y + vista.alto)
    }

    // Paradas en el borde norte: el encuadre las centra en vez de cortarlas
    const benijo = proyectar(buscarSitio('Benijo')!)
    const anaga = encuadrar([benijo])
    expect(benijo.y - anaga.y).toBeCloseTo(anaga.alto / 2)

    // Un recorrido de punta a punta no se aleja más que la isla entera
    const islaEntera = encuadrar([
      proyectar(buscarSitio('Punta de Teno')!),
      proyectar(buscarSitio('Faro de Anaga')!),
      proyectar(buscarSitio('Las Galletas')!),
    ])
    expect(islaEntera.ancho).toBe(LIENZO.ancho)
  })
})
