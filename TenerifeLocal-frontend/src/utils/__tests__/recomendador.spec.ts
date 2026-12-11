import { describe, expect, it } from 'vitest'
import {
  construirContexto,
  describirContexto,
  franjaDeHora,
  recomendar,
  recomendarConRespaldo,
  type EventoCandidato,
  type LugarCandidato,
} from '../recomendador'

// Fechas en hora local para que los tests no dependan de la zona horaria
const JUEVES_TARDE = new Date(2026, 11, 3, 17, 0) // jueves 3 dic 2026, 17:00
const SABADO_MANANA = new Date(2026, 11, 5, 9, 30)
const iso = (...partes: [number, number, number, number?, number?]) =>
  new Date(partes[0], partes[1], partes[2], partes[3] ?? 0, partes[4] ?? 0).toISOString()

function lugar(parcial: Partial<LugarCandidato> & Pick<LugarCandidato, '_id'>): LugarCandidato {
  return { nombre: parcial._id, categorias: [], ...parcial }
}

function evento(parcial: Partial<EventoCandidato> & Pick<EventoCandidato, '_id'>): EventoCandidato {
  return {
    titulo: parcial._id,
    fechaInicio: iso(2026, 11, 3, 18),
    fechaFin: iso(2026, 11, 3, 22),
    ...parcial,
  }
}

const ids = (sugerencias: { id: string }[]) => sugerencias.map((s) => s.id)

describe('construirContexto', () => {
  it('usa la franja actual empezando ahora y detecta día entre semana', () => {
    const ctx = construirContexto(JUEVES_TARDE, 'ahora')
    expect(ctx.franja).toBe('tarde')
    expect(ctx.inicio).toEqual(JUEVES_TARDE)
    expect(ctx.fin).toEqual(new Date(2026, 11, 3, 20, 30))
    expect(ctx).toMatchObject({ diaRelativo: 'hoy', finDeSemana: false, festivo: undefined })
  })

  it('si la franja elegida ya pasó hoy, planifica para mañana', () => {
    const ctx = construirContexto(JUEVES_TARDE, 'manana')
    expect(ctx.diaRelativo).toBe('mañana')
    expect(ctx.inicio).toEqual(new Date(2026, 11, 4, 8, 0))
    expect(ctx.fin).toEqual(new Date(2026, 11, 4, 13, 0))

    const noche = construirContexto(JUEVES_TARDE, 'noche')
    expect(noche).toMatchObject({ diaRelativo: 'hoy', franja: 'noche' })
    expect(noche.inicio).toEqual(new Date(2026, 11, 3, 20, 30))
  })

  it('reconoce fines de semana, festivos fijos y la madrugada', () => {
    expect(construirContexto(SABADO_MANANA, 'ahora').finDeSemana).toBe(true)
    expect(construirContexto(new Date(2026, 11, 8, 11), 'ahora').festivo).toBe(
      'Inmaculada Concepción',
    )
    expect(franjaDeHora(new Date(2026, 11, 3, 3, 0))).toBe('manana')
    const madrugada = construirContexto(new Date(2026, 11, 3, 3, 0), 'ahora')
    expect(madrugada.inicio).toEqual(new Date(2026, 11, 3, 8, 0))
  })

  it('describe el contexto en español', () => {
    expect(describirContexto(construirContexto(JUEVES_TARDE, 'ahora'))).toBe(
      'Hoy, jueves, 3 de diciembre · por la tarde · entre semana',
    )
    expect(describirContexto(construirContexto(new Date(2026, 11, 8, 11), 'ahora'))).toContain(
      'festivo (Inmaculada Concepción)',
    )
  })
})

describe('recomendar', () => {
  const contextoTarde = construirContexto(JUEVES_TARDE, 'ahora')

  it('descarta lugares cerrados en la franja y explica el horario de los abiertos', () => {
    const sugerencias = recomendar({
      lugares: [
        lugar({
          _id: 'museo',
          categorias: ['Cultura'],
          datosLogisticos: { horarioApertura: '10:00', horarioCierre: '19:00' },
        }),
        lugar({
          _id: 'mercado',
          categorias: ['Gastronomía'],
          datosLogisticos: { horarioApertura: '07:00', horarioCierre: '14:00' },
        }),
        lugar({
          _id: 'bar',
          categorias: ['Gastronomía'],
          datosLogisticos: { horarioApertura: '18:00', horarioCierre: '02:00' },
        }),
      ],
      eventos: [],
      contexto: contextoTarde,
    })

    expect(ids(sugerencias)).toEqual(['museo', 'bar'])
    expect(sugerencias[0]!.cuando).toBe('Abierto de 10:00 a 19:00')
    expect(sugerencias[0]!.motivos[0]).toBe(
      'Abierto de 10:00 a 19:00, a tiempo para ir por la tarde',
    )
    // Cierre después de medianoche: cuenta como abierto hasta el final del día
    expect(sugerencias[1]!.cuando).toBe('Abierto de 18:00 a 02:00')
  })

  it('no propone playas ni montaña de noche', () => {
    const contextoNoche = construirContexto(new Date(2026, 11, 3, 21, 30), 'ahora')
    const sugerencias = recomendar({
      lugares: [
        lugar({ _id: 'playa', categorias: ['Playa'] }),
        // Otra categoría compatible no "salva" una playa sin horario de noche
        lugar({ _id: 'playa-relax', categorias: ['Playa', 'Relax'] }),
        lugar({ _id: 'guachinche', categorias: ['Gastronomía'] }),
        // …pero un chiringuito con horario nocturno confirmado sí se propone
        lugar({
          _id: 'chiringuito',
          categorias: ['Playa', 'Gastronomía'],
          datosLogisticos: { horarioApertura: '12:00', horarioCierre: '01:00' },
        }),
      ],
      eventos: [],
      contexto: contextoNoche,
    })
    expect(ids(sugerencias).sort()).toEqual(['chiringuito', 'guachinche'])
    expect(sugerencias.find((x) => x.id === 'guachinche')!.motivos).toContain(
      'Buen plan para por la noche',
    )
  })

  it('prioriza la afinidad con los gustos y lo explica', () => {
    const lugares = [
      lugar({
        _id: 'teide',
        categorias: ['Montaña'],
        promedioValoracion: 4.9,
        cantidadResenas: 30,
      }),
      lugar({ _id: 'museo', categorias: ['Cultura'] }),
    ]
    const sinGustos = recomendar({ lugares, eventos: [], contexto: contextoTarde })
    expect(ids(sinGustos)[0]).toBe('teide')
    expect(sinGustos[0]!.motivos).toContain('Muy bien valorado: 4,9 ★ (30 reseñas)')

    const conGustos = recomendar({
      lugares,
      eventos: [],
      contexto: contextoTarde,
      perfil: { gustos: ['Cultura'] },
    })
    expect(ids(conGustos)[0]).toBe('museo')
    expect(conGustos[0]!.motivos[0]).toBe('Encaja con tus gustos: Cultura')
  })

  it('prepara los datos de favoritos y limita los motivos a los tres más relevantes', () => {
    const [sugerencia] = recomendar({
      lugares: [
        lugar({
          _id: 'museo/1',
          nombre: 'Museo',
          categorias: ['Cultura', 'Playa'],
          imagenes: [' ', '/museo.jpg'],
          zona: 'Norte',
          promedioValoracion: 5,
          cantidadResenas: 4,
        }),
      ],
      eventos: [],
      contexto: contextoTarde,
      perfil: { gustos: ['Cultura', 'Playa'], compania: 'familia' },
    })

    expect(sugerencia).toMatchObject({
      clave: 'lugar:museo/1',
      enlace: '/lugares/museo%2F1',
      imagen: '/museo.jpg',
      motivos: [
        'Encaja con tus gustos: Cultura y Playa',
        'Muy bien valorado: 5 ★ (4 reseñas)',
        'Buen plan para por la tarde',
      ],
      favorito: {
        tipo: 'lugar',
        id: 'museo/1',
        imagen: '/museo.jpg',
        categorias: ['Cultura', 'Playa'],
        zona: 'Norte',
      },
    })
    expect(sugerencia!.motivos).toHaveLength(3)
  })

  it('tiene en cuenta movilidad reducida, presupuesto y viajar en familia', () => {
    const sugerencias = recomendar({
      lugares: [
        lugar({ _id: 'sendero', categorias: ['Montaña'], accesibilidad: 'baja' }),
        lugar({ _id: 'paseo', categorias: ['Playa'], accesibilidad: 'alta', presupuesto: 'bajo' }),
        lugar({ _id: 'lujo', categorias: ['Relax'], presupuesto: 'alto' }),
      ],
      eventos: [],
      contexto: contextoTarde,
      perfil: { nivelMovilidad: 'reducida', presupuesto: 'bajo', hijos: true },
    })
    expect(ids(sugerencias)).toEqual(['paseo', 'lujo'])
    expect(sugerencias[0]!.motivos).toEqual([
      'Accesible para movilidad reducida',
      'Buen plan para por la tarde',
      'Buen plan para ir en familia',
    ])
  })

  it('distingue entre semana y fin de semana', () => {
    const lugares = [
      lugar({ _id: 'imprescindible', categorias: ['Cultura'], etiquetaVisual: 'rojo' }),
      lugar({ _id: 'joya', categorias: ['Cultura'], etiquetaVisual: 'turquesa' }),
    ]
    expect(ids(recomendar({ lugares, eventos: [], contexto: contextoTarde }))[0]).toBe(
      'imprescindible',
    )
    const sabado = construirContexto(new Date(2026, 11, 5, 17), 'ahora')
    const finde = recomendar({ lugares, eventos: [], contexto: sabado })
    expect(ids(finde)[0]).toBe('joya')
    expect(finde[0]!.motivos).toContain(
      'Joya local: suele haber menos gente que en los imprescindibles',
    )
  })

  it('destaca los eventos en curso o que empiezan en la franja y descarta los lejanos o pasados', () => {
    const sugerencias = recomendar({
      lugares: [lugar({ _id: 'museo', categorias: ['Cultura'] })],
      eventos: [
        evento({ _id: 'concierto', tipo: 'actividad cultural', fechaInicio: iso(2026, 11, 3, 19) }),
        evento({
          _id: 'feria',
          tipo: 'festividad',
          fechaInicio: iso(2026, 11, 1, 10),
          fechaFin: iso(2026, 11, 6, 22),
        }),
        evento({
          _id: 'sabado',
          fechaInicio: iso(2026, 11, 5, 11),
          fechaFin: iso(2026, 11, 5, 14),
        }),
        evento({
          _id: 'lejano',
          fechaInicio: iso(2027, 0, 20, 11),
          fechaFin: iso(2027, 0, 20, 14),
        }),
        evento({
          _id: 'pasado',
          fechaInicio: iso(2026, 11, 2, 10),
          fechaFin: iso(2026, 11, 2, 12),
        }),
      ],
      contexto: contextoTarde,
    })

    expect(ids(sugerencias)).toEqual(['concierto', 'feria', 'museo', 'sabado'])
    expect(sugerencias[0]!.motivos[0]).toBe('Empieza por la tarde: hoy a las 19:00')
    expect(sugerencias[1]!.motivos[0]).toBe('Está en marcha ahora mismo')
    expect(sugerencias[3]!.motivos[0]).toMatch(/^Próximamente: sábado/)
    expect(sugerencias[0]!.enlace).toBe('/eventos/concierto')
    expect(sugerencias[0]!.favorito).toMatchObject({ tipo: 'evento', id: 'concierto' })
  })

  it('acepta eventos que empiezan justo dentro del límite de siete días y descarta los demás', () => {
    const sugerencias = recomendar({
      lugares: [],
      eventos: [
        evento({
          _id: 'limite',
          fechaInicio: iso(2026, 11, 10, 17),
          fechaFin: iso(2026, 11, 10, 19),
        }),
        evento({
          _id: 'fuera',
          fechaInicio: iso(2026, 11, 10, 17, 1),
          fechaFin: iso(2026, 11, 10, 19),
        }),
        evento({ _id: 'invalido', fechaInicio: 'no-es-fecha' }),
      ],
      contexto: contextoTarde,
    })

    expect(ids(sugerencias)).toEqual(['limite'])
  })

  it('filtra por tipo de plan', () => {
    const entrada = {
      lugares: [
        lugar({ _id: 'playa', categorias: ['Playa'] }),
        lugar({ _id: 'museo', categorias: ['Cultura'] }),
      ],
      eventos: [evento({ _id: 'concierto', tipo: 'actividad cultural' })],
      contexto: contextoTarde,
    }
    expect(ids(recomendar({ ...entrada, tipoPlan: 'aire-libre' }))).toEqual(['playa'])
    expect(ids(recomendar({ ...entrada, tipoPlan: 'cultura' })).sort()).toEqual([
      'concierto',
      'museo',
    ])
    expect(ids(recomendar({ ...entrada, tipoPlan: 'eventos' }))).toEqual(['concierto'])
  })

  it('reparte las primeras posiciones entre categorías distintas', () => {
    const lugares = [
      ...[1, 2, 3, 4].map((n) =>
        lugar({
          _id: `museo-${n}`,
          categorias: ['Cultura'],
          promedioValoracion: 5,
          cantidadResenas: 9,
        }),
      ),
      lugar({ _id: 'playa', categorias: ['Playa'] }),
    ]
    const primeras = ids(recomendar({ lugares, eventos: [], contexto: contextoTarde })).slice(0, 3)
    expect(primeras).toEqual(['museo-1', 'museo-2', 'playa'])
  })
})

describe('recomendarConRespaldo', () => {
  it('si no hay planes del tipo pedido, propone cualquier plan de la franja', () => {
    const resultado = recomendarConRespaldo({
      lugares: [lugar({ _id: 'museo', categorias: ['Cultura'] })],
      eventos: [],
      contexto: construirContexto(JUEVES_TARDE, 'ahora'),
      tipoPlan: 'gastronomia',
    })
    expect(resultado.ajuste).toBe('sin-filtro')
    expect(ids(resultado.sugerencias)).toEqual(['museo'])
  })

  it('si a estas horas no hay nada, adelanta planes de la franja siguiente', () => {
    const resultado = recomendarConRespaldo({
      lugares: [
        lugar({
          _id: 'museo',
          categorias: ['Cultura'],
          datosLogisticos: { horarioApertura: '10:00', horarioCierre: '18:00' },
        }),
      ],
      eventos: [],
      contexto: construirContexto(new Date(2026, 11, 3, 23, 45), 'ahora'),
    })
    expect(resultado.ajuste).toBe('siguiente-franja')
    expect(resultado.contexto).toMatchObject({ franja: 'manana', diaRelativo: 'mañana' })
    expect(resultado.contexto.inicio).toEqual(new Date(2026, 11, 4, 8, 0))
    expect(ids(resultado.sugerencias)).toEqual(['museo'])
  })

  it('devuelve una lista vacía sin ajuste si no hay datos', () => {
    const resultado = recomendarConRespaldo({
      lugares: [],
      eventos: [],
      contexto: construirContexto(JUEVES_TARDE, 'ahora'),
    })
    expect(resultado).toMatchObject({ sugerencias: [], ajuste: 'ninguno' })
  })
})
