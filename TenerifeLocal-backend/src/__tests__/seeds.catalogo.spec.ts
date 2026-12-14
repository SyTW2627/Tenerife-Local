import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { LUGARES_SEED } from '../seeds/lugares.data';
import { EVENTOS_SEED } from '../seeds/eventos.data';
import {
  CATEGORIAS_TAXONOMIA,
  ZONAS_TENERIFE,
  OPCIONES_PRESUPUESTO,
  OPCIONES_ACCESIBILIDAD
} from '../constants/taxonomia';
import { dentroDeTenerife, resolverCoordenadasTexto, distanciaKm } from '../utils/geoTenerife';

/**
 * Valida el catálogo de semillas: volumen mínimo, campos completos y coherentes con la
 * taxonomía, coordenadas dentro de Tenerife, eventos enlazados a lugares existentes e
 * imágenes servidas por el frontend (existen, son JPEG apaisados y de ≤ 1600 px de ancho).
 */
const PUBLIC = fileURLToPath(new URL('../../../TenerifeLocal-frontend/public', import.meta.url));
const TIPOS_EVENTO = ['festividad', 'actividad cultural', 'evento local', 'evento deportivo', 'gastronomía'];
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Dimensiones de un JPEG leyendo su cabecera SOF (sin dependencias). */
function dimensionesJpeg(buffer: Buffer): { ancho: number; alto: number } | null {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buffer.length) {
    if (buffer[i] !== 0xff) { i++; continue; }
    const marcador = buffer[i + 1]!;
    if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) {
      return { alto: buffer.readUInt16BE(i + 5), ancho: buffer.readUInt16BE(i + 7) };
    }
    i += 2 + buffer.readUInt16BE(i + 2);
  }
  return null;
}

const rutasImagen = [
  ...LUGARES_SEED.flatMap(l => l.imagenes),
  ...EVENTOS_SEED.flatMap(e => e.imagenes)
];

describe('catálogo de semillas · volumen y campos', () => {
  it('tiene al menos 100 lugares y 100 eventos, sin duplicados', () => {
    expect(LUGARES_SEED.length).toBeGreaterThanOrEqual(100);
    expect(EVENTOS_SEED.length).toBeGreaterThanOrEqual(100);
    expect(new Set(LUGARES_SEED.map(l => l.nombre)).size).toBe(LUGARES_SEED.length);
    expect(new Set(EVENTOS_SEED.map(e => e.titulo)).size).toBe(EVENTOS_SEED.length);
  });

  it('cada zona tiene variedad de lugares y restaurantes para planificar días completos', () => {
    for (const zona of ZONAS_TENERIFE) {
      const deZona = LUGARES_SEED.filter(l => l.zona === zona);
      expect(deZona.length, zona).toBeGreaterThanOrEqual(12);
      expect(deZona.filter(l => l.categorias.includes('Gastronomía')).length, zona).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(LUGARES_SEED.map(l => [l.nombre, l] as const))('lugar «%s» completo y coherente', (_n, lugar) => {
    expect(lugar.descripcion.trim().length).toBeGreaterThan(40);
    expect(lugar.direccion.trim()).not.toBe('');
    expect(['rojo', 'turquesa']).toContain(lugar.etiquetaVisual);
    expect(lugar.categorias.length).toBeGreaterThan(0);
    for (const c of lugar.categorias) expect(CATEGORIAS_TAXONOMIA).toContain(c);
    expect(ZONAS_TENERIFE).toContain(lugar.zona);
    expect(OPCIONES_PRESUPUESTO).toContain(lugar.presupuesto);
    expect(OPCIONES_ACCESIBILIDAD).toContain(lugar.accesibilidad);
    expect(lugar.datosLogisticos.horarioApertura).toMatch(HORA);
    expect(lugar.datosLogisticos.horarioCierre).toMatch(HORA);
    expect(lugar.datosLogisticos.tiempoEstimadoVisita).toBeGreaterThan(0);
    expect(dentroDeTenerife(lugar.coordenadas)).toBe(true);
    expect(lugar.imagenes.length).toBeGreaterThan(0);
  });

  it('las coordenadas guardadas cuadran con la ubicación deducida del texto (±12 km)', () => {
    const lejanos = LUGARES_SEED.flatMap(l => {
      const texto = resolverCoordenadasTexto(l.nombre, l.direccion);
      if (!texto) return [];
      const km = distanciaKm(texto, l.coordenadas);
      return km > 12 ? [`${l.nombre}: ${km.toFixed(1)} km`] : [];
    });
    expect(lejanos).toEqual([]);
  });

  it.each(EVENTOS_SEED.map(e => [e.titulo, e] as const))('evento «%s» completo y enlazado', (_t, evento) => {
    expect(evento.descripcion.trim().length).toBeGreaterThan(40);
    expect(TIPOS_EVENTO).toContain(evento.tipo);
    expect(evento.fechaInicio).toMatch(FECHA);
    expect(evento.fechaFin).toMatch(FECHA);
    expect(evento.fechaFin >= evento.fechaInicio).toBe(true);
    expect(LUGARES_SEED.some(l => l.nombre === evento.lugarNombre)).toBe(true);
    expect(evento.imagenes.length).toBeGreaterThan(0);
  });

  it('los eventos cubren todos los meses de 2027', () => {
    const meses = new Set(EVENTOS_SEED.filter(e => e.fechaInicio.startsWith('2027')).map(e => e.fechaInicio.slice(5, 7)));
    expect(meses.size).toBe(12);
  });
});

describe('catálogo de semillas · imágenes', () => {
  it('las rutas son /img/{lugares,eventos}/*.jpg en minúsculas ASCII', () => {
    for (const ruta of rutasImagen) expect(ruta).toMatch(/^\/img\/(lugares|eventos)\/[a-z0-9-]+\.jpg$/);
  });

  it('cada evento tiene imagen propia (no reutiliza la de otro evento)', () => {
    const imagenesEventos = EVENTOS_SEED.flatMap(e => e.imagenes);
    expect(new Set(imagenesEventos).size).toBe(imagenesEventos.length);
  });

  it.each([...new Set(rutasImagen)])('%s existe, es JPEG apaisado, ≤ 1600 px y ligero', ruta => {
    const fichero = join(PUBLIC, ruta);
    expect(existsSync(fichero)).toBe(true);
    const dimensiones = dimensionesJpeg(readFileSync(fichero));
    expect(dimensiones).not.toBeNull();
    const { ancho, alto } = dimensiones!;
    expect(ancho).toBeGreaterThan(alto);
    expect(ancho).toBeLessThanOrEqual(1600);
    expect(statSync(fichero).size).toBeLessThan(700 * 1024);
  });
});
