export const OPCIONES_ENTORNO = ['Playa', 'Montaña'] as const
export const OPCIONES_OCIO = ['Ocio Temático', 'Monumentos y Naturaleza'] as const
export const OPCIONES_ACTIVIDADES = ['Deportes', 'Relax', 'Cultura', 'Gastronomía'] as const

export const CATEGORIAS_TAXONOMIA = [
  ...OPCIONES_ENTORNO,
  ...OPCIONES_OCIO,
  ...OPCIONES_ACTIVIDADES,
] as const

export type CategoriaTaxonomia = (typeof CATEGORIAS_TAXONOMIA)[number]

export const OPCIONES_COMPANIA = ['solo', 'pareja', 'amigos', 'familia'] as const
export type Compania = (typeof OPCIONES_COMPANIA)[number]

export const ETIQUETAS_COMPANIA: Record<Compania, string> = {
  solo: 'Solo/a',
  pareja: 'En pareja',
  amigos: 'Con amigos',
  familia: 'En familia',
}

const SET_CATEGORIAS = new Set<string>(CATEGORIAS_TAXONOMIA)
const SET_COMPANIA = new Set<string>(OPCIONES_COMPANIA)

export const ZONAS_TENERIFE = ['Norte', 'Sur', 'Anaga', 'Teide', 'Oeste'] as const
export type ZonaTenerife = (typeof ZONAS_TENERIFE)[number]

const MAPA_COMPANIA_LEGACY: Record<string, Compania> = {
  Soltero: 'solo',
  'Solo/a': 'solo',
  Pareja: 'pareja',
  'Con amigos': 'amigos',
  'En familia': 'familia',
}

export const OPCIONES_PRESUPUESTO = ['bajo', 'medio', 'alto'] as const
export type Presupuesto = (typeof OPCIONES_PRESUPUESTO)[number]

export const ETIQUETAS_PRESUPUESTO: Record<Presupuesto, string> = {
  bajo: 'Económico / Gratuito',
  medio: 'Medio',
  alto: 'Alto',
}

export const OPCIONES_ACCESIBILIDAD = ['alta', 'media', 'baja'] as const
export type AccesibilidadLugar = (typeof OPCIONES_ACCESIBILIDAD)[number]

export const ETIQUETAS_ACCESIBILIDAD: Record<AccesibilidadLugar, string> = {
  alta: 'Alta (apto movilidad reducida)',
  media: 'Media (accesibilidad estándar)',
  baja: 'Baja (terreno exigente / senderos)',
}

export function esCategoriaValida(valor: unknown): valor is CategoriaTaxonomia {
  return typeof valor === 'string' && SET_CATEGORIAS.has(valor)
}

export function esCompaniaValida(valor: unknown): valor is Compania {
  return typeof valor === 'string' && SET_COMPANIA.has(valor)
}

/** Limpia perfiles antiguos donde compania o hijos venían metidos en gustos. */
export function normalizarPerfilCliente(perfil?: {
  gustos?: string[]
  compania?: Compania
  hijos?: boolean
  presupuesto?: 'bajo' | 'medio' | 'alto'
  nivelMovilidad?: 'reducida' | 'estandar' | 'alta'
}) {
  const gustosRaw = Array.isArray(perfil?.gustos) ? perfil.gustos : []
  let compania: Compania | undefined = esCompaniaValida(perfil?.compania)
    ? perfil?.compania
    : undefined
  let hijos: boolean | undefined = typeof perfil?.hijos === 'boolean' ? perfil.hijos : undefined

  const gustos: CategoriaTaxonomia[] = []
  for (const item of gustosRaw) {
    if (item in MAPA_COMPANIA_LEGACY) {
      compania ??= MAPA_COMPANIA_LEGACY[item]
      continue
    }
    if (item === 'Con Hijos') {
      hijos ??= true
      continue
    }
    if (item === 'Sin Hijos') {
      hijos ??= false
      continue
    }
    if (esCategoriaValida(item) && !gustos.includes(item)) {
      gustos.push(item)
    }
  }

  return {
    gustos,
    compania,
    hijos,
    presupuesto: perfil?.presupuesto,
    nivelMovilidad: perfil?.nivelMovilidad,
  }
}