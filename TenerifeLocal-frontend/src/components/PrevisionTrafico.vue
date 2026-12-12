<!-- Previsión estimada de tráfico para las fechas de una ruta (se muestra al crearla) -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRutasStore, type NivelTrafico, type PrevisionTrafico } from '@/stores/rutas'

const props = defineProps<{
  /** Fechas YYYY-MM-DD ya validadas; si falta alguna no se consulta nada */
  fechaInicio: string
  fechaFin: string
}>()

const rutasStore = useRutasStore()
const prevision = ref<PrevisionTrafico | null>(null)
const cargando = ref(false)
const error = ref<string | null>(null)
// Solo vale la respuesta de la última consulta (el usuario puede cambiar las fechas rápido)
let consulta = 0

const ETIQUETAS_NIVEL: Record<NivelTrafico, string> = {
  fluido: 'Fluido',
  moderado: 'Moderado',
  denso: 'Denso',
}

const ETIQUETAS_DIA = {
  laborable: 'Laborable',
  sabado: 'Sábado',
  festivo: 'Domingo o festivo',
} as const

async function cargar() {
  const id = ++consulta
  prevision.value = null
  error.value = null
  if (!props.fechaInicio || !props.fechaFin) return
  cargando.value = true
  try {
    const datos = await rutasStore.obtenerPrevisionTrafico(props.fechaInicio, props.fechaFin)
    if (id === consulta) prevision.value = datos
  } catch (e) {
    if (id === consulta) {
      error.value = e instanceof Error ? e.message : 'No se pudo obtener la previsión de tráfico.'
    }
  } finally {
    if (id === consulta) cargando.value = false
  }
}

watch(() => [props.fechaInicio, props.fechaFin], cargar, { immediate: true })

/** Consejos distintos (dependen del tipo de día, no se repiten por cada fecha) */
const consejos = computed(() => [...new Set(prevision.value?.dias.map((d) => d.consejo) ?? [])])

function formatearDia(dia: string) {
  const fecha = new Date(`${dia}T12:00:00.000Z`)
  if (Number.isNaN(fecha.getTime())) return dia
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(fecha)
}
</script>

<template>
  <section
    v-if="fechaInicio && fechaFin"
    class="prevision-trafico"
    aria-labelledby="prevision-trafico-titulo"
  >
    <header class="cabecera">
      <h2 id="prevision-trafico-titulo">
        <span aria-hidden="true">🚗</span> Tráfico previsto en tus fechas
      </h2>
      <p class="fuente">
        Estimación según los patrones habituales de la isla, no tráfico en tiempo real. El
        planificador ya suma tiempo extra a los trayectos en estas franjas y, si puede, deja las
        zonas más cargadas para otro día.
      </p>
    </header>

    <p v-if="cargando" class="estado" role="status">Calculando la previsión de tráfico…</p>
    <p v-else-if="error" class="estado estado-error" role="status">
      {{ error }}
      <button type="button" class="reintentar" @click="cargar">Reintentar</button>
    </p>

    <template v-else-if="prevision">
      <ul class="dias">
        <li v-for="(dia, indice) in prevision.dias" :key="dia.fecha" class="dia">
          <details :open="indice === 0">
            <summary>
              <span class="dia-fecha">{{ formatearDia(dia.fecha) }}</span>
              <span class="chip chip-tipo">{{ ETIQUETAS_DIA[dia.tipoDia] ?? dia.tipoDia }}</span>
              <span class="chip nivel" :class="`nivel-${dia.nivel}`">
                {{ ETIQUETAS_NIVEL[dia.nivel] ?? dia.nivel }}
              </span>
            </summary>
            <ul v-if="dia.franjas.length" class="franjas">
              <li v-for="franja in dia.franjas" :key="`${franja.zona}-${franja.horaInicio}`">
                <span class="franja-hora">{{ franja.horaInicio }}–{{ franja.horaFin }}</span>
                <span class="franja-zona">{{ franja.zona }}</span>
                <span class="punto" :class="`nivel-${franja.nivel}`" aria-hidden="true" />
                <span class="franja-motivo">
                  {{ franja.motivo }}
                  <span class="sr-only">(tráfico {{ franja.nivel }})</span>
                </span>
              </li>
            </ul>
            <p v-else class="sin-franjas">Sin franjas de tráfico destacables.</p>
          </details>
        </li>
      </ul>
      <ul class="consejos">
        <li v-for="consejo in consejos" :key="consejo">{{ consejo }}</li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.prevision-trafico {
  display: grid;
  gap: 0.85rem;
  padding: 1rem 1.1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg, var(--radius-md));
  background: var(--color-surface-muted);
}

.cabecera h2 {
  margin: 0 0 0.3rem;
  color: var(--color-ink);
  font-size: var(--text-base);
}

.fuente,
.estado,
.sin-franjas {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.estado-error {
  color: var(--color-error);
}

.reintentar {
  margin-left: 0.5rem;
  border: 0;
  background: none;
  color: inherit;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}

.dias,
.franjas,
.consejos {
  display: grid;
  gap: 0.45rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.dia details {
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.dia summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.6rem;
  cursor: pointer;
}

.dia-fecha {
  color: var(--color-ink);
  font-weight: 700;
  text-transform: capitalize;
}

.chip {
  padding: 0.1rem 0.55rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
}

.chip-tipo {
  background: var(--color-tag-neutral-bg);
  color: var(--color-tag-neutral);
}

.nivel.nivel-fluido {
  background: var(--color-success-bg);
  color: var(--color-success);
}

.nivel.nivel-moderado {
  background: var(--color-warning-bg);
  color: var(--color-warning);
}

.nivel.nivel-denso {
  background: var(--color-error-bg);
  color: var(--color-error);
}

.franjas {
  margin-top: 0.6rem;
}

.franjas li {
  display: grid;
  grid-template-columns: auto auto auto 1fr;
  align-items: baseline;
  gap: 0.5rem;
  font-size: var(--text-sm);
}

.franja-hora {
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}

.franja-zona {
  color: var(--color-primary-active);
  font-weight: 600;
}

.punto {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  align-self: center;
}

.punto.nivel-moderado {
  background: var(--color-warning);
}

.punto.nivel-denso {
  background: var(--color-error);
}

.punto.nivel-fluido {
  background: var(--color-success);
}

.franja-motivo {
  color: var(--color-text);
}

.consejos li {
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.consejos li::before {
  content: '💡 ';
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

@media (max-width: 520px) {
  .franjas li {
    grid-template-columns: auto 1fr;
  }

  .punto {
    display: none;
  }
}
</style>
