<!-- Historial del perfil: reseñas escritas y propuestas enviadas, en dos pestañas accesibles -->
<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import {
  useHistorialStore,
  type EstadoPropuesta,
  type PropuestaUsuario,
  type ResenaUsuario,
} from '@/stores/historial'

type Pestana = 'resenas' | 'propuestas'
type FiltroEstado = 'todas' | EstadoPropuesta

const historial = useHistorialStore()
const pestanaActiva = ref<Pestana>('resenas')
const filtroEstado = ref<FiltroEstado>('todas')
const botonesPestana = ref<Record<Pestana, HTMLButtonElement | null>>({
  resenas: null,
  propuestas: null,
})

const PESTANAS: { id: Pestana; etiqueta: string }[] = [
  { id: 'resenas', etiqueta: 'Mis reseñas' },
  { id: 'propuestas', etiqueta: 'Mis propuestas' },
]

const ESTADOS: Record<EstadoPropuesta, { etiqueta: string; plural: string; ayuda: string }> = {
  pendiente: {
    etiqueta: 'Pendiente',
    plural: 'Pendientes',
    ayuda: 'En revisión por el equipo de TenerifeLocal.',
  },
  aprobado: { etiqueta: 'Aprobada', plural: 'Aprobadas', ayuda: 'Publicada y visible para todos.' },
  rechazado: {
    etiqueta: 'Rechazada',
    plural: 'Rechazadas',
    ayuda: 'No se ha publicado tras la revisión.',
  },
}

const ORDEN_ESTADOS: EstadoPropuesta[] = ['pendiente', 'aprobado', 'rechazado']

const contadores = computed<Record<Pestana, number | null>>(() => ({
  resenas: historial.cargandoResenas || historial.errorResenas ? null : historial.resenas.length,
  propuestas:
    historial.cargandoPropuestas || historial.errorPropuestas ? null : historial.propuestas.length,
}))

const mediaResenas = computed(() => {
  if (historial.resenas.length === 0) return null
  const suma = historial.resenas.reduce((total, r) => total + r.puntuacion, 0)
  return (suma / historial.resenas.length).toLocaleString('es-ES', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
})

const totalesEstado = computed(() => {
  const totales: Record<EstadoPropuesta, number> = { pendiente: 0, aprobado: 0, rechazado: 0 }
  for (const propuesta of historial.propuestas) totales[propuesta.estado] += 1
  return totales
})

const filtrosEstado = computed(() => [
  { valor: 'todas' as const, etiqueta: 'Todas', total: historial.propuestas.length },
  ...ORDEN_ESTADOS.filter((estado) => totalesEstado.value[estado] > 0).map((estado) => ({
    valor: estado,
    etiqueta: ESTADOS[estado].plural,
    total: totalesEstado.value[estado],
  })),
])

const propuestasVisibles = computed(() =>
  filtroEstado.value === 'todas'
    ? historial.propuestas
    : historial.propuestas.filter((p) => p.estado === filtroEstado.value),
)

function seleccionar(pestana: Pestana, enfocar = false) {
  pestanaActiva.value = pestana
  if (enfocar) void nextTick(() => botonesPestana.value[pestana]?.focus())
}

// Patrón de pestañas WAI-ARIA: flechas, Inicio y Fin mueven la selección
function alPulsarTeclaPestana(evento: KeyboardEvent) {
  const indice = PESTANAS.findIndex((p) => p.id === pestanaActiva.value)
  const destinos: Record<string, number> = {
    ArrowRight: (indice + 1) % PESTANAS.length,
    ArrowLeft: (indice - 1 + PESTANAS.length) % PESTANAS.length,
    Home: 0,
    End: PESTANAS.length - 1,
  }
  const destino = destinos[evento.key]
  if (destino === undefined) return
  evento.preventDefault()
  seleccionar(PESTANAS[destino]!.id, true)
}

function formatearFecha(fecha?: string, conDia = true) {
  if (!fecha) return null
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat('es-ES', {
    day: conDia ? 'numeric' : undefined,
    month: 'short',
    year: 'numeric',
  }).format(d)
}

function estrellas(puntuacion: number) {
  return `${'★'.repeat(puntuacion)}${'☆'.repeat(5 - puntuacion)}`
}

function enlaceResena(resena: ResenaUsuario) {
  const base = resena.tipoReferencia === 'Lugar' ? '/lugares' : '/eventos'
  return `${base}/${encodeURIComponent(resena.referenciaId)}`
}

function nombreResena(resena: ResenaUsuario) {
  return (
    resena.nombreReferencia ??
    (resena.tipoReferencia === 'Lugar' ? 'Lugar sin nombre' : 'Evento sin título')
  )
}

function enlacePropuesta(propuesta: PropuestaUsuario) {
  // Solo las aprobadas tienen ficha pública
  if (propuesta.estado !== 'aprobado') return null
  const base = propuesta.tipo === 'lugar' ? '/lugares' : '/eventos'
  return `${base}/${encodeURIComponent(propuesta._id)}`
}

function datosPropuesta(propuesta: PropuestaUsuario) {
  if (propuesta.tipo === 'evento') {
    return [
      propuesta.tipoEvento,
      propuesta.fechaInicio ? `Fecha del evento: ${formatearFecha(propuesta.fechaInicio)}` : null,
    ].filter(Boolean) as string[]
  }
  return [propuesta.zona ? `Zona ${propuesta.zona}` : null, ...(propuesta.categorias ?? [])]
    .filter(Boolean)
    .slice(0, 4) as string[]
}

onMounted(() => historial.cargarHistorial())
</script>

<template>
  <section class="historial" aria-labelledby="historial-titulo">
    <div class="historial-heading">
      <div>
        <p class="eyebrow">Tu actividad</p>
        <h2 id="historial-titulo">Tu historial</h2>
        <p class="historial-nota">
          Las reseñas que has escrito y los lugares o eventos que has propuesto.
        </p>
      </div>
    </div>

    <div
      class="pestanas"
      role="tablist"
      aria-label="Historial de actividad"
      @keydown="alPulsarTeclaPestana"
    >
      <button
        v-for="pestana in PESTANAS"
        :id="`pestana-${pestana.id}`"
        :ref="(el) => (botonesPestana[pestana.id] = el as HTMLButtonElement | null)"
        :key="pestana.id"
        type="button"
        role="tab"
        class="pestana"
        :aria-selected="pestanaActiva === pestana.id"
        :aria-controls="`panel-${pestana.id}`"
        :tabindex="pestanaActiva === pestana.id ? 0 : -1"
        @click="seleccionar(pestana.id)"
      >
        {{ pestana.etiqueta }}
        <span v-if="contadores[pestana.id] !== null" class="pestana-contador">
          {{ contadores[pestana.id] }}
        </span>
      </button>
    </div>

    <!-- ---------- Reseñas ---------- -->
    <div
      v-show="pestanaActiva === 'resenas'"
      id="panel-resenas"
      class="panel"
      role="tabpanel"
      aria-labelledby="pestana-resenas"
      tabindex="0"
    >
      <SkeletonLoader
        v-if="historial.cargandoResenas"
        variant="list"
        :count="3"
        label="Cargando tus reseñas..."
      />

      <div v-else-if="historial.errorResenas" class="estado estado-error" role="alert">
        <p><strong>No hemos podido cargar tus reseñas.</strong> {{ historial.errorResenas }}</p>
        <button type="button" class="btn btn-primary" @click="historial.cargarResenas()">
          Intentar de nuevo
        </button>
      </div>

      <template v-else>
        <p v-if="historial.modoResenas === 'parcial'" class="aviso" role="note">
          Mostramos las reseñas de lugares y eventos publicados. Si alguno se ha retirado, sus
          reseñas no aparecerán aquí.
        </p>

        <div v-if="historial.resenas.length === 0" class="estado estado-vacio">
          <span class="estado-icono" aria-hidden="true">✍️</span>
          <p class="estado-titulo">Aún no has escrito ninguna reseña.</p>
          <p>
            Cuéntale a la comunidad qué te ha parecido un rincón de la isla o un plan al que hayas
            ido.
          </p>
          <div class="estado-acciones">
            <RouterLink to="/lugares" class="btn btn-primary">
              Explorar lugares <span aria-hidden="true">→</span>
            </RouterLink>
            <RouterLink to="/eventos" class="btn btn-secondary">Ver eventos</RouterLink>
          </div>
        </div>

        <template v-else>
          <p class="resumen">
            <strong>
              {{ historial.resenas.length }}
              {{ historial.resenas.length === 1 ? 'reseña' : 'reseñas' }}
            </strong>
            <template v-if="mediaResenas">
              · valoración media {{ mediaResenas }} <span aria-hidden="true">★</span></template
            >
          </p>
          <ul class="lista">
            <li v-for="resena in historial.resenas" :key="resena._id" class="item resena-item">
              <div class="item-meta">
                <span class="chip" :class="`chip-${resena.tipoReferencia.toLowerCase()}`">
                  {{ resena.tipoReferencia }}
                </span>
                <time
                  v-if="formatearFecha(resena.createdAt)"
                  class="item-fecha"
                  :datetime="resena.createdAt"
                >
                  {{ formatearFecha(resena.createdAt) }}
                </time>
              </div>
              <h3 class="item-titulo">
                <RouterLink :to="enlaceResena(resena)" class="item-enlace">
                  {{ nombreResena(resena) }}
                  <span class="sr-only">
                    (ver {{ resena.tipoReferencia === 'Lugar' ? 'lugar' : 'evento' }})</span
                  >
                  <span aria-hidden="true">→</span>
                </RouterLink>
              </h3>
              <p class="estrellas" role="img" :aria-label="`${resena.puntuacion} de 5 estrellas`">
                {{ estrellas(resena.puntuacion) }}
              </p>
              <p v-if="resena.comentario" class="comentario">{{ resena.comentario }}</p>
            </li>
          </ul>
        </template>
      </template>
    </div>

    <!-- ---------- Propuestas ---------- -->
    <div
      v-show="pestanaActiva === 'propuestas'"
      id="panel-propuestas"
      class="panel"
      role="tabpanel"
      aria-labelledby="pestana-propuestas"
      tabindex="0"
    >
      <SkeletonLoader
        v-if="historial.cargandoPropuestas"
        variant="list"
        :count="3"
        label="Cargando tus propuestas..."
      />

      <div v-else-if="historial.errorPropuestas" class="estado estado-error" role="alert">
        <p>
          <strong>No hemos podido cargar tus propuestas.</strong> {{ historial.errorPropuestas }}
        </p>
        <button type="button" class="btn btn-primary" @click="historial.cargarPropuestas()">
          Intentar de nuevo
        </button>
      </div>

      <template v-else>
        <p v-if="historial.modoPropuestas === 'parcial'" class="aviso" role="note">
          De momento solo podemos mostrarte las propuestas ya aprobadas. Las pendientes o rechazadas
          aparecerán aquí próximamente.
        </p>

        <div v-if="historial.propuestas.length === 0" class="estado estado-vacio">
          <span class="estado-icono" aria-hidden="true">🗺️</span>
          <p class="estado-titulo">
            {{
              historial.modoPropuestas === 'parcial'
                ? 'Todavía no tienes propuestas publicadas.'
                : 'Todavía no has propuesto ningún lugar ni evento.'
            }}
          </p>
          <p>¿Conoces un rincón o un plan que merezca la pena? Compártelo con la comunidad.</p>
          <div class="estado-acciones">
            <RouterLink to="/lugares/nuevo" class="btn btn-primary">
              Proponer un lugar <span aria-hidden="true">→</span>
            </RouterLink>
            <RouterLink to="/eventos/nuevo" class="btn btn-secondary"
              >Proponer un evento</RouterLink
            >
          </div>
        </div>

        <template v-else>
          <div class="propuestas-barra">
            <div
              v-if="filtrosEstado.length > 2"
              class="filtros"
              role="group"
              aria-label="Filtrar propuestas por estado"
            >
              <button
                v-for="filtro in filtrosEstado"
                :key="filtro.valor"
                type="button"
                class="filtro"
                :aria-pressed="filtroEstado === filtro.valor"
                @click="filtroEstado = filtro.valor"
              >
                {{ filtro.etiqueta }} <span class="filtro-contador">{{ filtro.total }}</span>
              </button>
            </div>
            <p v-else class="resumen">
              <strong>
                {{ historial.propuestas.length }}
                {{ historial.propuestas.length === 1 ? 'propuesta' : 'propuestas' }}
              </strong>
            </p>
            <div class="propuestas-acciones">
              <RouterLink to="/lugares/nuevo" class="enlace-accion">+ Proponer lugar</RouterLink>
              <RouterLink to="/eventos/nuevo" class="enlace-accion">+ Proponer evento</RouterLink>
            </div>
          </div>

          <ul class="lista">
            <li
              v-for="propuesta in propuestasVisibles"
              :key="`${propuesta.tipo}-${propuesta._id}`"
              class="item propuesta-item"
              :class="`propuesta-${propuesta.estado}`"
            >
              <div class="item-meta">
                <span class="chip" :class="`chip-${propuesta.tipo}`">
                  {{ propuesta.tipo === 'lugar' ? 'Lugar' : 'Evento' }}
                </span>
                <span class="estado-badge" :class="`estado-${propuesta.estado}`">
                  <span class="estado-punto" aria-hidden="true" />
                  {{ ESTADOS[propuesta.estado].etiqueta }}
                </span>
                <time
                  v-if="formatearFecha(propuesta.createdAt)"
                  class="item-fecha"
                  :datetime="propuesta.createdAt"
                >
                  Enviada el {{ formatearFecha(propuesta.createdAt) }}
                </time>
              </div>
              <h3 class="item-titulo">
                <RouterLink
                  v-if="enlacePropuesta(propuesta)"
                  :to="enlacePropuesta(propuesta)!"
                  class="item-enlace"
                >
                  {{ propuesta.nombre }} <span aria-hidden="true">→</span>
                </RouterLink>
                <template v-else>{{ propuesta.nombre }}</template>
              </h3>
              <p class="estado-ayuda">{{ ESTADOS[propuesta.estado].ayuda }}</p>
              <ul v-if="datosPropuesta(propuesta).length" class="datos" aria-label="Datos clave">
                <li v-for="dato in datosPropuesta(propuesta)" :key="dato">{{ dato }}</li>
              </ul>
            </li>
          </ul>
        </template>
      </template>
    </div>
  </section>
</template>

<style scoped>
.historial {
  margin-top: 2.75rem;
}

.historial-heading {
  margin-bottom: 1.25rem;
}

.historial-heading .eyebrow {
  margin: 0 0 0.5rem;
}

.historial-heading h2 {
  margin: 0;
  font-size: var(--text-2xl);
}

.historial-nota {
  max-width: 460px;
  margin: 0.4rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

/* ---------- Pestañas ---------- */
.pestanas {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 1.25rem;
  overflow-x: auto;
  border-bottom: 1px solid var(--color-border);
  scrollbar-width: none;
}

.pestana {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.6rem 1rem;
  border: 0;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  background: transparent;
  color: var(--color-muted);
  font-size: var(--text-base);
  font-weight: 700;
  cursor: pointer;
  transition: color var(--transition-fast);
}

.pestana::after {
  content: '';
  position: absolute;
  right: 0.75rem;
  bottom: -1px;
  left: 0.75rem;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: transparent;
  transition: background-color var(--transition-base);
}

.pestana:hover {
  color: var(--color-ink);
}

.pestana[aria-selected='true'] {
  color: var(--color-ink);
}

.pestana[aria-selected='true']::after {
  background: var(--color-primary);
}

.pestana-contador {
  min-width: 1.5rem;
  padding: 0.05rem 0.45rem;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font-size: var(--text-xs);
  text-align: center;
}

.pestana[aria-selected='true'] .pestana-contador {
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
}

.panel {
  border-radius: var(--radius-md);
  animation: fade-up 220ms var(--ease-out) both;
}

.panel:focus-visible {
  box-shadow: var(--focus-ring);
}

/* ---------- Avisos y resumen ---------- */
.aviso {
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-primary-soft-hover);
  border-radius: var(--radius-md);
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
  font-size: var(--text-sm);
}

.resumen {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.resumen strong {
  color: var(--color-ink);
}

.panel .resumen + .lista {
  margin-top: 0.9rem;
}

/* ---------- Lista de elementos ---------- */
.lista {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  min-width: 0;
  padding: 1.1rem 1.25rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  overflow-wrap: anywhere;
}

.item-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.6rem;
  margin-bottom: 0.45rem;
}

.chip {
  padding: 0.18rem 0.6rem;
  border-radius: var(--radius-pill);
  background: var(--color-tag-neutral-bg);
  color: var(--color-tag-neutral);
  font-size: var(--text-xs);
  font-weight: 700;
}

.chip-lugar {
  background: var(--color-stop-lugar-bg);
  color: var(--color-stop-lugar);
}

.chip-evento {
  background: var(--color-stop-evento-bg);
  color: var(--color-stop-evento);
}

.item-fecha {
  margin-left: auto;
  color: var(--color-subtle);
  font-size: var(--text-xs);
  font-weight: 600;
}

.item-titulo {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.25;
}

.item-enlace {
  color: var(--color-ink);
}

.item-enlace > [aria-hidden='true'] {
  display: inline-block;
  color: var(--color-primary);
  transition: transform var(--transition-base);
}

.item-enlace:hover {
  color: var(--color-primary);
}

.item-enlace:hover > [aria-hidden='true'] {
  transform: translateX(4px);
}

.estrellas {
  margin: 0.3rem 0 0;
  color: var(--color-star);
  font-size: 1.05rem;
  letter-spacing: 0.08em;
}

.comentario {
  margin: 0.45rem 0 0;
  padding-left: 0.85rem;
  border-left: 2px solid var(--color-border-strong);
  color: var(--color-text);
  white-space: pre-line;
}

/* ---------- Propuestas ---------- */
.propuestas-barra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-bottom: 0.9rem;
}

.filtros {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
}

.filtro {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 36px;
  padding: 0.3rem 0.85rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
}

.filtro:hover {
  color: var(--color-primary);
}

.filtro[aria-pressed='true'] {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.filtro-contador {
  font-size: var(--text-xs);
  opacity: 0.85;
}

.propuestas-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}

.enlace-accion {
  font-size: var(--text-sm);
  font-weight: 700;
}

.estado-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.18rem 0.6rem;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
}

.estado-punto {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: currentColor;
}

.estado-pendiente {
  border-color: var(--color-warning-border);
  background: var(--color-warning-bg);
  color: var(--color-warning);
}

.estado-aprobado {
  border-color: var(--color-success-border);
  background: var(--color-success-bg);
  color: var(--color-success);
}

.estado-rechazado {
  border-color: var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

.estado-ayuda {
  margin: 0.25rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.datos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0.65rem 0 0;
  padding: 0;
  list-style: none;
}

.datos li {
  padding: 0.15rem 0.55rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.propuesta-rechazado .item-titulo {
  color: var(--color-muted);
}

/* ---------- Estados vacío y error ---------- */
.estado {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.6rem;
  padding: clamp(1.25rem, 4vw, 1.75rem);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-muted);
}

.estado p {
  margin: 0;
}

.estado-icono {
  font-size: 1.6rem;
  line-height: 1;
}

.estado-titulo {
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: 600;
}

.estado-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.4rem;
}

.estado-error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

@media (max-width: 560px) {
  .item {
    padding: 1rem;
  }

  .item-fecha {
    flex-basis: 100%;
    margin-left: 0;
  }

  .pestana {
    flex: 1 1 0;
    justify-content: center;
    padding-inline: 0.5rem;
    font-size: var(--text-sm);
  }

  .estado-acciones,
  .estado-acciones .btn {
    width: 100%;
  }

  .filtros {
    width: 100%;
  }

  .filtro {
    flex: 1 1 auto;
    justify-content: center;
  }
}
</style>
