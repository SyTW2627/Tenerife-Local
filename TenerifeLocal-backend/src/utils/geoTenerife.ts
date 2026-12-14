export interface Coordenadas {
  lat: number;
  lng: number;
}

type EntradaGeo = [lat: number, lng: number, alias: string[]];

const LUGARES_GEO: EntradaGeo[] = [
  [28.2724, -16.6425, ['p n del teide', 'parque nacional del teide', 'pico del teide', 'teide']],
  [28.157, -16.636, ['vilaflor de chasna', 'paisaje lunar', 'vilaflor']],
  [28.531, -16.28, ['parque rural de anaga', 'cruz del carmen']],
  [28.568, -16.218, ['caserio de taganana', 'taganana']],
  [28.5757, -16.1864, ['playa de benijo', 'benijo']],
  [28.5713, -16.1997, ['almaciga', 'playa de almaciga']],
  [28.5694, -16.2043, ['roque de las bodegas', 'casa africa']],
  [28.4925, -16.313, ['plaza del cristo', 'casco historico de la laguna']],
  [28.4875, -16.3135, ['teatro leal']],
  [28.4864, -16.3106, ['ex convento de santo domingo']],
  [28.4876, -16.3173, ['la bowie']],
  [28.4892, -16.3156, ['tasca el obispado', 'el obispado']],
  [28.456, -16.251, ['auditorio de tenerife', 'auditorio adan martin']],
  [28.468, -16.248, ['plaza de espana y alameda', 'plaza de espana santa cruz']],
  [28.472, -16.252, ['parque garcia sanabria', 'garcia sanabria']],
  [28.4631, -16.256, ['mercado de nuestra senora de africa', 'la recova']],
  [28.4631, -16.2606, ['heliodoro rodriguez lopez', 'estadio heliodoro']],
  [28.4806, -16.4163, ['mercado del agricultor de tacoronte']],
  [28.4774, -16.4256, ['bodegas monje']],
  [28.4452, -16.4533, ['la huerta de ana y eva']],
  [28.4255, -16.4912, ['guachinche el primero']],
  [28.4268, -16.4959, ['mirador de la quinta']],
  [28.3906, -16.5236, ['casco historico y jardines de la orotava', 'la orotava']],
  [28.4163, -16.5529, ['barrio de la ranilla', 'la ranilla']],
  [28.3992, -16.6733, ['charco del viento']],
  [28.3735, -16.7646, ['el caleton', 'garachico']],
  [28.3746, -16.8178, ['charco de la arana']],
  [28.3755, -16.8632, ['restaurante el burgado', 'el burgado']],
  [28.3424, -16.9203, ['punta de teno']],
  [28.2967, -16.815, ['santiago del teide', 'sendero de los almendros']],
  [28.211, -16.779, ['guia de isora', 'barranco de erques']],
  [28.3524, -16.3711, ['basilica y paseo maritimo de candelaria', 'basilica de candelaria', 'candelaria']],
  [28.2992, -16.373, ['malpais de guimar', 'el puertito de guimar', 'puertito de guimar']],
  [28.2345, -16.4152, ['los roques de fasnia', 'fasnia']],
  [28.1178, -16.4832, ['san miguel de tajao', 'tajao']],
  [28.1225, -16.5767, ['tasca tierras del sur']],
  [28.0337, -16.55, ['playa de la tejita', 'montana roja', 'el medano']],
  [28.099, -16.68, ['casco historico de arona']],
  [28.0509, -16.7197, ['restaurante el cine']],
  [28.051, -16.717, ['los cristianos']],
  [28.0085, -16.6539, ['las galletas']],
  [28.059, -16.73, ['playa de las americas', 'las americas']],
  [28.1225, -16.7258, ['casco historico de adeje', 'barranco del infierno', 'plaza de espana adeje']],
  [28.1204, -16.729, ['auditorio de adeje']],
  [28.0998, -16.7518, ['la caleta de adeje']]
];

/**
 * Municipios: solo se usan como respaldo si el texto no nombra ningún sitio concreto.
 * Antes competían por longitud de alias y «Santa Cruz de Tenerife» en la dirección
 * ganaba a «Roque de las Bodegas», situando Taganana en el centro de la capital.
 */
const MUNICIPIOS_GEO: EntradaGeo[] = [
  [28.4874, -16.3159, ['san cristobal de la laguna', 'la laguna']],
  [28.4636, -16.2518, ['santa cruz de tenerife', 'santa cruz']],
  [28.414, -16.548, ['puerto de la cruz']],
  [28.478, -16.41, ['tacoronte']],
  [28.479, -16.431, ['el sauzal']],
  [28.452, -16.447, ['la matanza']],
  [28.425, -16.489, ['santa ursula']],
  [28.373, -16.652, ['la guancha']],
  [28.3673, -16.7194, ['icod de los vinos', 'icod']],
  [28.3664, -16.815, ['los silos']],
  [28.3741, -16.8597, ['buenavista del norte', 'buenavista']],
  [28.315, -16.411, ['guimar']],
  [28.1225, -16.5767, ['granadilla de abona', 'granadilla']],
  [28.169, -16.477, ['arico']],
  [28.122, -16.726, ['adeje']],
  [28.099, -16.68, ['arona']]
];

function normalizarGeo(texto: string): string {
  return ` ${texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;
}

function mejorCoincidencia(norm: string, tabla: EntradaGeo[]): Coordenadas | null {
  let mejor: { coords: Coordenadas; longitud: number } | null = null;
  for (const [lat, lng, aliases] of tabla) {
    for (const alias of aliases) {
      if (norm.includes(` ${alias} `) && (!mejor || alias.length > mejor.longitud)) {
        mejor = { coords: { lat, lng }, longitud: alias.length };
      }
    }
  }
  return mejor?.coords ?? null;
}

/** Límites aproximados de Tenerife: descartan coordenadas erróneas (de otra isla, 0,0…). */
const LIMITES_TENERIFE = { norte: 28.62, sur: 27.98, oeste: -16.95, este: -16.1 };

export function dentroDeTenerife(valor: unknown): valor is Coordenadas {
  if (!valor || typeof valor !== 'object') return false;
  const { lat, lng } = valor as Record<string, unknown>;
  return (
    typeof lat === 'number' && typeof lng === 'number' &&
    lat >= LIMITES_TENERIFE.sur && lat <= LIMITES_TENERIFE.norte &&
    lng >= LIMITES_TENERIFE.oeste && lng <= LIMITES_TENERIFE.este
  );
}

/**
 * Resuelve coordenadas aproximadas a partir del nombre y dirección de un lugar de
 * Tenerife: primero sitios concretos y, solo si no hay ninguno, el municipio.
 */
export function resolverCoordenadasTexto(nombre?: string, direccion?: string): Coordenadas | null {
  const combinado = `${nombre ?? ''} ${direccion ?? ''}`.trim();
  if (!combinado) return null;
  const norm = normalizarGeo(combinado);
  return mejorCoincidencia(norm, LUGARES_GEO) ?? mejorCoincidencia(norm, MUNICIPIOS_GEO);
}

/** Distancia en kilómetros entre dos coordenadas (fórmula de Haversine). */
export function distanciaKm(a: Coordenadas, b: Coordenadas): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}