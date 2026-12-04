export const CATEGORIAS_TAXONOMIA = [
  'Playa',
  'Montaña',
  'Ocio Temático',
  'Monumentos y Naturaleza',
  'Deportes',
  'Relax',
  'Cultura',
  'Gastronomía',
] as const;

export type CategoriaTaxonomia = (typeof CATEGORIAS_TAXONOMIA)[number];

export const OPCIONES_COMPANIA = ['solo', 'pareja', 'amigos', 'familia'] as const;
export type Compania = (typeof OPCIONES_COMPANIA)[number];

export const OPCIONES_PRESUPUESTO = ['bajo', 'medio', 'alto'] as const;
export type Presupuesto = (typeof OPCIONES_PRESUPUESTO)[number];

export const OPCIONES_MOVILIDAD = ['reducida', 'estandar', 'alta'] as const;
export type NivelMovilidad = (typeof OPCIONES_MOVILIDAD)[number];

const SET_CATEGORIAS = new Set<string>(CATEGORIAS_TAXONOMIA);
const SET_COMPANIA = new Set<string>(OPCIONES_COMPANIA);

export const OPCIONES_ACCESIBILIDAD = ['alta', 'media', 'baja'] as const;
export type AccesibilidadLugar = (typeof OPCIONES_ACCESIBILIDAD)[number];

const SET_ACCESIBILIDAD = new Set<string>(OPCIONES_ACCESIBILIDAD);

export const ZONAS_TENERIFE = ['Norte', 'Sur', 'Anaga', 'Teide', 'Oeste'] as const;
export type ZonaTenerife = (typeof ZONAS_TENERIFE)[number];

const SET_ZONAS = new Set<string>(ZONAS_TENERIFE);

export function esZonaValida(valor: unknown): valor is ZonaTenerife {
  return typeof valor === 'string' && SET_ZONAS.has(valor);
}

const MAPA_COMPANIA_LEGACY: Record<string, Compania> = {
  Soltero: 'solo',
  'Solo/a': 'solo',
  Pareja: 'pareja',
  'Con amigos': 'amigos',
  'En familia': 'familia',
};

export interface PerfilViajeroNormalizado {
  gustos: CategoriaTaxonomia[];
  compania?: Compania;
  hijos?: boolean;
  presupuesto?: Presupuesto;
  nivelMovilidad?: NivelMovilidad;
}

export function esCategoriaValida(valor: unknown): valor is CategoriaTaxonomia {
  return typeof valor === 'string' && SET_CATEGORIAS.has(valor);
}

/** Filtra una lista dejando solo categorías válidas y sin duplicados (seguro para lecturas legacy). */
export function filtrarCategoriasValidas(valores: unknown): CategoriaTaxonomia[] {
  if (!Array.isArray(valores)) return [];
  const vistas = new Set<CategoriaTaxonomia>();
  for (const item of valores) {
    if (esCategoriaValida(item)) vistas.add(item);
  }
  return Array.from(vistas);
}

/**
 * Extrae compania e hijos si vienen mezclados en gustos (compatibilidad con perfiles antiguos)
 * y devuelve el resto de gustos deduplicados para que Mongoose valide contra el enum.
 */
export function normalizarEntradaPerfil(perfil: unknown): {
  gustos: string[];
  compania?: Compania;
  hijos?: boolean;
  presupuesto?: Presupuesto;
  nivelMovilidad?: NivelMovilidad;
} {
  if (!perfil || typeof perfil !== 'object') {
    return { gustos: [] };
  }

  const raw = perfil as Record<string, unknown>;
  const gustosRaw = Array.isArray(raw.gustos)
    ? raw.gustos.filter((g): g is string => typeof g === 'string' && g.trim() !== '')
    : [];

  let compania: Compania | undefined =
    typeof raw.compania === 'string' && SET_COMPANIA.has(raw.compania)
      ? (raw.compania as Compania)
      : undefined;

  let hijos: boolean | undefined = typeof raw.hijos === 'boolean' ? raw.hijos : undefined;

  const gustosLimpios: string[] = [];
  for (const item of gustosRaw) {
    if (item in MAPA_COMPANIA_LEGACY) {
      compania ??= MAPA_COMPANIA_LEGACY[item];
      continue;
    }
    if (item === 'Con Hijos') {
      hijos ??= true;
      continue;
    }
    if (item === 'Sin Hijos') {
      hijos ??= false;
      continue;
    }
    if (!gustosLimpios.includes(item)) {
      gustosLimpios.push(item);
    }
  }

  const resultado: {
    gustos: string[];
    compania?: Compania;
    hijos?: boolean;
    presupuesto?: Presupuesto;
    nivelMovilidad?: NivelMovilidad;
  } = { gustos: gustosLimpios };

  if (compania !== undefined) resultado.compania = compania;
  if (hijos !== undefined) resultado.hijos = hijos;
  if (raw.presupuesto !== undefined) resultado.presupuesto = raw.presupuesto as Presupuesto;
  if (raw.nivelMovilidad !== undefined) resultado.nivelMovilidad = raw.nivelMovilidad as NivelMovilidad;

  return resultado;
}

/** Normalización segura para lecturas (elimina cualquier categoría legacy inválida). */
export function normalizarPerfilLectura(perfil: unknown): PerfilViajeroNormalizado {
  const entrada = normalizarEntradaPerfil(perfil);
  return {
    ...entrada,
    gustos: filtrarCategoriasValidas(entrada.gustos),
  };
}

export function esAccesibilidadValida(valor: unknown): valor is AccesibilidadLugar {
  return typeof valor === 'string' && SET_ACCESIBILIDAD.has(valor);
}

/** Factor (0..1) según compatibilidad entre el presupuesto del lugar y el del usuario. */
export function factorPresupuesto(
  lugarPresupuesto?: Presupuesto,
  perfilPresupuesto?: Presupuesto
): number {
  if (!lugarPresupuesto || !perfilPresupuesto || perfilPresupuesto === 'alto') return 1;
  if (perfilPresupuesto === 'bajo') {
    if (lugarPresupuesto === 'alto') return 0.45;
    if (lugarPresupuesto === 'medio') return 0.75;
    return 1;
  }
  return lugarPresupuesto === 'alto' ? 0.65 : 1;
}

/** Factor (0..1) según compatibilidad entre la accesibilidad del lugar y la movilidad del usuario. */
export function factorAccesibilidad(
  lugarAccesibilidad?: AccesibilidadLugar,
  nivelMovilidad?: NivelMovilidad
): number {
  if (!lugarAccesibilidad || !nivelMovilidad || nivelMovilidad === 'alta') return 1;
  if (nivelMovilidad === 'reducida') {
    if (lugarAccesibilidad === 'baja') return 0.15;
    if (lugarAccesibilidad === 'media') return 0.6;
    return 1;
  }
  return lugarAccesibilidad === 'baja' ? 0.85 : 1;
}

/** Expresión de agregación MongoDB equivalente a factorPresupuesto. */
export function exprFactorPresupuesto(campo: string, perfilPresupuesto?: Presupuesto) {
  if (!perfilPresupuesto || perfilPresupuesto === 'alto') return 1;
  if (perfilPresupuesto === 'bajo') {
    return {
      $switch: {
        branches: [
          { case: { $eq: [campo, 'alto'] }, then: 0.45 },
          { case: { $eq: [campo, 'medio'] }, then: 0.75 }
        ],
        default: 1
      }
    };
  }
  return { $cond: [{ $eq: [campo, 'alto'] }, 0.65, 1] };
}

/** Expresión de agregación MongoDB equivalente a factorAccesibilidad. */
export function exprFactorAccesibilidad(campo: string, nivelMovilidad?: NivelMovilidad) {
  if (!nivelMovilidad || nivelMovilidad === 'alta') return 1;
  if (nivelMovilidad === 'reducida') {
    return {
      $switch: {
        branches: [
          { case: { $eq: [campo, 'baja'] }, then: 0.15 },
          { case: { $eq: [campo, 'media'] }, then: 0.6 }
        ],
        default: 1
      }
    };
  }
  return { $cond: [{ $eq: [campo, 'baja'] }, 0.85, 1] };
}