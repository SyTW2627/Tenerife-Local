<!-- Parada de una ruta en la línea de tiempo: se despliega con clic o teclado para ver detalles -->
<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { TIPOS_PARADA } from '@/constants/rutas'
import type { ActividadRuta } from '@/stores/rutas'

const props = defineProps<{
  actividad: ActividadRuta
  /** Posición de la parada dentro del día (empezando en 1) */
  orden: number
  /** Hora de inicio de la siguiente parada, para calcular el tramo libre */
  siguienteInicio?: string
}>()

const id = useId()
const abierta = ref(false)

const tipo = computed(
  () =>
    (TIPOS_PARADA[props.actividad.tipo] as
      (typeof TIPOS_PARADA)[keyof typeof TIPOS_PARADA] | undefined) ?? {
      etiqueta: props.actividad.tipo,
      icono: '•',
      ficha: 'Ver ficha',
    },
)

function minutos(hora?: string) {
  const coincidencia = /^(\d{1,2}):(\d{2})$/.exec(hora ?? '')
  return coincidencia ? Number(coincidencia[1]) * 60 + Number(coincidencia[2]) : null
}

function formatearDuracion(total: number) {
  const horas = Math.floor(total / 60)
  const resto = total % 60
  if (horas === 0) return `${resto} min`
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`
}

const duracion = computed(() => {
  const inicio = minutos(props.actividad.horaInicio)
  const fin = minutos(props.actividad.horaFin)
  return inicio !== null && fin !== null && fin > inicio ? formatearDuracion(fin - inicio) : null
})

const tramo = computed(() => {
  if (!props.siguienteInicio) return null
  const fin = minutos(props.actividad.horaFin)
  const siguiente = minutos(props.siguienteInicio)
  if (fin === null || siguiente === null) return null
  const hueco = siguiente - fin
  if (hueco <= 0) return 'Continúa enseguida con la siguiente parada'
  return `${formatearDuracion(hueco)} hasta la siguiente parada`
})

const fichaDestino = computed<RouteLocationRaw | null>(() => {
  const referencia = props.actividad.referenciaId
  if (!referencia) return null
  return props.actividad.tipo === 'evento'
    ? { name: 'Evento', params: { id: referencia } }
    : { name: 'Lugar', params: { id: referencia } }
})

const enlaceMapa = computed(() =>
  props.actividad.ubicacion
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${props.actividad.ubicacion}, Tenerife`,
      )}`
    : null,
)
</script>

<template>
  <li class="stop" :class="[`stop-${actividad.tipo}`, { abierta }]">
    <span class="stop-marker" aria-hidden="true">
      <span class="stop-icon">{{ tipo.icono }}</span>
      <span class="stop-order">{{ orden }}</span>
    </span>

    <div class="stop-card">
      <button
        type="button"
        class="stop-toggle"
        :aria-expanded="abierta"
        :aria-controls="`${id}-detalle`"
        @click="abierta = !abierta"
      >
        <span class="stop-meta">
          <time :datetime="actividad.horaInicio">
            {{ actividad.horaInicio }}–{{ actividad.horaFin }}
          </time>
          <span class="stop-chip" :class="`stop-${actividad.tipo}`">{{ tipo.etiqueta }}</span>
          <span v-if="duracion" class="stop-duration">{{ duracion }}</span>
        </span>
        <span class="stop-title">{{ actividad.titulo }}</span>
        <span v-if="actividad.ubicacion" class="stop-location">
          <span aria-hidden="true">📍</span> {{ actividad.ubicacion }}
        </span>
        <span class="stop-chevron" aria-hidden="true">⌄</span>
        <span class="sr-only">{{ abierta ? 'Ocultar detalles' : 'Mostrar detalles' }}</span>
      </button>

      <div v-show="abierta" :id="`${id}-detalle`" class="stop-details">
        <p v-if="actividad.descripcion" class="stop-description">{{ actividad.descripcion }}</p>
        <p v-else class="stop-description stop-description--empty">
          Esta parada no tiene una descripción adicional.
        </p>
        <div v-if="fichaDestino || enlaceMapa" class="stop-actions">
          <RouterLink v-if="fichaDestino" :to="fichaDestino" class="btn btn-soft stop-ficha">
            {{ tipo.ficha }} <span aria-hidden="true">→</span>
          </RouterLink>
          <a
            v-if="enlaceMapa"
            :href="enlaceMapa"
            class="btn btn-secondary stop-mapa"
            target="_blank"
            rel="noopener noreferrer"
          >
            Cómo llegar <span class="sr-only">(se abre en una pestaña nueva)</span>
          </a>
        </div>
      </div>

      <!-- Controles de edición que aporta la vista (modo "Editar itinerario") -->
      <div v-if="$slots.edicion" class="stop-edit">
        <slot name="edicion" />
      </div>
    </div>

    <p v-if="tramo" class="stop-gap"><span aria-hidden="true">⏱</span> {{ tramo }}</p>
  </li>
</template>

<style scoped>
/* Parada seleccionada en el mapa de la ruta */
.stop.en-mapa .stop-card {
  border-color: var(--color-primary);
  border-left-color: var(--stop-color, var(--color-primary));
  box-shadow: 0 0 0 3px var(--color-primary-soft-hover);
}

.stop-edit {
  padding: 0.6rem 0.9rem 0.75rem;
  border-top: 1px dashed var(--color-border-strong);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
  background: var(--color-surface-muted);
}

.stop {
  position: relative;
  display: grid;
  grid-template-columns: 2.6rem minmax(0, 1fr);
  column-gap: 0.9rem;
  align-items: start;
}

.stop-lugar {
  --stop-color: var(--color-stop-lugar);
  --stop-bg: var(--color-stop-lugar-bg);
}

.stop-comida {
  --stop-color: var(--color-stop-comida);
  --stop-bg: var(--color-stop-comida-bg);
}

.stop-evento {
  --stop-color: var(--color-stop-evento);
  --stop-bg: var(--color-stop-evento-bg);
}

/* Conector vertical que une esta parada con la siguiente */
.stop:not(:last-child)::before {
  content: '';
  position: absolute;
  top: 2.6rem;
  bottom: -0.85rem;
  left: calc(1.3rem - 1px);
  width: 2px;
  background: linear-gradient(to bottom, var(--stop-color), var(--color-border-strong));
  opacity: 0.55;
}

.stop-marker {
  position: relative;
  z-index: 1;
  display: grid;
  width: 2.6rem;
  height: 2.6rem;
  place-items: center;
  border: 2px solid var(--stop-color, var(--color-border-strong));
  border-radius: 50%;
  background: var(--stop-bg, var(--color-surface));
  font-size: 1.05rem;
  transition: transform var(--transition-base);
}

.stop.abierta .stop-marker {
  transform: scale(1.06);
}

.stop-order {
  position: absolute;
  right: -0.35rem;
  bottom: -0.3rem;
  display: grid;
  min-width: 1.2rem;
  height: 1.2rem;
  place-items: center;
  padding: 0 0.25rem;
  border: 2px solid var(--color-surface);
  border-radius: var(--radius-pill);
  background: var(--stop-color, var(--color-ink));
  color: #ffffff;
  font-size: 0.65rem;
  font-weight: 800;
  line-height: 1;
}

.stop-card {
  min-width: 0;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--stop-color, var(--color-border-strong));
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.stop-card:hover,
.stop.abierta .stop-card {
  border-color: var(--color-border-strong);
  border-left-color: var(--stop-color, var(--color-border-strong));
  box-shadow: var(--shadow-sm);
}

.stop-toggle {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  width: 100%;
  padding: 0.85rem 2.75rem 0.85rem 1rem;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.stop-toggle:focus-visible {
  box-shadow: var(--focus-ring);
}

.stop-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.stop-meta time {
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}

.stop-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.65rem;
  border-radius: var(--radius-pill);
  background: var(--stop-bg, var(--color-tag-neutral-bg));
  color: var(--stop-color, var(--color-tag-neutral));
  font-size: var(--text-xs);
  font-weight: 700;
}

.stop-duration {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 600;
}

.stop-title {
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

.stop-location {
  color: var(--color-muted);
  font-size: var(--text-sm);
  overflow-wrap: anywhere;
}

.stop-chevron {
  position: absolute;
  top: 0.85rem;
  right: 0.9rem;
  display: grid;
  width: 1.6rem;
  height: 1.6rem;
  place-items: center;
  border-radius: 50%;
  background: var(--color-surface-muted);
  color: var(--color-muted);
  font-size: 1rem;
  line-height: 1;
  transition:
    transform var(--transition-base),
    background-color var(--transition-fast);
}

.stop-toggle:hover .stop-chevron {
  background: var(--stop-bg, var(--color-primary-soft));
  color: var(--stop-color, var(--color-primary));
}

.stop.abierta .stop-chevron {
  transform: rotate(180deg);
}

.stop-details {
  padding: 0 1rem 1rem;
  border-top: 1px dashed var(--color-border);
  animation: fade-up 220ms var(--ease-out) both;
}

.stop-description {
  margin: 0.8rem 0 0;
  color: var(--color-text);
  font-size: var(--text-sm);
}

.stop-description--empty {
  color: var(--color-muted);
  font-style: italic;
}

.stop-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.9rem;
}

.stop-actions .btn {
  min-height: 38px;
  padding: 0.5rem 1rem;
}

.stop-gap {
  grid-column: 2;
  margin: 0.45rem 0 0 0.25rem;
  color: var(--color-subtle);
  font-size: var(--text-xs);
  font-weight: 600;
}

@media (max-width: 480px) {
  .stop {
    grid-template-columns: 2.2rem minmax(0, 1fr);
    column-gap: 0.65rem;
  }

  .stop-marker {
    width: 2.2rem;
    height: 2.2rem;
    font-size: 0.9rem;
  }

  .stop:not(:last-child)::before {
    top: 2.2rem;
    left: calc(1.1rem - 1px);
  }

  .stop-actions .btn {
    flex: 1 1 100%;
  }
}
</style>
