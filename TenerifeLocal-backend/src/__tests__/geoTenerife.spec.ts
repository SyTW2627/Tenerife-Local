import { describe, it, expect } from 'vitest';
import { resolverCoordenadasTexto, dentroDeTenerife, distanciaKm } from '../utils/geoTenerife';

describe('geoTenerife · resolverCoordenadasTexto', () => {
  it('un sitio concreto gana al municipio aunque el alias del municipio sea más largo', () => {
    // Antes «santa cruz de tenerife» (22 letras) ganaba a «taganana» y situaba el
    // restaurante en el centro de la capital, a ~10 km de su ubicación real.
    const casaAfrica = resolverCoordenadasTexto(
      'Bar-Restaurante Casa África (Taganana)',
      'Ctra. Roque de las Bodegas, Taganana, Santa Cruz de Tenerife'
    );
    const taganana = resolverCoordenadasTexto('Caserío de Taganana');
    expect(casaAfrica).not.toBeNull();
    expect(distanciaKm(casaAfrica!, taganana!)).toBeLessThan(2);
  });

  it('usa el municipio solo como respaldo cuando no se nombra ningún sitio conocido', () => {
    const generico = resolverCoordenadasTexto('Bar Nuevo', 'Calle Inventada 3, Granadilla de Abona');
    expect(generico).toEqual({ lat: 28.1225, lng: -16.5767 });
    expect(resolverCoordenadasTexto('Bar Nuevo', 'Calle Inventada 3')).toBeNull();
    expect(resolverCoordenadasTexto('', '')).toBeNull();
  });
});

describe('geoTenerife · dentroDeTenerife', () => {
  it('acepta coordenadas de la isla y rechaza valores ausentes, de otra isla o mal formados', () => {
    expect(dentroDeTenerife({ lat: 28.2724, lng: -16.6425 })).toBe(true); // Teide
    expect(dentroDeTenerife({ lat: 28.1, lng: -15.43 })).toBe(false); // Gran Canaria
    expect(dentroDeTenerife({ lat: -16.6, lng: 28.2 })).toBe(false); // invertidas
    expect(dentroDeTenerife({ lat: '28.2', lng: -16.6 })).toBe(false);
    expect(dentroDeTenerife(null)).toBe(false);
    expect(dentroDeTenerife(undefined)).toBe(false);
  });
});
