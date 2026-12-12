import { describe, it, expect } from 'vitest';
import {
  esFestivo,
  tipoDiaTrafico,
  factorTrafico,
  franjaTraficoEn,
  nivelTrafico,
  previsionTraficoDia,
  factorMedioZona,
  FUENTE_TRAFICO
} from '../trafico.service';

const h = (hora: number, minutos = 0) => hora * 60 + minutos;

describe('trafico.service - calendario', () => {
  it('distingue laborables, sábados y domingos', () => {
    expect(tipoDiaTrafico('2026-12-09')).toBe('laborable'); // miércoles
    expect(tipoDiaTrafico('2026-12-12')).toBe('sabado');
    expect(tipoDiaTrafico('2026-12-13')).toBe('festivo'); // domingo
  });

  it('reconoce festivos fijos de Canarias/Tenerife y la Semana Santa de cada año', () => {
    expect(esFestivo('2026-12-08')).toBe(true); // Inmaculada (martes)
    expect(tipoDiaTrafico('2026-12-08')).toBe('festivo');
    expect(esFestivo('2027-05-30')).toBe(true); // Día de Canarias
    expect(esFestivo('2027-02-02')).toBe(true); // Candelaria
    // Pascua 2027: 28 de marzo → Jueves Santo 25 y Viernes Santo 26
    expect(esFestivo('2027-03-25')).toBe(true);
    expect(esFestivo('2027-03-26')).toBe(true);
    expect(esFestivo('2027-03-24')).toBe(false);
    expect(esFestivo('2027-03-29')).toBe(false);
    // Pascua 2026: 5 de abril → Viernes Santo 3
    expect(esFestivo('2026-04-03')).toBe(true);
  });
});

describe('trafico.service - estimación', () => {
  it('aplica la hora punta de la TF-5 solo en laborables y en su franja', () => {
    expect(factorTrafico('2026-12-09', h(8), ['Norte'])).toBeGreaterThanOrEqual(1.5);
    expect(factorTrafico('2026-12-09', h(11), ['Norte'])).toBe(1);
    expect(factorTrafico('2026-12-12', h(8), ['Norte'])).toBe(1);
    expect(factorTrafico('2026-12-09', h(9, 30), ['Norte'])).toBe(1); // fin de franja excluido
  });

  it('el Teide se colapsa a media mañana en fines de semana y festivos', () => {
    expect(nivelTrafico(factorTrafico('2026-12-13', h(11), ['Teide']))).toBe('denso');
    expect(nivelTrafico(factorTrafico('2026-12-09', h(11), ['Teide']))).toBe('moderado');
    expect(franjaTraficoEn('2026-12-13', h(11), ['Teide'])?.motivo).toMatch(/Teide/);
  });

  it('entre dos zonas usa la peor franja e ignora zonas desconocidas', () => {
    expect(factorTrafico('2026-12-09', h(8), ['Teide', 'Norte'])).toBe(factorTrafico('2026-12-09', h(8), ['Norte']));
    expect(factorTrafico('2026-12-09', h(8), [undefined, undefined])).toBe(1);
  });

  it('clasifica el nivel por umbrales', () => {
    expect(nivelTrafico(1)).toBe('fluido');
    expect(nivelTrafico(1.2)).toBe('moderado');
    expect(nivelTrafico(1.5)).toBe('denso');
  });

  it('el factor medio penaliza más el Teide un domingo que un laborable', () => {
    expect(factorMedioZona('2026-12-13', 'Teide')).toBeGreaterThan(factorMedioZona('2026-12-09', 'Teide'));
    expect(factorMedioZona('2026-12-13', 'Teide')).toBeGreaterThan(factorMedioZona('2026-12-13', 'Norte'));
    expect(factorMedioZona('2026-12-09', 'Teide', 600, 600)).toBe(1);
  });
});

describe('trafico.service - previsión para la creación de rutas', () => {
  it('devuelve las franjas no fluidas ordenadas, con nivel y consejo', () => {
    const laborable = previsionTraficoDia('2026-12-09');
    expect(laborable).toMatchObject({ fecha: '2026-12-09', tipoDia: 'laborable', nivel: 'denso' });
    expect(laborable.franjas.length).toBeGreaterThan(0);
    expect(laborable.franjas[0]).toMatchObject({ horaInicio: '07:00', horaFin: '09:30' });
    const inicios = laborable.franjas.map(f => f.horaInicio);
    expect([...inicios].sort()).toEqual(inicios);
    expect(laborable.franjas.every(f => f.nivel !== 'fluido')).toBe(true);
    expect(laborable.consejo).toMatch(/hora punta/);
  });

  it('puede limitarse a las zonas que interesan', () => {
    const domingo = previsionTraficoDia('2026-12-13', ['Teide']);
    expect(domingo.tipoDia).toBe('festivo');
    expect(new Set(domingo.franjas.map(f => f.zona))).toEqual(new Set(['Teide']));
  });

  it('declara que es una estimación y no tiempo real', () => {
    expect(FUENTE_TRAFICO.tipo).toBe('estimacion');
    expect(FUENTE_TRAFICO.descripcion).toMatch(/no es información en tiempo real/i);
  });
});
