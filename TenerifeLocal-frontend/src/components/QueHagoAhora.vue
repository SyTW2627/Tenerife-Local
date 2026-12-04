<!-- Recomendador contextual "¿Qué hago ahora?" (lógica en utils/recomendador.ts) -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import api from '@/api'
import BotonFavorito from '@/components/BotonFavorito.vue'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { normalizarPerfilCliente } from '@/constants/taxonomia'
import { useUsuarioStore } from '@/stores/usuario'
import {
  FRANJAS,
  TIPOS_PLAN,
  construirContexto,
  describirContexto,
  recomendarConRespaldo,
  type EventoCandidato,
  type Franja,
  type LugarCandidato,
  type MomentoElegido,
  type TipoPlan,
} from '@/utils/recomendador'

const props = withDefaults(defineProps<{ porPagina?: number }>(), { porPagina: 6 })

const usuarioStore = useUsuarioStore()

const lugares = ref<LugarCandidato[]>([])
const eventos = ref<EventoCandidato[]>([])
const cargando = ref(true)
const error = ref<string | null>(null)
const avisoCarga = ref<string | null>(null)

const momento = ref<MomentoElegido>('ahora')
const tipoPlan = ref<TipoPlan>('todo')
const ahora = ref(new Date())
const pagina = ref(0)

const MOMENTOS: { valor: MomentoElegido; etiqueta: string }[] = [
  { valor: 'ahora', etiqueta: 'Ahora' },
  ...(Object.keys(FRANJAS) as Franja[]).map((franja) => ({
    valor: franja,
    etiqueta: FRANJAS[franja].etiqueta,
  })),
]

const PLANES = (Object.keys(TIPOS_PLAN) as TipoPlan[]).map((valor) => ({
  valor,
  etiqueta: TIPOS_PLAN[valor].etiqueta,
}))

const perfil = computed(() =>
  usuarioStore.usuario?.perfilViajero
    ? normalizarPerfilCliente(usuarioStore.usuario.perfilViajero)
    : null,
)

/** con-gustos | sin-gustos (sesión sin preferencias) | invitado */
const personalizacion = computed(() => {
  if (!usuarioStore.usuario) return 'invitado'
  return perfil.value?.gustos.length ? 'con-gustos' : 'sin-gustos'
})

const resultado = computed(() =>
  recomendarConRespaldo({
    lugares: lugares.value,
    eventos: eventos.value,
    contexto: construirContexto(ahora.value, momento.value),
    perfil: perfil.value,
    tipoPlan: tipoPlan.value,
  }),
)

const totalPaginas = computed(() =>
  Math.max(1, Math.ceil(resultado.value.sugerencias.length / props.porPagina)),
)

const visibles = computed(() => {
  const inicio = (pagina.value % totalPaginas.value) * props.porPagina
  return resultado.value.sugerencias.slice(inicio, inicio + props.porPagina)
})

const descripcionContexto = computed(() => describirContexto(resultado.value.contexto))

const mensajeAjuste = computed(() => {
  const { ajuste, contexto } = resultado.value
  if (ajuste === 'sin-filtro') {
    return `No hemos encontrado planes de «${TIPOS_PLAN[tipoPlan.value].etiqueta}» para este momento; te proponemos otras ideas.`
  }
  if (ajuste === 'siguiente-franja') {
    const cuando = contexto.diaRelativo === 'hoy' ? 'hoy' : 'mañana'
    return `A estas horas hay poco abierto. Te adelantamos planes para ${cuando} ${FRANJAS[contexto.franja].frase}.`
  }
  return null
})

const anuncio = computed(() => {
  const total = resultado.value.sugerencias.length
  if (cargando.value || error.value || total === 0) return ''
  return `${total} ${total === 1 ? 'plan' : 'planes'} ${FRANJAS[resultado.value.contexto.franja].frase}`
})

// Al cambiar el contexto se vuelve a la primera página
watch([momento, tipoPlan], () => {
  pagina.value = 0
})

function otrasIdeas() {
  ahora.value = new Date()
  pagina.value += 1
}

function esLugar(valor: unknown): valor is LugarCandidato {
  if (typeof valor !== 'object' || valor === null) return false
  const v = valor as Record<string, unknown>
  return typeof v._id === 'string' && typeof v.nombre === 'string'
}

function esEvento(valor: unknown): valor is EventoCandidato {
  if (typeof valor !== 'object' || valor === null) return false
  const v = valor as Record<string, unknown>
  return (
    typeof v._id === 'string' &&
    typeof v.titulo === 'string' &&
    typeof v.fechaInicio === 'string' &&
    typeof v.fechaFin === 'string'
  )
}

async function cargar() {
  cargando.value = true
  error.value = null
  avisoCarga.value = null
  ahora.value = new Date()
  const [rLugares, rEventos] = await Promise.allSettled([
    api.get<unknown>('/lugares'),
    api.get<unknown>('/eventos', { params: { periodo: 'proximos' } }),
  ])

  lugares.value =
    rLugares.status === 'fulfilled' && Array.isArray(rLugares.value.data)
      ? rLugares.value.data.filter(esLugar)
      : []
  eventos.value =
    rEventos.status === 'fulfilled' && Array.isArray(rEventos.value.data)
      ? rEventos.value.data.filter(esEvento)
      : []

  if (rLugares.status === 'rejected' && rEventos.status === 'rejected') {
    error.value = 'No hemos podido cargar lugares ni eventos. Comprueba tu conexión.'
  } else if (rLugares.status === 'rejected') {
    avisoCarga.value = 'No hemos podido cargar los lugares; de momento te sugerimos eventos.'
  } else if (rEventos.status === 'rejected') {
    avisoCarga.value = 'No hemos podido cargar la agenda; de momento te sugerimos lugares.'
  }
  cargando.value = false
}

onMounted(cargar)
</script>

<template>
  <section class="que-hago" aria-labelledby="que-hago-titulo">
    <header class="que-hago-heading">
      <div>
        <p class="eyebrow"><span class="section-index" aria-hidden="true">00</span> Recomendador</p>
        <h2 id="que-hago-titulo">¿Qué hago <em>ahora</em>?</h2>
        <p class="contexto">{{ descripcionContexto }}</p>
      </div>
    </header>

    <div class="controles">
      <fieldset class="grupo">
        <legend>¿Cuándo?</legend>
        <div class="opciones">
          <label v-for="opcion in MOMENTOS" :key="opcion.valor" class="opcion">
            <input v-model="momento" type="radio" name="que-hago-momento" :value="opcion.valor" />
            <span>{{ opcion.etiqueta }}</span>
          </label>
        </div>
      </fieldset>

      <fieldset class="grupo">
        <legend>¿Qué te apetece?</legend>
        <div class="opciones">
          <label v-for="opcion in PLANES" :key="opcion.valor" class="opcion">
            <input v-model="tipoPlan" type="radio" name="que-hago-plan" :value="opcion.valor" />
            <span>{{ opcion.etiqueta }}</span>
          </label>
        </div>
      </fieldset>
    </div>

    <p class="personalizacion" :class="`personalizacion--${personalizacion}`">
      <template v-if="personalizacion === 'con-gustos'">
        <span aria-hidden="true">✨</span> Ordenado según tus gustos:
        <strong>{{ perfil!.gustos.join(', ') }}</strong
        >.
        <RouterLink to="/profile">Cambiar</RouterLink>
      </template>
      <template v-else-if="personalizacion === 'sin-gustos'">
        Te sugerimos lo mejor valorado y lo que encaja con el momento.
        <RouterLink to="/profile">Indica tus gustos</RouterLink> para afinar las ideas.
      </template>
      <template v-else>
        Sugerencias generales según la hora y la agenda.
        <RouterLink to="/login">Inicia sesión</RouterLink> para que tengan en cuenta tus gustos.
      </template>
    </p>

    <p class="sr-only" aria-live="polite">{{ anuncio }}</p>

    <SkeletonLoader v-if="cargando" variant="cards" :count="3" label="Buscando planes..." />

    <div v-else-if="error" class="estado estado-error" role="alert">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="cargar">Intentar de nuevo</button>
    </div>

    <div v-else-if="resultado.sugerencias.length === 0" class="estado">
      <p class="estado-titulo">Ahora mismo no tenemos planes que proponerte.</p>
      <p>Explora el catálogo completo o genera una ruta para los próximos días.</p>
      <div class="estado-acciones">
        <RouterLink to="/lugares" class="btn btn-primary">
          Explorar lugares <span aria-hidden="true">→</span>
        </RouterLink>
        <RouterLink to="/eventos" class="btn btn-secondary">Ver la agenda</RouterLink>
      </div>
    </div>

    <template v-else>
      <p v-if="avisoCarga" class="aviso" role="note">{{ avisoCarga }}</p>
      <p v-if="mensajeAjuste" class="aviso" role="status">{{ mensajeAjuste }}</p>

      <ul class="sugerencias">
        <li
          v-for="(sugerencia, indice) in visibles"
          :key="sugerencia.clave"
          class="sugerencia"
          :class="[`sugerencia-${sugerencia.tipo}`, { destacada: indice === 0 && pagina === 0 }]"
          :style="{ '--i': indice }"
        >
          <div class="sugerencia-cabecera">
            <span class="chip" :class="`chip-${sugerencia.tipo}`">
              {{ sugerencia.tipo === 'lugar' ? 'Lugar' : 'Evento' }}
            </span>
            <span v-if="indice === 0 && pagina === 0" class="chip chip-destacada">
              Mejor opción
            </span>
            <BotonFavorito class="sugerencia-fav" :item="sugerencia.favorito" />
          </div>

          <h3 class="sugerencia-titulo">
            <RouterLink :to="sugerencia.enlace">{{ sugerencia.titulo }}</RouterLink>
          </h3>

          <p v-if="sugerencia.cuando || sugerencia.zona || sugerencia.lugarNombre" class="datos">
            <span v-if="sugerencia.cuando">
              <span aria-hidden="true">🕒</span> {{ sugerencia.cuando }}
            </span>
            <span v-if="sugerencia.zona">
              <span aria-hidden="true">🗺️</span> Zona {{ sugerencia.zona }}
            </span>
            <span v-if="sugerencia.lugarNombre">
              <span aria-hidden="true">📍</span> {{ sugerencia.lugarNombre }}
            </span>
          </p>

          <ul v-if="sugerencia.motivos.length" class="motivos" aria-label="Por qué te lo sugerimos">
            <li v-for="motivo in sugerencia.motivos" :key="motivo">{{ motivo }}</li>
          </ul>

          <div class="sugerencia-pie">
            <span v-if="sugerencia.categorias.length" class="categorias">
              {{ sugerencia.categorias.slice(0, 2).join(' · ') }}
            </span>
            <RouterLink
              :to="sugerencia.enlace"
              class="ver-ficha link-arrow"
              :aria-label="`Ver ficha de «${sugerencia.titulo}»`"
            >
              Ver ficha <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </li>
      </ul>

      <div class="pie">
        <button
          v-if="totalPaginas > 1"
          type="button"
          class="btn btn-secondary otras-ideas"
          @click="otrasIdeas"
        >
          <span aria-hidden="true">↻</span> Otras ideas
          <span class="pagina">({{ (pagina % totalPaginas) + 1 }}/{{ totalPaginas }})</span>
        </button>
        <RouterLink to="/rutas/nueva" class="enlace-ruta link-arrow">
          ¿Más de un día? Genera una ruta completa <span aria-hidden="true">→</span>
        </RouterLink>
      </div>
    </template>
  </section>
</template>

<style scoped>
.que-hago {
  width: 100%;
  min-width: 0;
  color: var(--color-text);
}

.que-hago-heading {
  margin-bottom: 1.25rem;
}

.que-hago-heading h2 {
  margin: 0;
  font-size: var(--text-3xl);
}

.que-hago-heading h2 em {
  color: var(--color-primary);
}

.contexto {
  margin: 0.6rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-lg);
}

.contexto::first-letter {
  text-transform: uppercase;
}

/* ---------- Controles: radios con aspecto de chips ---------- */
.controles {
  display: grid;
  gap: 0.9rem;
  margin-bottom: 1rem;
  padding: clamp(1rem, 3vw, 1.25rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.grupo {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.grupo legend {
  margin-bottom: 0.45rem;
  padding: 0;
  color: var(--color-ink);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.opciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.opcion {
  position: relative;
  cursor: pointer;
}

.opcion input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.opcion span {
  display: inline-flex;
  align-items: center;
  min-height: 38px;
  padding: 0.4rem 0.95rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: 600;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.opcion:hover span {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.opcion input:checked + span {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.opcion input:focus-visible + span {
  box-shadow: var(--focus-ring);
}

/* ---------- Personalización y avisos ---------- */
.personalizacion {
  margin: 0 0 1.25rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.personalizacion strong {
  color: var(--color-ink);
}

.personalizacion a {
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.aviso {
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-primary-soft-hover);
  border-radius: var(--radius-md);
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
  font-size: var(--text-sm);
}

/* ---------- Sugerencias ---------- */
.sugerencias {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sugerencia {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.6rem;
  padding: 1.15rem 1.25rem;
  border: 1px solid var(--color-border);
  border-top: 3px solid var(--color-stop-lugar);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  overflow-wrap: anywhere;
  animation: fade-up 360ms var(--ease-out) both;
  animation-delay: calc(var(--i, 0) * 40ms);
  transition:
    box-shadow var(--transition-base),
    border-color var(--transition-base);
}

.sugerencia-evento {
  border-top-color: var(--color-stop-evento);
}

.sugerencia:hover {
  box-shadow: var(--shadow-md);
}

.sugerencia:focus-within {
  box-shadow: var(--shadow-md), var(--focus-ring);
}

/* La mejor opción ocupa dos columnas en escritorio */
.destacada {
  background:
    radial-gradient(ellipse at 100% 0%, rgb(226 89 43 / 8%), transparent 55%), var(--color-surface);
}

@media (min-width: 760px) {
  .destacada {
    grid-column: span 2;
  }

  .destacada .sugerencia-titulo {
    font-size: 1.75rem;
  }
}

.sugerencia-cabecera {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.sugerencia-fav {
  margin-left: auto;
  width: 2.25rem;
  height: 2.25rem;
  background: var(--color-surface-muted);
  box-shadow: none;
}

.chip {
  padding: 0.18rem 0.6rem;
  border-radius: var(--radius-pill);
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

.chip-destacada {
  background: var(--color-accent-soft);
  color: var(--color-tag-must);
}

.sugerencia-titulo {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 600;
  line-height: 1.2;
}

.sugerencia-titulo a {
  color: var(--color-ink);
}

.sugerencia-titulo a:hover {
  color: var(--color-primary);
}

.datos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.9rem;
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.motivos {
  display: grid;
  gap: 0.3rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--text-sm);
}

.motivos li {
  position: relative;
  padding-left: 1.4rem;
  color: var(--color-text);
}

.motivos li::before {
  content: '✓';
  position: absolute;
  left: 0;
  color: var(--color-success);
  font-weight: 800;
}

.sugerencia-pie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: auto;
  padding-top: 0.75rem;
  border-top: 1px dashed var(--color-border-strong);
}

.categorias {
  color: var(--color-subtle);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.ver-ficha {
  margin-left: auto;
  color: var(--color-primary);
  font-size: var(--text-sm);
  font-weight: 700;
}

.pie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  margin-top: 1.25rem;
}

.pagina {
  color: var(--color-muted);
  font-weight: 600;
}

.enlace-ruta {
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 700;
}

.enlace-ruta:hover {
  color: var(--color-primary);
}

/* ---------- Estados ---------- */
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
}

.estado-error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

@media (max-width: 560px) {
  .opciones {
    flex-wrap: nowrap;
    margin: 0 calc(-1 * clamp(1rem, 3vw, 1.25rem));
    padding: 0 clamp(1rem, 3vw, 1.25rem) 0.25rem;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .opcion {
    flex: 0 0 auto;
  }

  .otras-ideas,
  .estado-acciones,
  .estado-acciones .btn {
    width: 100%;
  }
}
</style>
