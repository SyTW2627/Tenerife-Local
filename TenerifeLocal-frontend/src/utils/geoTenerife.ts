/**
 * Geografía de Tenerife para el mapa de rutas (sin red ni dependencias).
 *
 * Las rutas nuevas guardan las coordenadas de cada parada y se usan tal cual. Las rutas
 * antiguas (o paradas sin ubicación conocida) se sitúan buscando en su título y
 * ubicación nombres de lugares y municipios conocidos. Si no hay coincidencia se usa el
 * centro de la zona del día (ubicación aproximada) y, si tampoco hay zona, la parada se
 * deja fuera del mapa indicándolo.
 *
 * Las coordenadas son aproximadas (precisión de unos cientos de metros): bastan para un
 * mapa esquemático de la isla, no para navegar. Para eso está el enlace a Google Maps.
 */
import type { ActividadRuta } from '@/stores/rutas'

export interface Coordenadas {
  lat: number
  lng: number
}

/** lugar: punto concreto · municipio: núcleo urbano · zona: centro de la comarca */
export type PrecisionUbicacion = 'lugar' | 'municipio' | 'zona'

export interface UbicacionResuelta extends Coordenadas {
  precision: PrecisionUbicacion
  /** Nombre del sitio con el que se ha situado (p. ej. "Garachico" o "zona Norte") */
  referencia: string
}

/** Parada de un día con su ubicación resuelta (o null si no se ha podido situar) */
export interface ParadaMapa {
  indice: number
  actividad: ActividadRuta
  ubicacion: UbicacionResuelta | null
}

type Entrada = [nombre: string, lat: number, lng: number, alias?: string[]]

// ------------------------------------------------------------------ Lugares conocidos
const LUGARES: Entrada[] = [
  ['Teide', 28.2724, -16.6425, ['pico del teide', 'teide', 'parque nacional del teide']],
  ['Teleférico del Teide', 28.2553, -16.6196, ['teleferico']],
  ['Roques de García', 28.2238, -16.6296, ['roques de garcia', 'roque cinchado']],
  ['Las Cañadas', 28.2253, -16.6288, ['las canadas', 'canadas del teide', 'parador']],
  ['Paisaje Lunar', 28.1635, -16.5948, ['paisaje lunar']],
  ['Masca', 28.2938, -16.8418, ['masca', 'barranco de masca']],
  ['Acantilados de Los Gigantes', 28.2466, -16.8417, ['los gigantes', 'acantilados']],
  ['Punta de Teno', 28.3424, -16.9203, ['punta de teno', 'faro de teno', 'teno']],
  ['Charco de la Laja', 28.3971, -16.6641, ['charco de la laja']],
  ['Charco del Viento', 28.3992, -16.6733, ['charco del viento']],
  ['Charco de La Araña', 28.3746, -16.8178, ['charco de la arana']],
  ['El Caletón', 28.3735, -16.7646, ['el caleton', 'piscinas de garachico']],
  ['Restaurante El Burgado', 28.3755, -16.8632, ['restaurante el burgado', 'el burgado']],
  ['Loro Parque', 28.4093, -16.5644, ['loro parque']],
  ['Lago Martiánez', 28.4169, -16.5404, ['lago martianez', 'martianez']],
  ['Playa Jardín', 28.4142, -16.5612, ['playa jardin']],
  ['Barrio de La Ranilla', 28.4163, -16.5529, ['barrio de la ranilla', 'la ranilla']],
  ['Mirador de Humboldt', 28.3998, -16.4953, ['humboldt']],
  ['Mirador de La Quinta', 28.4268, -16.4959, ['mirador de la quinta']],
  ['Guachinche El Primero', 28.4255, -16.4912, ['guachinche el primero']],
  ['Guachinche La Huerta de Ana y Eva', 28.4452, -16.4533, ['la huerta de ana y eva']],
  ['Bodegas Monje', 28.4774, -16.4256, ['bodegas monje']],
  [
    'Mercado del Agricultor de Tacoronte',
    28.4806,
    -16.4163,
    ['mercado del agricultor de tacoronte'],
  ],
  ['Siam Park', 28.0723, -16.7259, ['siam park']],
  ['Playa del Duque', 28.092, -16.7404, ['playa del duque']],
  ['La Caleta de Adeje', 28.0998, -16.7518, ['la caleta de adeje', 'la caleta']],
  ['El Puertito de Adeje', 28.1127, -16.7678, ['puertito de adeje', 'el puertito']],
  ['Auditorio de Adeje', 28.1204, -16.729, ['auditorio de adeje']],
  ['Restaurante El Cine', 28.0509, -16.7197, ['restaurante el cine']],
  ['Tasca Tierras del Sur', 28.1225, -16.5767, ['tasca tierras del sur', 'tierras del sur']],
  ['Montaña Roja', 28.0337, -16.55, ['montana roja', 'playa de la tejita', 'la tejita']],
  ['Tajao', 28.1178, -16.4832, ['san miguel de tajao', 'tajao']],
  ['Los Roques de Fasnia', 28.2345, -16.4152, ['los roques de fasnia', 'roques de fasnia']],
  [
    'Malpaís de Güímar y El Puertito',
    28.2992,
    -16.373,
    ['malpais de guimar', 'el puertito de guimar', 'puertito de guimar'],
  ],
  ['Pirámides de Güímar', 28.3201, -16.4136, ['piramides de guimar', 'piramides']],
  [
    'Basílica de Candelaria',
    28.3524,
    -16.3711,
    [
      'basilica de candelaria',
      'basilica y paseo maritimo de candelaria',
      'plaza de la patrona de canarias',
    ],
  ],
  ['Playa de Las Teresitas', 28.5083, -16.1866, ['las teresitas', 'teresitas']],
  ['Playa de Las Gaviotas', 28.5112, -16.1779, ['las gaviotas']],
  ['Benijo', 28.5762, -16.1882, ['benijo']],
  ['Almáciga', 28.5733, -16.199, ['almaciga']],
  ['Roque de las Bodegas', 28.5694, -16.2043, ['roque de las bodegas']],
  ['Taganana', 28.568, -16.218, ['taganana']],
  ['Chamorga', 28.569, -16.153, ['chamorga']],
  ['Faro de Anaga', 28.577, -16.138, ['faro de anaga']],
  ['Cruz del Carmen', 28.531, -16.28, ['cruz del carmen']],
  ['Pico del Inglés', 28.531, -16.265, ['pico del ingles']],
  ['Chinamada', 28.56, -16.295, ['chinamada']],
  ['Igueste de San Andrés', 28.53, -16.16, ['igueste']],
  ['Bosque de La Esperanza', 28.447, -16.369, ['la esperanza', 'bosque de la esperanza']],
  [
    'Mercado de Nuestra Señora de África',
    28.4631,
    -16.256,
    ['nuestra senora de africa', 'mercado de africa', 'la recova'],
  ],
  ['Auditorio de Tenerife', 28.456, -16.251, ['auditorio de tenerife', 'auditorio adan martin']],
  [
    'Estadio Heliodoro Rodríguez López',
    28.4631,
    -16.2606,
    ['heliodoro rodriguez lopez', 'estadio heliodoro'],
  ],
  ['Parque García Sanabria', 28.472, -16.252, ['garcia sanabria']],
  [
    'Casco Histórico de Adeje',
    28.1225,
    -16.7258,
    ['plaza de espana adeje', 'casco historico de adeje'],
  ],
  ['Plaza de España', 28.468, -16.248, ['plaza de espana']],
  ['Plaza de la Candelaria', 28.4673, -16.2493, ['plaza de la candelaria']],
  ['Palmetum', 28.456, -16.257, ['palmetum']],
  ['TEA Tenerife Espacio de las Artes', 28.465, -16.254, ['tea tenerife', 'espacio de las artes']],
  ['Museo de la Naturaleza y Arqueología', 28.464, -16.25, ['museo de la naturaleza']],
  ['Plaza del Cristo', 28.4925, -16.313, ['plaza del cristo', 'casco historico de la laguna']],
  ['Ex-Convento de Santo Domingo', 28.4864, -16.3106, ['ex convento de santo domingo']],
  ['La Bowie', 28.4876, -16.3173, ['la bowie']],
  ['Tasca El Obispado', 28.4892, -16.3156, ['tasca el obispado', 'el obispado']],
  ['Plaza del Adelantado', 28.488, -16.314, ['plaza del adelantado']],
  ['Catedral de La Laguna', 28.4882, -16.315, ['catedral de la laguna']],
  ['Piscinas de Bajamar', 28.5555, -16.3475, ['piscinas de bajamar']],
  ['Drago Milenario', 28.3665, -16.7205, ['drago milenario', 'parque del drago']],
  ['Barranco del Infierno', 28.129, -16.723, ['barranco del infierno']],
  ['Casa de los Balcones', 28.3905, -16.5215, ['casa de los balcones']],
  ['Jardín Botánico del Puerto de la Cruz', 28.411, -16.536, ['jardin botanico']],
  ['Plaza del Charco', 28.416, -16.55, ['plaza del charco']],
  ['Playa del Bollullo', 28.408, -16.516, ['bollullo']],
  ['Playa del Socorro', 28.399, -16.605, ['playa del socorro']],
  ['Playa de la Arena', 28.228, -16.844, ['playa de la arena']],
  ['Playa de Fañabé', 28.087, -16.737, ['fanabe']],
  ['Playa de Troya', 28.071, -16.733, ['playa de troya']],
  ['Playa del Camisón', 28.063, -16.734, ['playa del camison']],
  ['Playa de Las Vistas', 28.048, -16.72, ['playa de las vistas']],
  ['Teatro Leal', 28.4875, -16.3135, ['teatro leal']],
  [
    'Museo de la Ciencia y el Cosmos',
    28.481,
    -16.307,
    ['museo de la ciencia', 'ciencia y el cosmos'],
  ],
]

// ------------------------------------------------------------- Municipios y núcleos
const MUNICIPIOS: Entrada[] = [
  ['Santa Cruz de Tenerife', 28.4636, -16.2518, ['santa cruz']],
  ['San Cristóbal de La Laguna', 28.4874, -16.3159, ['la laguna', 'san cristobal de la laguna']],
  ['Puerto de la Cruz', 28.414, -16.548, ['puerto de la cruz']],
  ['La Orotava', 28.3906, -16.5236, ['orotava']],
  ['Los Realejos', 28.3836, -16.5833, ['los realejos', 'realejos']],
  ['Icod de los Vinos', 28.3673, -16.7194, ['icod']],
  ['Garachico', 28.373, -16.764, ['garachico']],
  ['Los Silos', 28.3664, -16.815, ['los silos']],
  ['Buenavista del Norte', 28.3741, -16.8597, ['buenavista']],
  ['El Tanque', 28.364, -16.787, ['el tanque']],
  ['San Juan de la Rambla', 28.393, -16.651, ['san juan de la rambla']],
  ['La Guancha', 28.373, -16.652, ['la guancha']],
  ['Santa Úrsula', 28.425, -16.489, ['santa ursula']],
  ['La Victoria de Acentejo', 28.433, -16.462, ['la victoria']],
  ['La Matanza de Acentejo', 28.452, -16.447, ['la matanza']],
  ['El Sauzal', 28.479, -16.431, ['el sauzal', 'sauzal']],
  ['Tacoronte', 28.478, -16.41, ['tacoronte']],
  ['Mesa del Mar', 28.507, -16.417, ['mesa del mar']],
  ['Tegueste', 28.517, -16.339, ['tegueste']],
  ['Valle de Guerra', 28.525, -16.385, ['valle de guerra']],
  ['Tejina', 28.534, -16.36, ['tejina']],
  ['Bajamar', 28.555, -16.347, ['bajamar']],
  ['Punta del Hidalgo', 28.572, -16.327, ['punta del hidalgo']],
  ['San Andrés', 28.505, -16.193, ['san andres']],
  ['El Rosario', 28.437, -16.36, ['el rosario']],
  ['Candelaria', 28.354, -16.37, ['candelaria']],
  ['Arafo', 28.339, -16.418, ['arafo']],
  ['Güímar', 28.315, -16.411, ['guimar']],
  ['Fasnia', 28.237, -16.438, ['fasnia']],
  ['Arico', 28.169, -16.477, ['arico']],
  ['Poris de Abona', 28.159, -16.432, ['poris']],
  ['Abades', 28.142, -16.44, ['abades']],
  ['Granadilla de Abona', 28.119, -16.577, ['granadilla']],
  ['El Médano', 28.045, -16.537, ['el medano', 'medano']],
  ['Los Abrigos', 28.032, -16.592, ['los abrigos']],
  ['Golf del Sur', 28.028, -16.611, ['golf del sur']],
  ['Las Galletas', 28.0085, -16.6539, ['las galletas']],
  ['San Miguel de Abona', 28.098, -16.617, ['san miguel de abona']],
  ['Vilaflor', 28.157, -16.636, ['vilaflor']],
  ['Arona', 28.099, -16.68, ['arona']],
  ['Los Cristianos', 28.051, -16.717, ['los cristianos']],
  ['Playa de las Américas', 28.059, -16.73, ['playa de las americas', 'las americas']],
  ['Costa Adeje', 28.084, -16.733, ['costa adeje']],
  ['Adeje', 28.122, -16.726, ['adeje']],
  ['Callao Salvaje', 28.111, -16.776, ['callao salvaje']],
  ['Playa Paraíso', 28.119, -16.776, ['playa paraiso']],
  ['Guía de Isora', 28.211, -16.779, ['guia de isora']],
  ['Alcalá', 28.205, -16.824, ['alcala']],
  ['Puerto de Santiago', 28.238, -16.842, ['puerto de santiago']],
  ['Santiago del Teide', 28.2967, -16.815, ['santiago del teide']],
]

// ------------------------------------------------------- Zonas (respaldo aproximado)
export const CENTROS_ZONA: Record<string, Coordenadas> = {
  Norte: { lat: 28.395, lng: -16.56 },
  Sur: { lat: 28.075, lng: -16.66 },
  Anaga: { lat: 28.54, lng: -16.22 },
  Teide: { lat: 28.245, lng: -16.635 },
  Oeste: { lat: 28.3, lng: -16.83 },
}

/** Rectángulo que contiene la isla: vista por defecto del mapa ([sur, oeste], [norte, este]) */
export const LIMITES_TENERIFE: [[number, number], [number, number]] = [
  [27.99, -16.93],
  [28.59, -16.11],
]

/** Dónde se rotula cada zona en el mapa (algo apartado de los núcleos más habituales) */
export const ETIQUETAS_ZONA: Record<string, Coordenadas> = {
  Norte: { lat: 28.35, lng: -16.6 },
  Sur: { lat: 28.135, lng: -16.66 },
  Anaga: { lat: 28.552, lng: -16.245 },
  Teide: { lat: 28.225, lng: -16.56 },
  Oeste: { lat: 28.31, lng: -16.875 },
}

/** Contorno simplificado de la costa (lng, lat), en sentido horario desde Anaga */
export const COSTA_TENERIFE: [number, number][] = [
  [-16.13, 28.585],
  [-16.16, 28.53],
  [-16.192, 28.503],
  [-16.245, 28.462],
  [-16.32, 28.405],
  [-16.37, 28.352],
  [-16.385, 28.29],
  [-16.42, 28.22],
  [-16.43, 28.158],
  [-16.468, 28.11],
  [-16.537, 28.04],
  [-16.55, 28.025],
  [-16.59, 28.028],
  [-16.612, 28.018],
  [-16.66, 28.005],
  [-16.695, 27.998],
  [-16.717, 28.044],
  [-16.735, 28.058],
  [-16.755, 28.096],
  [-16.78, 28.115],
  [-16.828, 28.203],
  [-16.845, 28.236],
  [-16.847, 28.26],
  [-16.862, 28.29],
  [-16.923, 28.345],
  [-16.865, 28.38],
  [-16.815, 28.373],
  [-16.765, 28.378],
  [-16.72, 28.38],
  [-16.655, 28.396],
  [-16.59, 28.407],
  [-16.548, 28.42],
  [-16.49, 28.44],
  [-16.462, 28.452],
  [-16.43, 28.49],
  [-16.417, 28.511],
  [-16.385, 28.537],
  [-16.347, 28.56],
  [-16.325, 28.58],
  [-16.29, 28.572],
  [-16.215, 28.577],
  [-16.185, 28.583],
]

// --------------------------------------------------------------------- Resolución

export function normalizar(texto: string) {
  return ` ${texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `
}

interface Candidato {
  nombre: string
  coordenadas: Coordenadas
  precision: Exclude<PrecisionUbicacion, 'zona'>
  alias: string[]
}

const CANDIDATOS: Candidato[] = [
  ...LUGARES.map(([nombre, lat, lng, alias]) => ({
    nombre,
    coordenadas: { lat, lng },
    precision: 'lugar' as const,
    alias: [nombre, ...(alias ?? [])].map((a) => normalizar(a).trim()),
  })),
  ...MUNICIPIOS.map(([nombre, lat, lng, alias]) => ({
    nombre,
    coordenadas: { lat, lng },
    precision: 'municipio' as const,
    alias: [nombre, ...(alias ?? [])].map((a) => normalizar(a).trim()),
  })),
]

/**
 * Mejor coincidencia en un texto. Se descartan las coincidencias contenidas en otra más
 * larga («Teide» dentro de «Santiago del Teide») y, entre las restantes, gana la más
 * precisa (lugar antes que municipio) y, a igualdad, la más larga.
 */
export function buscarSitio(texto: string): UbicacionResuelta | null {
  const norm = normalizar(texto)
  const coincidencias: { candidato: Candidato; inicio: number; fin: number }[] = []
  for (const candidato of CANDIDATOS) {
    for (const alias of candidato.alias) {
      if (!alias) continue
      let desde = norm.indexOf(` ${alias} `)
      while (desde !== -1) {
        coincidencias.push({ candidato, inicio: desde + 1, fin: desde + 1 + alias.length })
        desde = norm.indexOf(` ${alias} `, desde + 1)
      }
    }
  }

  const validas = coincidencias.filter(
    (c) =>
      !coincidencias.some(
        (otra) =>
          otra !== c &&
          otra.inicio <= c.inicio &&
          otra.fin >= c.fin &&
          otra.fin - otra.inicio > c.fin - c.inicio,
      ),
  )
  validas.sort(
    (a, b) =>
      Number(b.candidato.precision === 'lugar') - Number(a.candidato.precision === 'lugar') ||
      b.fin - b.inicio - (a.fin - a.inicio),
  )
  const mejor = validas[0]?.candidato
  return mejor
    ? { ...mejor.coordenadas, precision: mejor.precision, referencia: mejor.nombre }
    : null
}

/**
 * Sitúa una parada: coordenadas guardadas por el planificador, lugar o municipio conocido
 * en título/ubicación, o centro de la zona
 */
export function resolverParada(actividad: ActividadRuta, zona?: string): UbicacionResuelta | null {
  if (actividad.coordenadas && dentroDeTenerife(actividad.coordenadas)) {
    return { ...actividad.coordenadas, precision: 'lugar', referencia: actividad.titulo }
  }
  const encontrado = buscarSitio(`${actividad.titulo} · ${actividad.ubicacion ?? ''}`)
  if (encontrado) return encontrado
  const centro = zona ? CENTROS_ZONA[zona] : undefined
  return centro ? { ...centro, precision: 'zona', referencia: `zona ${zona}` } : null
}

// --------------------------------------------------------------------- Proyección

const LAT_MEDIA = 28.29
const ESCALA_LNG = Math.cos((LAT_MEDIA * Math.PI) / 180)
const LIMITES = { norte: 28.6, sur: 27.98, oeste: -16.94, este: -16.11 }

/** Tamaño del lienzo SVG en unidades (1 unidad ≈ 1/1000 de grado de latitud) */
export const LIENZO = {
  ancho: Math.round((LIMITES.este - LIMITES.oeste) * ESCALA_LNG * 1000),
  alto: Math.round((LIMITES.norte - LIMITES.sur) * 1000),
}

export function proyectar({ lat, lng }: Coordenadas) {
  return {
    x: (lng - LIMITES.oeste) * ESCALA_LNG * 1000,
    y: (LIMITES.norte - lat) * 1000,
  }
}

export function dentroDeTenerife({ lat, lng }: Coordenadas) {
  return lat >= LIMITES.sur && lat <= LIMITES.norte && lng >= LIMITES.oeste && lng <= LIMITES.este
}

export const RUTA_COSTA = `${COSTA_TENERIFE.map(([lng, lat], i) => {
  const { x, y } = proyectar({ lat, lng })
  return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
}).join(' ')} Z`

export interface Vista {
  x: number
  y: number
  ancho: number
  alto: number
}

/**
 * Encuadre del mapa para unos puntos: su caja con margen, sin acercarse más de `anchoMinimo`
 * (para no perder la costa como referencia) ni alejarse más que la isla entera, con la
 * proporción del lienzo completo. Sin puntos, se ve toda la isla.
 */
export function encuadrar(
  puntos: { x: number; y: number }[],
  { margen = 60, anchoMinimo = 200 } = {},
): Vista {
  const completo = { x: 0, y: 0, ancho: LIENZO.ancho, alto: LIENZO.alto }
  if (!puntos.length) return completo
  const proporcion = LIENZO.ancho / LIENZO.alto
  const xs = puntos.map((p) => p.x)
  const ys = puntos.map((p) => p.y)
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ]

  let ancho = Math.max(
    maxX - minX + 2 * margen,
    anchoMinimo,
    (maxY - minY + 2 * margen) * proporcion,
  )
  ancho = Math.min(ancho, LIENZO.ancho)
  const alto = ancho / proporcion
  // Centrado en el recorrido; puede salirse del lienzo (fuera solo hay mar)
  return {
    x: (minX + maxX) / 2 - ancho / 2,
    y: (minY + maxY) / 2 - alto / 2,
    ancho,
    alto,
  }
}

/**
 * Separa los puntos más cercanos que `distancia` (p. ej. una parada situada en el centro
 * de su zona junto a otra real) repartiéndolos en un pequeño círculo alrededor de su
 * centro, para que todos los marcadores se vean y se puedan pulsar.
 */
export function separarSolapados<T extends { x: number; y: number }>(
  puntos: T[],
  { distancia = 6, radio = 14 } = {},
) {
  const grupos: { x: number; y: number; indices: number[] }[] = []
  puntos.forEach((p, i) => {
    const grupo = grupos.find((g) => Math.hypot(g.x - p.x, g.y - p.y) < distancia)
    if (grupo) {
      grupo.indices.push(i)
      grupo.x = grupo.indices.reduce((t, j) => t + puntos[j]!.x, 0) / grupo.indices.length
      grupo.y = grupo.indices.reduce((t, j) => t + puntos[j]!.y, 0) / grupo.indices.length
    } else {
      grupos.push({ x: p.x, y: p.y, indices: [i] })
    }
  })
  const resultado = puntos.map((p) => ({ ...p }))
  for (const grupo of grupos) {
    if (grupo.indices.length < 2) continue
    grupo.indices.forEach((indice, n) => {
      const angulo = (2 * Math.PI * n) / grupo.indices.length - Math.PI / 2
      resultado[indice]!.x = grupo.x + Math.cos(angulo) * radio
      resultado[indice]!.y = grupo.y + Math.sin(angulo) * radio
    })
  }
  return resultado
}
