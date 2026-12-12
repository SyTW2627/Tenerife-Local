import { ZONAS_TENERIFE, type ZonaTenerife } from '../constants/taxonomia';

/* =========================================================================
 * Previsión de tráfico / afluencia de coches en Tenerife.
 *
 * El proyecto no dispone de una fuente de tráfico en tiempo real (ni claves de
 * API), así que este módulo ofrece una ESTIMACIÓN determinista basada en los
 * patrones habituales de la isla: horas punta de la TF-5 y la TF-1 en días
 * laborables, subidas al Teide, Anaga y Teno en fines de semana y festivos y
 * regreso de las playas del Sur por la tarde.
 *
 * Es puro (sin red ni estado), así que no rompe los tests ni depende de
 * servicios externos. Si en el futuro se integra una fuente real, basta con
 * sustituir `franjasTraficoZona` manteniendo la misma forma de datos.
 * ========================================================================= */

export type TipoDiaTrafico = 'laborable' | 'sabado' | 'festivo';
export type NivelTrafico = 'fluido' | 'moderado' | 'denso';

export interface FranjaTrafico {
  zona: ZonaTenerife;
  /** Minutos desde las 00:00 (hora local de Canarias) */
  inicio: number;
  fin: number;
  /** Multiplicador sobre el tiempo de conducción (1 = fluido) */
  factor: number;
  motivo: string;
}

export const FUENTE_TRAFICO = {
  tipo: 'estimacion' as const,
  descripcion:
    'Estimación basada en patrones habituales de tráfico en Tenerife (horas punta, fines de semana y festivos). No es información en tiempo real.'
};

/** A partir de estos factores se considera tráfico moderado o denso. */
export const UMBRAL_MODERADO = 1.15;
export const UMBRAL_DENSO = 1.35;

type Patron = [inicio: string, fin: string, factor: number, motivo: string];

const PATRONES: Record<ZonaTenerife, Record<TipoDiaTrafico, Patron[]>> = {
  Anaga: {
    laborable: [
      ['07:00', '09:30', 1.5, 'Entradas a Santa Cruz y La Laguna (TF-5 y TF-4) en hora punta'],
      ['13:30', '15:00', 1.2, 'Salida de oficinas y colegios en Santa Cruz y La Laguna'],
      ['17:00', '19:30', 1.45, 'Salida de Santa Cruz y La Laguna en hora punta']
    ],
    sabado: [['10:30', '13:30', 1.2, 'Compras y ocio en Santa Cruz y La Laguna']],
    festivo: [['10:00', '13:00', 1.25, 'Subida a Anaga (TF-12): aparcamiento limitado en miradores']]
  },
  Norte: {
    laborable: [
      ['07:00', '09:30', 1.6, 'TF-5 sentido La Laguna (Tacoronte – Los Rodeos) en hora punta'],
      ['13:30', '15:00', 1.15, 'Tráfico de mediodía en la TF-5'],
      ['17:00', '19:30', 1.5, 'TF-5 de regreso al Norte en hora punta']
    ],
    sabado: [['11:00', '14:00', 1.2, 'Afluencia en Puerto de la Cruz y La Orotava']],
    festivo: [['17:30', '20:00', 1.25, 'Regreso por la TF-5 al final del día']]
  },
  Sur: {
    laborable: [
      ['07:00', '09:30', 1.45, 'TF-1 sentido Santa Cruz y accesos a Las Américas en hora punta'],
      ['17:00', '19:30', 1.3, 'TF-1 de regreso en hora punta']
    ],
    sabado: [
      ['10:00', '13:00', 1.25, 'TF-1 hacia las playas del Sur'],
      ['17:30', '20:00', 1.25, 'Regreso de las playas por la TF-1']
    ],
    festivo: [
      ['10:00', '13:00', 1.3, 'TF-1 hacia las playas del Sur'],
      ['17:30', '20:00', 1.4, 'Regreso de las playas por la TF-1']
    ]
  },
  Teide: {
    laborable: [['10:00', '13:00', 1.2, 'Subida al Parque Nacional con excursiones organizadas']],
    sabado: [
      ['09:30', '13:30', 1.5, 'Subida al Teide: colas en las carreteras y aparcamientos llenos'],
      ['17:30', '19:30', 1.3, 'Afluencia para ver el atardecer en el Teide']
    ],
    festivo: [
      ['09:30', '13:30', 1.5, 'Subida al Teide: colas en las carreteras y aparcamientos llenos'],
      ['17:30', '19:30', 1.3, 'Afluencia para ver el atardecer en el Teide']
    ]
  },
  Oeste: {
    laborable: [['10:00', '12:30', 1.15, 'Carreteras estrechas hacia Masca y Teno']],
    sabado: [['10:00', '13:30', 1.4, 'Masca y Teno: carreteras estrechas y aparcamiento limitado']],
    festivo: [['10:00', '13:30', 1.4, 'Masca y Teno: carreteras estrechas y aparcamiento limitado']]
  }
};

function aMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h! * 60 + m!;
}

function aHora(minutos: number): string {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
}

/** Domingo de Pascua (algoritmo de Meeus/Butcher) como YYYY-MM-DD. */
function domingoPascua(anio: number): Date {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(anio, mes - 1, dia, 12));
}

/** Festivos nacionales, autonómicos de Canarias e insulares de Tenerife con fecha fija. */
const FESTIVOS_FIJOS = new Set([
  '01-01', // Año Nuevo
  '01-06', // Reyes
  '02-02', // Virgen de Candelaria (Tenerife)
  '05-01', // Día del Trabajo
  '05-30', // Día de Canarias
  '08-15', // Asunción
  '10-12', // Fiesta Nacional
  '11-01', // Todos los Santos
  '12-06', // Constitución
  '12-08', // Inmaculada
  '12-25' // Navidad
]);

export function esFestivo(dia: string): boolean {
  if (FESTIVOS_FIJOS.has(dia.slice(5))) return true;
  const pascua = domingoPascua(Number(dia.slice(0, 4)));
  return [-3, -2].some(offset => {
    const fecha = new Date(pascua);
    fecha.setUTCDate(fecha.getUTCDate() + offset); // Jueves y Viernes Santo
    return fecha.toISOString().slice(0, 10) === dia;
  });
}

/** Tipo de día a efectos de tráfico: los domingos cuentan como festivo. */
export function tipoDiaTrafico(dia: string): TipoDiaTrafico {
  if (esFestivo(dia)) return 'festivo';
  const diaSemana = new Date(`${dia}T12:00:00.000Z`).getUTCDay();
  if (diaSemana === 0) return 'festivo';
  if (diaSemana === 6) return 'sabado';
  return 'laborable';
}

export function franjasTraficoZona(zona: ZonaTenerife, tipoDia: TipoDiaTrafico): FranjaTrafico[] {
  return (PATRONES[zona]?.[tipoDia] ?? []).map(([inicio, fin, factor, motivo]) => ({
    zona,
    inicio: aMinutos(inicio),
    fin: aMinutos(fin),
    factor,
    motivo
  }));
}

/** Franja de tráfico más desfavorable que afecta a un instante en alguna de las zonas dadas. */
export function franjaTraficoEn(
  dia: string,
  minuto: number,
  zonas: readonly (ZonaTenerife | undefined)[]
): FranjaTrafico | null {
  const tipo = tipoDiaTrafico(dia);
  let peor: FranjaTrafico | null = null;
  for (const zona of new Set(zonas.filter((z): z is ZonaTenerife => Boolean(z)))) {
    for (const franja of franjasTraficoZona(zona, tipo)) {
      if (minuto >= franja.inicio && minuto < franja.fin && (!peor || franja.factor > peor.factor)) {
        peor = franja;
      }
    }
  }
  return peor;
}

/** Multiplicador del tiempo de conducción al salir a esa hora entre esas zonas (≥ 1). */
export function factorTrafico(
  dia: string,
  minuto: number,
  zonas: readonly (ZonaTenerife | undefined)[]
): number {
  return franjaTraficoEn(dia, minuto, zonas)?.factor ?? 1;
}

export function nivelTrafico(factor: number): NivelTrafico {
  if (factor >= UMBRAL_DENSO) return 'denso';
  if (factor >= UMBRAL_MODERADO) return 'moderado';
  return 'fluido';
}

export interface FranjaPrevision {
  zona: ZonaTenerife;
  horaInicio: string;
  horaFin: string;
  nivel: NivelTrafico;
  motivo: string;
}

export interface PrevisionTraficoDia {
  fecha: string;
  tipoDia: TipoDiaTrafico;
  /** Peor nivel previsto en el día entre las zonas consultadas */
  nivel: NivelTrafico;
  franjas: FranjaPrevision[];
  consejo: string;
}

const CONSEJOS: Record<TipoDiaTrafico, string> = {
  laborable:
    'Día laborable: evita la TF-5 y la TF-1 en hora punta (07:00–09:30 y 17:00–19:30). Las rutas empiezan a partir de las 10:00 para esquivarla.',
  sabado:
    'Sábado: más afluencia en zonas comerciales y playas a media mañana. Conviene llegar pronto a los sitios más populares.',
  festivo:
    'Domingo o festivo: el Teide, Anaga, Teno y las playas del Sur se llenan a media mañana y el regreso por la TF-1 se carga por la tarde.'
};

/** Previsión de un día para mostrarla al crear una ruta. */
export function previsionTraficoDia(
  dia: string,
  zonas: readonly ZonaTenerife[] = ZONAS_TENERIFE
): PrevisionTraficoDia {
  const tipoDia = tipoDiaTrafico(dia);
  const franjas = zonas
    .flatMap(zona => franjasTraficoZona(zona, tipoDia))
    .filter(f => nivelTrafico(f.factor) !== 'fluido')
    .sort((a, b) => a.inicio - b.inicio || b.factor - a.factor || a.zona.localeCompare(b.zona));
  const peor = Math.max(1, ...franjas.map(f => f.factor));
  return {
    fecha: dia,
    tipoDia,
    nivel: nivelTrafico(peor),
    franjas: franjas.map(f => ({
      zona: f.zona,
      horaInicio: aHora(f.inicio),
      horaFin: aHora(f.fin),
      nivel: nivelTrafico(f.factor),
      motivo: f.motivo
    })),
    consejo: CONSEJOS[tipoDia]
  };
}

/** Factor medio de tráfico de una zona durante el horario de visitas (para elegir el mejor día). */
export function factorMedioZona(dia: string, zona: ZonaTenerife, desde = 10 * 60, hasta = 19 * 60): number {
  const total = hasta - desde;
  if (total <= 0) return 1;
  let extra = 0;
  for (const franja of franjasTraficoZona(zona, tipoDiaTrafico(dia))) {
    const solape = Math.min(hasta, franja.fin) - Math.max(desde, franja.inicio);
    if (solape > 0) extra += solape * (franja.factor - 1);
  }
  return 1 + extra / total;
}
