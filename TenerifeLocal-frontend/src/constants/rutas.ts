import type { TipoActividadRuta } from '@/stores/rutas'

/** Etiqueta, icono y texto del enlace a la ficha según el tipo de parada */
export const TIPOS_PARADA: Record<
  TipoActividadRuta,
  { etiqueta: string; icono: string; ficha: string }
> = {
  lugar: { etiqueta: 'Lugar', icono: '📍', ficha: 'Ver ficha del lugar' },
  comida: { etiqueta: 'Comida', icono: '🍽️', ficha: 'Ver ficha del restaurante' },
  evento: { etiqueta: 'Evento', icono: '🎉', ficha: 'Ver ficha del evento' },
}
