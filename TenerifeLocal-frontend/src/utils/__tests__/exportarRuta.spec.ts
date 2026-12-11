import { describe, expect, it, vi } from 'vitest'
import type { ActividadRuta, DiaRuta, Ruta } from '@/stores/rutas'
import {
  MAX_PARADAS_POR_ENLACE,
  consultaParada,
  enlacesMapsDia,
  escaparHtml,
  generarDocumentoImprimible,
  imprimirDocumento,
  textoEnlacesRuta,
} from '../exportarRuta'

const parada = (titulo: string, extra: Partial<ActividadRuta> = {}): ActividadRuta => ({
  titulo,
  horaInicio: '10:00',
  horaFin: '11:00',
  tipo: 'lugar',
  ...extra,
})

const dia = (actividades: ActividadRuta[], extra: Partial<DiaRuta> = {}): DiaRuta => ({
  diaNumero: 1,
  fecha: '2026-12-07T00:00:00.000Z',
  actividades,
  ...extra,
})

function parametros(url: string) {
  return new URL(url).searchParams
}

describe('Google Maps', () => {
  it('busca cada parada por nombre y ubicación, con zona y Tenerife como respaldo', () => {
    expect(consultaParada(parada('Mirador', { ubicacion: 'La Orotava' }))).toBe(
      'Mirador, La Orotava, Tenerife',
    )
    expect(consultaParada(parada('Mirador'), 'Norte')).toBe('Mirador, Norte, Tenerife')
    expect(consultaParada(parada('Mirador', { ubicacion: 'Mirador' }))).toBe('Mirador, Tenerife')
    expect(consultaParada(parada('Parque Rural de Anaga'), 'Anaga')).toBe(
      'Parque Rural de Anaga, Tenerife',
    )
    expect(consultaParada(parada('Playa', { ubicacion: 'Adeje, Tenerife' }))).toBe(
      'Playa, Adeje, Tenerife',
    )
  })

  it('genera una ruta con origen, destino y paradas intermedias en orden', () => {
    const [enlace, ...resto] = enlacesMapsDia(
      dia([parada('A'), parada('B & C'), parada('D'), parada('E')], { zona: 'Sur' }),
    )
    expect(resto).toHaveLength(0)
    expect(enlace!.url.startsWith('https://www.google.com/maps/dir/?api=1&')).toBe(true)
    const p = parametros(enlace!.url)
    expect(p.get('api')).toBe('1')
    expect(p.get('origin')).toBe('A, Sur, Tenerife')
    expect(p.get('destination')).toBe('E, Sur, Tenerife')
    expect(p.get('waypoints')).toBe('B & C, Sur, Tenerife|D, Sur, Tenerife')
    expect(p.get('travelmode')).toBe('driving')
    expect(enlace!.etiqueta).toBeUndefined()
  })

  it('con una sola parada usa una búsqueda y sin paradas no genera enlaces', () => {
    const [enlace] = enlacesMapsDia(dia([parada('Teide')]))
    expect(enlace!.url.startsWith('https://www.google.com/maps/search/?api=1&')).toBe(true)
    expect(parametros(enlace!.url).get('query')).toBe('Teide, Tenerife')
    expect(enlacesMapsDia(dia([]))).toEqual([])
  })

  it('parte los días largos en tramos que enlazan entre sí', () => {
    const paradas = Array.from({ length: 14 }, (_, i) => parada(`P${i + 1}`))
    const enlaces = enlacesMapsDia(dia(paradas))

    expect(enlaces.map((e) => e.etiqueta)).toEqual(['Tramo 1 de 2', 'Tramo 2 de 2'])
    expect(enlaces[0]!.paradas).toBe(MAX_PARADAS_POR_ENLACE)
    expect(parametros(enlaces[0]!.url).get('destination')).toBe('P11, Tenerife')
    expect(parametros(enlaces[1]!.url).get('origin')).toBe('P11, Tenerife')
    expect(parametros(enlaces[1]!.url).get('destination')).toBe('P14, Tenerife')
  })

  it('mantiene un solo enlace en el máximo permitido y divide al añadir otra parada', () => {
    const maximo = Array.from({ length: MAX_PARADAS_POR_ENLACE }, (_, i) => parada(`P${i + 1}`))
    const enlacesAlMaximo = enlacesMapsDia(dia(maximo))
    const enlacesAlSuperar = enlacesMapsDia(dia([...maximo, parada('P12')]))

    expect(enlacesAlMaximo).toHaveLength(1)
    expect(enlacesAlMaximo[0]!.paradas).toBe(MAX_PARADAS_POR_ENLACE)
    expect(enlacesAlSuperar.map((enlace) => enlace.paradas)).toEqual([11, 2])
    expect(parametros(enlacesAlSuperar[1]!.url).get('origin')).toBe('P11, Tenerife')
  })
})

const ruta: Ruta = {
  _id: 'r1',
  usuario: 'u1',
  titulo: 'Norte <y> Sur',
  fechaInicio: '2026-12-07T00:00:00.000Z',
  fechaFin: '2026-12-08T00:00:00.000Z',
  gustosAplicados: [],
  dias: [
    dia(
      [
        parada('Teide', { horaInicio: '09:00', horaFin: '12:00', ubicacion: 'Las Cañadas' }),
        parada('Guachinche', {
          tipo: 'comida',
          horaInicio: '13:00',
          horaFin: '14:00',
          descripcion: 'Vino <b>del país</b>',
        }),
      ],
      { zona: 'Norte' },
    ),
    dia([], { diaNumero: 2, fecha: '2026-12-08T00:00:00.000Z' }),
  ],
}

describe('documento imprimible (PDF)', () => {
  it('escapa el HTML', () => {
    expect(escaparHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    )
  })

  it('incluye título, fechas, resumen, días y paradas en orden con sus detalles', () => {
    const html = generarDocumentoImprimible(ruta, new Date(2026, 11, 4, 10, 0))
    const doc = new DOMParser().parseFromString(html, 'text/html')

    expect(doc.title).toBe('Norte <y> Sur · TenerifeLocal')
    expect(doc.querySelector('h1')!.textContent).toBe('Norte <y> Sur')
    expect(doc.querySelector('.fechas')!.textContent).toBe(
      'Lunes, 7 de diciembre de 2026 – martes, 8 de diciembre de 2026',
    )
    expect(doc.querySelector('.resumen')!.textContent).toBe('2 días · 2 paradas')
    expect([...doc.querySelectorAll('section.dia h2')].map((h) => h.textContent)).toEqual([
      'Día 1 · Lunes, 7 de diciembre de 2026',
      'Día 2 · Martes, 8 de diciembre de 2026',
    ])

    const paradas = [...doc.querySelectorAll('li.parada')]
    expect(paradas.map((p) => p.querySelector('.titulo')!.textContent)).toEqual([
      'Teide',
      'Guachinche',
    ])
    expect(paradas[0]!.querySelector('.hora')!.textContent).toBe('09:00–12:00')
    expect(paradas[0]!.querySelector('.ubicacion')!.textContent).toContain('Las Cañadas')
    expect(paradas[1]!.classList.contains('parada-comida')).toBe(true)
    // La descripción se muestra como texto, nunca como HTML
    expect(paradas[1]!.querySelector('.descripcion')!.textContent).toBe('Vino <b>del país</b>')
    expect(doc.querySelector('.descripcion b')).toBeNull()

    expect(doc.querySelector('section.dia .maps a')!.getAttribute('href')).toContain(
      'google.com/maps/dir/',
    )
    expect(doc.querySelectorAll('section.dia')[1]!.textContent).toContain('Día libre')
  })

  it('evita cortar paradas y cabeceras entre páginas', () => {
    const html = generarDocumentoImprimible(ruta)
    expect(html).toContain('@page { size: A4')
    expect(html).toMatch(/li\.parada \{[^}]*break-inside: avoid/)
    expect(html).toMatch(/\.dia-cabecera \{[^}]*break-after: avoid/)
  })

  it('imprime desde un iframe oculto con el documento generado', () => {
    const imprimir = vi.fn()
    const iframe = imprimirDocumento('<!DOCTYPE html><title>Ruta</title><p>Hola</p>', {
      imprimir,
    })

    expect(imprimir).toHaveBeenCalledWith(iframe.contentWindow)
    expect(iframe.getAttribute('aria-hidden')).toBe('true')
    expect(iframe.contentDocument!.title).toBe('Ruta')
    iframe.remove()
  })

  it('elimina el iframe y propaga el error si falla la impresión', () => {
    const error = new Error('No se pudo imprimir')
    const iframesAntes = document.querySelectorAll('iframe').length

    expect(() =>
      imprimirDocumento('<p>Ruta</p>', {
        imprimir: () => {
          throw error
        },
      }),
    ).toThrow(error)
    expect(document.querySelectorAll('iframe')).toHaveLength(iframesAntes)
  })

  it('reúne los enlaces de todos los días para copiarlos', () => {
    const texto = textoEnlacesRuta(ruta)
    const lineas = texto.split('\n')
    expect(lineas[0]).toBe('Norte <y> Sur')
    expect(lineas[1]).toMatch(/^Día 1: https:\/\/www\.google\.com\/maps\/dir\//)
    expect(lineas).toHaveLength(2)
    expect(textoEnlacesRuta({ ...ruta, dias: [] })).toBe('')
  })
})
