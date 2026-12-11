import { describe, expect, it } from 'vitest'
import {
  MAX_DIAS_RUTA,
  ahoraEnCanarias,
  esDiaValido,
  limitesFechas,
  primerDiaDisponible,
  sumarDias,
  validarRangoRuta,
} from '../fechasRuta'

// Jueves 4 de diciembre de 2026, 12:00 en Canarias (UTC+0 en invierno)
const MEDIODIA = new Date('2026-12-04T12:00:00.000Z')

describe('fechasRuta · día de Canarias', () => {
  it('calcula hoy en hora de Canarias sin depender de la zona del navegador', () => {
    expect(ahoraEnCanarias(MEDIODIA)).toEqual({ dia: '2026-12-04', minutos: 12 * 60 })
    // Verano (UTC+1): 23:30 UTC ya es el día siguiente en Canarias
    expect(ahoraEnCanarias(new Date('2027-07-10T23:30:00.000Z')).dia).toBe('2027-07-11')
    // Madrugada en Madrid (UTC+1 en invierno) sigue siendo el día anterior en Canarias
    expect(ahoraEnCanarias(new Date('2026-12-04T23:30:00.000Z')).dia).toBe('2026-12-04')
  })

  it('valida días existentes y suma días cruzando meses y años', () => {
    expect(esDiaValido('2026-02-28')).toBe(true)
    expect(esDiaValido('2026-02-30')).toBe(false)
    expect(esDiaValido('2028-02-29')).toBe(true)
    expect(esDiaValido('2027-02-29')).toBe(false)
    expect(esDiaValido('04/12/2026')).toBe(false)
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(sumarDias('2027-03-27', 2)).toBe('2027-03-29') // cambio de hora de marzo
  })

  it('hoy es el primer día disponible hasta las 20:00; después, mañana', () => {
    expect(primerDiaDisponible(MEDIODIA)).toBe('2026-12-04')
    expect(primerDiaDisponible(new Date('2026-12-04T19:59:00.000Z'))).toBe('2026-12-04')
    expect(primerDiaDisponible(new Date('2026-12-04T20:00:00.000Z'))).toBe('2026-12-05')
  })

  it('limita el fin a partir del inicio y a 14 días como máximo', () => {
    expect(limitesFechas('', MEDIODIA)).toEqual({
      minInicio: '2026-12-04',
      minFin: '2026-12-04',
      maxFin: '2026-12-17',
    })
    expect(limitesFechas('2026-12-20', MEDIODIA).maxFin).toBe(
      sumarDias('2026-12-20', MAX_DIAS_RUTA - 1),
    )
    // Un inicio pasado no amplía el rango hacia atrás
    expect(limitesFechas('2026-11-01', MEDIODIA).minFin).toBe('2026-12-04')
  })
})

describe('fechasRuta · validarRangoRuta', () => {
  it('acepta hoy y rangos válidos', () => {
    expect(validarRangoRuta('2026-12-04', '2026-12-04', MEDIODIA)).toBeNull()
    expect(validarRangoRuta('2026-12-05', '2026-12-18', MEDIODIA)).toBeNull()
  })

  it('rechaza fechas pasadas, vacías, inexistentes o invertidas', () => {
    expect(validarRangoRuta('2026-12-03', '2026-12-05', MEDIODIA)).toContain('anterior a hoy')
    expect(validarRangoRuta('', '2026-12-05', MEDIODIA)).toContain('Indica')
    expect(validarRangoRuta('2026-02-30', '2026-03-01', MEDIODIA)).toContain('no son válidas')
    expect(validarRangoRuta('2026-12-09', '2026-12-07', MEDIODIA)).toContain(
      'anterior a la de inicio',
    )
  })

  it('rechaza rutas de más de 14 días', () => {
    expect(validarRangoRuta('2026-12-05', '2026-12-19', MEDIODIA)).toContain('más de 14 días')
  })

  it('no deja empezar hoy cuando ya es tarde', () => {
    const noche = new Date('2026-12-04T20:30:00.000Z')
    expect(validarRangoRuta('2026-12-04', '2026-12-05', noche)).toContain('a partir de mañana')
    expect(validarRangoRuta('2026-12-05', '2026-12-05', noche)).toBeNull()
  })
})
