import { describe, expect, it } from 'vitest'
import type { ActividadRuta, DiaRuta } from '@/stores/rutas'
import {
  ErrorEdicion,
  editarHorario,
  horaAMinutos,
  minutosAHora,
  moverADia,
  moverParada,
  quitarParada,
  esUltimaParadaDelDia,
} from '../edicionRuta'

const parada = (titulo: string, horaInicio: string, horaFin: string): ActividadRuta => ({
  titulo,
  horaInicio,
  horaFin,
  tipo: 'lugar',
})

function dias(): DiaRuta[] {
  return [
    {
      diaNumero: 1,
      fecha: '2026-12-07T00:00:00.000Z',
      actividades: [
        parada('Teide', '09:00', '12:00'), // 3 h
        parada('Comida', '13:00', '14:00'), // hueco de 60 min antes
        parada('Masca', '14:30', '16:00'), // hueco de 30 min antes
      ],
    },
    {
      diaNumero: 2,
      fecha: '2026-12-08T00:00:00.000Z',
      actividades: [parada('Anaga', '10:00', '13:00')],
    },
  ]
}

const horario = (lista: DiaRuta[], dia: number) =>
  lista[dia]!.actividades.map((a) => `${a.titulo} ${a.horaInicio}-${a.horaFin}`)

describe('edicionRuta', () => {
  it('convierte entre horas y minutos y rechaza horas inválidas', () => {
    expect(horaAMinutos('09:30')).toBe(570)
    expect(horaAMinutos(' 9:05 ')).toBe(545)
    expect(horaAMinutos('24:00')).toBeNull()
    expect(horaAMinutos('09:60')).toBeNull()
    expect(horaAMinutos('9h')).toBeNull()
    expect(minutosAHora(570)).toBe('09:30')
    expect(minutosAHora(2000)).toBe('23:59')
  })

  it('al bajar una parada recalcula horas conservando duraciones y huecos', () => {
    const originales = dias()
    const resultado = moverParada(originales, 0, 0, 1)

    expect(horario(resultado, 0)).toEqual([
      'Comida 09:00-10:00',
      'Teide 11:00-14:00',
      'Masca 14:30-16:00',
    ])
    // No modifica los datos originales
    expect(horario(originales, 0)[0]).toBe('Teide 09:00-12:00')
    expect(resultado[1]).toEqual(originales[1])
  })

  it('al subir la última parada pasa a ocupar su posición', () => {
    expect(horario(moverParada(dias(), 0, 2, -1), 0)).toEqual([
      'Teide 09:00-12:00',
      'Masca 13:00-14:30',
      'Comida 15:00-16:00',
    ])
  })

  it('no permite mover fuera de los límites del día', () => {
    expect(() => moverParada(dias(), 0, 0, -1)).toThrow('ya es la primera del día')
    expect(() => moverParada(dias(), 0, 2, 1)).toThrow(ErrorEdicion)
    expect(() => moverParada(dias(), 0, 9, 1)).toThrow('ya no existe')
  })

  it('mueve una parada al final de otro día, 30 min después de la última', () => {
    const resultado = moverADia(dias(), 0, 2, 1)
    expect(horario(resultado, 0)).toHaveLength(2)
    expect(horario(resultado, 1)).toEqual(['Anaga 10:00-13:00', 'Masca 13:30-15:00'])
  })

  it('a un día vacío la parada conserva su hora y no se permite pasar de medianoche', () => {
    const base = dias()
    base[1]!.actividades = []
    expect(horario(moverADia(base, 0, 0, 1), 1)).toEqual(['Teide 09:00-12:00'])

    const tarde = dias()
    tarde[1]!.actividades = [parada('Cena', '20:00', '23:00')]
    expect(() => moverADia(tarde, 0, 0, 1)).toThrow('No cabe en el día 2')
  })

  it('quita una parada sin mover el horario del resto', () => {
    expect(horario(quitarParada(dias(), 0, 1), 0)).toEqual([
      'Teide 09:00-12:00',
      'Masca 14:30-16:00',
    ])
  })

  it('edita el horario validando formato, orden y solapes', () => {
    expect(horario(editarHorario(dias(), 0, 1, '12:30', '14:15'), 0)[1]).toBe('Comida 12:30-14:15')
    expect(() => editarHorario(dias(), 0, 1, '13:00', '12:00')).toThrow('posterior a la de inicio')
    expect(() => editarHorario(dias(), 0, 1, 'aa', '12:00')).toThrow('HH:MM')
    expect(() => editarHorario(dias(), 0, 1, '11:30', '14:00')).toThrow(
      'Se solapa con «Teide», que termina a las 12:00.',
    )
    expect(() => editarHorario(dias(), 0, 1, '13:00', '15:00')).toThrow('Se solapa con «Masca»')
  })

  it('permite horarios contiguos y no modifica los días originales', () => {
    const originales = dias()
    const resultado = editarHorario(originales, 0, 1, '12:00', '14:30')

    expect(horario(resultado, 0)[1]).toBe('Comida 12:00-14:30')
    expect(horario(originales, 0)[1]).toBe('Comida 13:00-14:00')
  })
})

describe('edicionRuta · sin días vacíos (SCRUM-119)', () => {
  const dosDias = (): DiaRuta[] => [
    {
      diaNumero: 1,
      fecha: '2026-12-07T12:00:00.000Z',
      actividades: [parada('Teide', '09:00', '12:00')],
    },
    {
      diaNumero: 2,
      fecha: '2026-12-08T12:00:00.000Z',
      actividades: [parada('Anaga', '10:00', '13:00'), parada('Masca', '15:00', '16:30')],
    },
  ]

  it('no permite quitar la única parada de un día', () => {
    expect(() => quitarParada(dosDias(), 0, 0)).toThrow(ErrorEdicion)
    expect(() => quitarParada(dosDias(), 0, 0)).toThrow('única parada del día 1')
    expect(quitarParada(dosDias(), 1, 0)[1]!.actividades).toHaveLength(1)
  })

  it('no permite mover a otro día la única parada de un día', () => {
    expect(() => moverADia(dosDias(), 0, 0, 1)).toThrow(
      'No se puede mover la única parada del día 1',
    )
    const resultado = moverADia(dosDias(), 1, 1, 0)
    expect(resultado.map((d) => d.actividades.length)).toEqual([2, 1])
  })

  it('esUltimaParadaDelDia indica cuándo un día se quedaría vacío', () => {
    expect(esUltimaParadaDelDia(dosDias(), 0)).toBe(true)
    expect(esUltimaParadaDelDia(dosDias(), 1)).toBe(false)
  })
})
