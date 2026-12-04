<!--
  Mapa esquemático de Tenerife en SVG (sin teselas ni red). Es el respaldo de MapaRuta
  cuando no hay conexión o no cargan los mapas de calles: dibuja la isla, las paradas
  numeradas y el recorrido, encuadrado en las paradas del día.
-->
<script setup lang="ts">
import { computed } from 'vue'
import {
  ETIQUETAS_ZONA,
  LIENZO,
  RUTA_COSTA,
  encuadrar,
  proyectar,
  separarSolapados,
  type ParadaMapa,
} from '@/utils/geoTenerife'

const props = defineProps<{
  paradas: ParadaMapa[]
  zona?: string
  seleccionada: number | null
  etiqueta: (parada: ParadaMapa) => string
}>()

const emit = defineEmits<{ seleccionar: [indice: number] }>()

const proyectadas = computed(() =>
  props.paradas.filter((p) => p.ubicacion).map((p) => ({ ...p, ...proyectar(p.ubicacion!) })),
)

/** El mapa se encuadra en el recorrido del día para que las paradas no se amontonen */
const vista = computed(() => encuadrar(proyectadas.value))

/** Marcadores separados según su tamaño en pantalla (≈ 10 % del ancho visible) */
const situadas = computed(() =>
  separarSolapados(proyectadas.value, {
    distancia: vista.value.ancho * 0.1,
    radio: vista.value.ancho * 0.065,
  }),
)

const recorrido = computed(() =>
  situadas.value.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
)

const etiquetasZona = Object.entries(ETIQUETAS_ZONA).map(([nombre, centro]) => ({
  nombre,
  ...proyectar(centro),
}))

function porcentaje(valor: number, total: number) {
  return `${((valor / total) * 100).toFixed(2)}%`
}
</script>

<template>
  <div class="esquema" :style="{ aspectRatio: `${LIENZO.ancho} / ${LIENZO.alto}` }">
    <svg
      class="esquema-svg"
      :viewBox="`${vista.x} ${vista.y} ${vista.ancho} ${vista.alto}`"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <path class="isla" :d="RUTA_COSTA" vector-effect="non-scaling-stroke" />
      <text
        v-for="z in etiquetasZona"
        :key="z.nombre"
        class="zona-etiqueta"
        :class="{ activa: z.nombre === zona }"
        :x="z.x"
        :y="z.y"
        :font-size="vista.ancho / 30"
        text-anchor="middle"
      >
        {{ z.nombre }}
      </text>
      <polyline
        v-if="situadas.length > 1"
        class="recorrido"
        :points="recorrido"
        vector-effect="non-scaling-stroke"
      />
    </svg>

    <button
      v-for="p in situadas"
      :key="p.indice"
      type="button"
      class="marcador"
      :class="[
        `marcador-${p.actividad.tipo}`,
        {
          'marcador-aprox': p.ubicacion!.precision === 'zona',
          'marcador-activo': seleccionada === p.indice,
        },
      ]"
      :style="{
        left: porcentaje(p.x - vista.x, vista.ancho),
        top: porcentaje(p.y - vista.y, vista.alto),
      }"
      :aria-pressed="seleccionada === p.indice"
      :aria-label="etiqueta(p)"
      :data-marcador="p.indice"
      @click="emit('seleccionar', p.indice)"
    >
      {{ p.indice + 1 }}
    </button>
  </div>
</template>

<style scoped>
.esquema {
  position: relative;
  width: 100%;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 30% 20%, rgb(255 255 255 / 55%), transparent 60%),
    var(--color-primary-soft);
}

.esquema-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.isla {
  fill: var(--color-bg);
  stroke: var(--color-border-strong);
  stroke-width: 2;
  stroke-linejoin: round;
}

.zona-etiqueta {
  fill: var(--color-subtle);
  font-family: var(--font-display);
  font-style: italic;
  opacity: 0.75;
}

.zona-etiqueta.activa {
  fill: var(--color-primary-active);
  font-weight: 700;
  opacity: 1;
}

.recorrido {
  fill: none;
  stroke: var(--color-primary);
  stroke-dasharray: 7 5;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2.5;
}

.marcador {
  --marcador: var(--color-stop-lugar);
  position: absolute;
  z-index: 1;
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  padding: 0;
  border: 2px solid var(--color-surface);
  border-radius: 50%;
  background: var(--marcador);
  box-shadow: var(--shadow-sm);
  color: var(--color-on-primary);
  font: inherit;
  font-size: 0.8rem;
  font-weight: 800;
  cursor: pointer;
  transform: translate(-50%, -50%);
  transition:
    transform var(--transition-fast),
    box-shadow var(--transition-fast);
}

.marcador-comida {
  --marcador: var(--color-stop-comida);
}

.marcador-evento {
  --marcador: var(--color-stop-evento);
}

/* Ubicación aproximada: contorno discontinuo */
.marcador-aprox {
  border: 2px dashed var(--marcador);
  background: var(--color-surface);
  color: var(--marcador);
}

.marcador:hover,
.marcador:focus-visible,
.marcador-activo {
  z-index: 2;
  transform: translate(-50%, -50%) scale(1.2);
}

.marcador:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.marcador-activo {
  box-shadow:
    0 0 0 3px var(--color-surface),
    0 0 0 6px var(--color-ink);
}

@media (max-width: 760px) {
  /* Marcadores algo más pequeños para que no se tapen; la lista sirve de objetivo táctil */
  .marcador {
    width: 26px;
    height: 26px;
    font-size: 0.72rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .marcador {
    transition: none;
  }
}
</style>
