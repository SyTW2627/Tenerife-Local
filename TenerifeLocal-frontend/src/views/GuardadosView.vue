<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useFavoritosStore, type Favorito, type TipoFavorito } from '@/stores/favoritos'
import { useUsuarioStore } from '@/stores/usuario'

type Filtro = 'todos' | TipoFavorito
type Orden = 'recientes' | 'nombre' | 'proximos'
type EstadoEvento = 'proximo' | 'en-curso' | 'finalizado'

const favoritosStore = useFavoritosStore()
const usuarioStore = useUsuarioStore()
const filtro = ref<Filtro>('todos')
const orden = ref<Orden>('recientes')

// "Deshacer" tras quitar un elemento
const ultimoQuitado = ref<Favorito | null>(null)
let temporizadorDeshacer: ReturnType<typeof setTimeout> | null = null
const DURACION_DESHACER = 6000

const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'lugar', etiqueta: 'Lugares' },
  { valor: 'evento', etiqueta: 'Eventos' },
]

const ETIQUETAS_EVENTO: Record<EstadoEvento, string> = {
  proximo: 'Próximo',
  'en-curso': 'En curso',
  finalizado: 'Finalizado',
}

// URLs cuya carga ha fallado: se sustituye la foto por la portada de respaldo
const imagenesFallidas = ref<Record<string, boolean>>({})

function imagenDe(favorito: Favorito) {
  const url = favorito.imagen?.trim()
  return url && !imagenesFallidas.value[url] ? url : null
}

function marcarImagenFallida(url: string) {
  imagenesFallidas.value = { ...imagenesFallidas.value, [url]: true }
}

const totales = computed<Record<Filtro, number>>(() => ({
  todos: favoritosStore.favoritos.length,
  lugar: favoritosStore.favoritos.filter((f) => f.tipo === 'lugar').length,
  evento: favoritosStore.favoritos.filter((f) => f.tipo === 'evento').length,
}))

function estadoEvento(favorito: Favorito): EstadoEvento | null {
  if (favorito.tipo !== 'evento' || !favorito.fechaInicio) return null
  const ahora = Date.now()
  const inicio = new Date(favorito.fechaInicio).getTime()
  const fin = new Date(favorito.fechaFin ?? favorito.fechaInicio).getTime()
  if (Number.isNaN(inicio)) return null
  if (fin < ahora) return 'finalizado'
  return inicio > ahora ? 'proximo' : 'en-curso'
}

function compararProximos(a: Favorito, b: Favorito) {
  // Eventos por venir primero (el más cercano arriba); luego lugares; al final los finalizados
  const rango = (f: Favorito) => {
    const estado = estadoEvento(f)
    if (estado === 'finalizado') return 2
    return f.tipo === 'evento' && estado ? 0 : 1
  }
  return (
    rango(a) - rango(b) ||
    (a.fechaInicio ?? '').localeCompare(b.fechaInicio ?? '') ||
    a.titulo.localeCompare(b.titulo, 'es')
  )
}

const visibles = computed(() => {
  const lista =
    filtro.value === 'todos'
      ? [...favoritosStore.favoritos]
      : favoritosStore.favoritos.filter((f) => f.tipo === filtro.value)
  if (orden.value === 'nombre') return lista.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'))
  if (orden.value === 'proximos') return lista.sort(compararProximos)
  return lista.sort((a, b) => b.guardadoEn.localeCompare(a.guardadoEn))
})

function enlace(favorito: Favorito) {
  return `/${favorito.tipo === 'lugar' ? 'lugares' : 'eventos'}/${encodeURIComponent(favorito.id)}`
}

function formatearFecha(fecha?: string, conAnio = true) {
  if (!fecha) return null
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    ...(conAnio ? { year: 'numeric' } : {}),
  }).format(d)
}

function fechasEvento(favorito: Favorito) {
  const inicio = formatearFecha(favorito.fechaInicio)
  const fin = formatearFecha(favorito.fechaFin)
  if (!inicio) return null
  return fin && fin !== inicio ? `${inicio} – ${fin}` : inicio
}

function partesCalendario(fecha?: string) {
  if (!fecha) return null
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return null
  return {
    dia: new Intl.DateTimeFormat('es-ES', { day: '2-digit' }).format(d),
    mes: new Intl.DateTimeFormat('es-ES', { month: 'short' }).format(d).replace('.', ''),
  }
}

function limpiarDeshacer() {
  if (temporizadorDeshacer) clearTimeout(temporizadorDeshacer)
  temporizadorDeshacer = null
}

function quitar(favorito: Favorito) {
  const quitado = favoritosStore.quitar(favorito.tipo, favorito.id)
  if (!quitado) return
  limpiarDeshacer()
  ultimoQuitado.value = quitado
  temporizadorDeshacer = setTimeout(() => {
    ultimoQuitado.value = null
  }, DURACION_DESHACER)
}

function deshacer() {
  if (ultimoQuitado.value) favoritosStore.restaurar(ultimoQuitado.value)
  ultimoQuitado.value = null
  limpiarDeshacer()
}

onMounted(() => favoritosStore.sincronizar())
onUnmounted(limpiarDeshacer)
</script>

<template>
  <section class="guardados-page" aria-labelledby="guardados-titulo">
    <header class="page-heading">
      <div>
        <p class="eyebrow">
          <span class="section-index" aria-hidden="true">Tu lista</span> Para después
        </p>
        <h1 id="guardados-titulo">Mis <em>guardados</em></h1>
        <p class="page-subtitle">
          Los lugares y eventos que has marcado para no perderles la pista.
        </p>
      </div>
    </header>

    <p v-if="!usuarioStore.usuario" class="aviso" role="note">
      Estás guardando sin iniciar sesión: tu lista se conserva en este navegador.
      <RouterLink to="/login">Inicia sesión</RouterLink> y se añadirá a tu cuenta en este
      dispositivo.
    </p>

    <p v-if="favoritosStore.errorPersistencia" class="aviso aviso-error" role="alert">
      {{ favoritosStore.errorPersistencia }}
    </p>

    <!-- Estado vacío -->
    <div v-if="favoritosStore.total === 0" class="vacio">
      <span class="contour" aria-hidden="true" />
      <span class="vacio-icono" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path
            d="M6.5 3.5h11a1 1 0 0 1 1 1v15.2a.6.6 0 0 1-.95.49L12 16.3l-5.55 3.89a.6.6 0 0 1-.95-.49V4.5a1 1 0 0 1 1-1Z"
          />
        </svg>
      </span>
      <h2>Aún no has guardado nada</h2>
      <p>
        Pulsa el marcador de cualquier lugar o evento para guardarlo aquí y volver a él cuando
        planifiques tu escapada.
      </p>
      <div class="acciones">
        <RouterLink to="/lugares" class="btn btn-primary">
          Explorar lugares <span aria-hidden="true">→</span>
        </RouterLink>
        <RouterLink to="/eventos" class="btn btn-secondary">Ver eventos</RouterLink>
      </div>
    </div>

    <template v-else>
      <div class="toolbar">
        <div class="filtros" role="group" aria-label="Filtrar guardados por tipo">
          <button
            v-for="opcion in FILTROS"
            :key="opcion.valor"
            type="button"
            class="filtro"
            :aria-pressed="filtro === opcion.valor"
            @click="filtro = opcion.valor"
          >
            {{ opcion.etiqueta }}
            <span class="filtro-contador">{{ totales[opcion.valor] }}</span>
          </button>
        </div>

        <label class="orden">
          <span>Ordenar por</span>
          <select v-model="orden">
            <option value="recientes">Guardados recientemente</option>
            <option value="proximos">Próximos eventos primero</option>
            <option value="nombre">Nombre (A–Z)</option>
          </select>
        </label>
      </div>

      <p v-if="favoritosStore.sincronizando" class="sincronizando" role="status">
        <span class="punto" aria-hidden="true" /> Actualizando la información de tus guardados…
      </p>
      <div v-else-if="favoritosStore.errorSincronizacion" class="aviso aviso-error" role="alert">
        <span>{{ favoritosStore.errorSincronizacion }} Te mostramos los datos guardados.</span>
        <button type="button" class="btn btn-secondary" @click="favoritosStore.sincronizar()">
          Reintentar
        </button>
      </div>

      <div v-if="visibles.length === 0" class="vacio vacio-filtro">
        <p>
          {{ filtro === 'lugar' ? 'No tienes lugares guardados.' : 'No tienes eventos guardados.' }}
        </p>
        <div class="acciones">
          <RouterLink :to="filtro === 'lugar' ? '/lugares' : '/eventos'" class="btn btn-primary">
            {{ filtro === 'lugar' ? 'Explorar lugares' : 'Ver eventos' }}
            <span aria-hidden="true">→</span>
          </RouterLink>
          <button type="button" class="btn btn-secondary" @click="filtro = 'todos'">
            Ver todos
          </button>
        </div>
      </div>

      <ul v-else class="lista">
        <li
          v-for="favorito in visibles"
          :key="`${favorito.tipo}-${favorito.id}`"
          class="guardado-card"
          :class="[
            `guardado-${favorito.tipo}`,
            { 'no-disponible': favorito.noDisponible },
            estadoEvento(favorito) === 'finalizado' && 'evento-finalizado',
          ]"
        >
          <div
            class="portada"
            :class="[
              favorito.etiquetaVisual && `portada-${favorito.etiquetaVisual}`,
              { 'portada-sin-imagen': !imagenDe(favorito) },
            ]"
            aria-hidden="true"
          >
            <img
              v-if="imagenDe(favorito)"
              :src="imagenDe(favorito)!"
              alt=""
              loading="lazy"
              @error="marcarImagenFallida(imagenDe(favorito)!)"
            />
            <span v-else class="contour" />
            <span
              v-if="favorito.tipo === 'evento' && partesCalendario(favorito.fechaInicio)"
              class="calendario"
            >
              <span class="calendario-dia">{{ partesCalendario(favorito.fechaInicio)!.dia }}</span>
              <span class="calendario-mes">{{ partesCalendario(favorito.fechaInicio)!.mes }}</span>
            </span>
          </div>

          <div class="cuerpo">
            <div class="chips">
              <span class="chip" :class="`chip-${favorito.tipo}`">
                {{ favorito.tipo === 'lugar' ? 'Lugar' : 'Evento' }}
              </span>
              <span
                v-if="estadoEvento(favorito)"
                class="chip chip-estado"
                :class="`estado-${estadoEvento(favorito)}`"
              >
                {{ ETIQUETAS_EVENTO[estadoEvento(favorito)!] }}
              </span>
              <span v-if="favorito.noDisponible" class="chip chip-no-disponible">
                Ya no está disponible
              </span>
            </div>

            <h2 class="titulo">
              <RouterLink
                v-if="!favorito.noDisponible"
                :to="enlace(favorito)"
                class="titulo-enlace"
              >
                {{ favorito.titulo }}
              </RouterLink>
              <template v-else>{{ favorito.titulo }}</template>
            </h2>

            <ul class="datos">
              <template v-if="favorito.tipo === 'evento'">
                <li v-if="fechasEvento(favorito)">
                  <span aria-hidden="true">📅</span> {{ fechasEvento(favorito) }}
                </li>
                <li v-if="favorito.lugarNombre">
                  <span aria-hidden="true">📍</span> {{ favorito.lugarNombre }}
                </li>
                <li v-if="favorito.tipoEvento" class="dato-tipo">{{ favorito.tipoEvento }}</li>
              </template>
              <template v-else>
                <li v-if="favorito.zona">
                  <span aria-hidden="true">🗺️</span> Zona {{ favorito.zona }}
                </li>
                <li v-for="categoria in favorito.categorias ?? []" :key="categoria">
                  {{ categoria }}
                </li>
              </template>
            </ul>

            <div class="pie">
              <time class="guardado-en" :datetime="favorito.guardadoEn">
                Guardado el {{ formatearFecha(favorito.guardadoEn) }}
              </time>
              <div class="pie-acciones">
                <button
                  type="button"
                  class="quitar"
                  :aria-label="`Quitar «${favorito.titulo}» de guardados`"
                  @click="quitar(favorito)"
                >
                  Quitar
                </button>
                <RouterLink
                  v-if="!favorito.noDisponible"
                  :to="enlace(favorito)"
                  class="ver-ficha link-arrow"
                  :aria-label="`Ver ficha de «${favorito.titulo}»`"
                >
                  Ver ficha <span aria-hidden="true">→</span>
                </RouterLink>
              </div>
            </div>
          </div>
        </li>
      </ul>
    </template>

    <!-- Confirmación con opción de deshacer -->
    <div class="toast-zona" role="status" aria-live="polite">
      <Transition name="toast">
        <div v-if="ultimoQuitado" class="toast">
          <span> «{{ ultimoQuitado.titulo }}» se ha quitado de tus guardados. </span>
          <button type="button" class="toast-deshacer" @click="deshacer">Deshacer</button>
        </div>
      </Transition>
    </div>
  </section>
</template>

<style scoped>
.guardados-page {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: clamp(2.5rem, 6vw, 4rem) var(--page-gutter) 3rem;
  color: var(--color-text);
}

/* ---------- Cabecera ---------- */
.page-heading {
  margin-bottom: clamp(1.5rem, 3.5vw, 2rem);
  padding-bottom: clamp(1.5rem, 3vw, 2rem);
  border-bottom: 1px solid var(--color-border);
}

.page-heading h1 {
  margin: 0 0 0.75rem;
  font-size: clamp(3rem, 8vw, 5.25rem);
  font-weight: 500;
  line-height: 0.95;
  letter-spacing: -0.04em;
}

.page-heading h1 em {
  color: var(--color-primary);
}

.page-subtitle {
  max-width: 48ch;
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-lg);
}

/* ---------- Avisos ---------- */
.aviso {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin: 0 0 1.25rem;
  padding: 0.8rem 1rem;
  border: 1px solid var(--color-primary-soft-hover);
  border-radius: var(--radius-md);
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
  font-size: var(--text-sm);
}

.aviso a {
  font-weight: 700;
  text-decoration: underline;
}

.aviso-error {
  border-color: var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

.aviso .btn {
  min-height: 36px;
  padding: 0.4rem 0.95rem;
}

.sincronizando {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 0 1rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.punto {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: var(--color-primary);
  animation: latido 1s ease-in-out infinite alternate;
}

@keyframes latido {
  to {
    opacity: 0.25;
  }
}

/* ---------- Barra de herramientas ---------- */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  margin-bottom: 1.25rem;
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
  gap: 0.4rem;
  min-height: 36px;
  padding: 0.35rem 0.9rem;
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
  min-width: 1.4rem;
  padding: 0 0.35rem;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font-size: var(--text-xs);
  text-align: center;
}

.filtro[aria-pressed='true'] .filtro-contador {
  background: rgb(255 255 255 / 22%);
  color: var(--color-on-primary);
}

.orden {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.orden select {
  min-height: 40px;
  padding: 0.4rem 0.75rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-ink);
  font-weight: 600;
  cursor: pointer;
}

.orden select:focus-visible {
  border-color: var(--color-primary);
}

/* ---------- Lista ---------- */
.lista {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.guardado-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  transition:
    box-shadow var(--transition-base),
    border-color var(--transition-base);
  animation: fade-up 320ms var(--ease-out) both;
}

.guardado-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
}

.portada {
  position: relative;
  height: 112px;
  overflow: hidden;
  isolation: isolate;
  background: linear-gradient(150deg, var(--color-primary), var(--color-night));
  color: rgb(255 255 255 / 10%);
}

.portada-rojo {
  background: linear-gradient(140deg, #f4d3bd 0%, #e9a27c 100%);
  color: rgb(122 40 12 / 30%);
}

.portada-turquesa {
  background: linear-gradient(140deg, #cfe9e6 0%, #7fbdb8 100%);
  color: rgb(14 78 74 / 28%);
}

.portada img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.portada .contour {
  inset: -40% -20%;
  z-index: -1;
}

.portada:not(.portada-sin-imagen)::after {
  /* Velo inferior para que la fecha blanca se lea sobre cualquier foto */
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgb(0 0 0 / 55%), transparent 65%);
  pointer-events: none;
}

.calendario {
  position: absolute;
  z-index: 1;
  bottom: 0.75rem;
  left: 1.1rem;
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  color: #ffffff;
  font-family: var(--font-display);
}

.calendario-dia {
  font-size: 2.6rem;
  line-height: 0.9;
  letter-spacing: -0.04em;
}

.calendario-mes {
  font-size: 1.05rem;
  font-style: italic;
  color: rgb(255 255 255 / 85%);
}

.cuerpo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.6rem;
  padding: 1.1rem 1.25rem 1.1rem;
  overflow-wrap: anywhere;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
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

.estado-proximo {
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
}

.estado-en-curso {
  background: var(--color-success-bg);
  color: var(--color-success);
}

.estado-finalizado,
.chip-no-disponible {
  background: var(--color-tag-neutral-bg);
  color: var(--color-tag-neutral);
}

.titulo {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
  line-height: 1.2;
}

.titulo-enlace {
  color: var(--color-ink);
}

.titulo-enlace:hover {
  color: var(--color-primary);
}

.datos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.9rem;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.dato-tipo {
  text-transform: capitalize;
}

.pie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-top: auto;
  padding-top: 0.85rem;
  border-top: 1px dashed var(--color-border-strong);
}

.guardado-en {
  color: var(--color-subtle);
  font-size: var(--text-xs);
  font-weight: 600;
}

.pie-acciones {
  display: flex;
  align-items: center;
  gap: 0.25rem 1rem;
}

.quitar {
  min-height: 36px;
  padding: 0.3rem 0.1rem;
  border: 0;
  background: transparent;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
  text-decoration: underline;
  text-decoration-color: var(--color-border-strong);
  text-underline-offset: 3px;
}

.quitar:hover {
  color: var(--color-error);
  text-decoration-color: currentColor;
}

.ver-ficha {
  color: var(--color-primary);
  font-size: var(--text-sm);
  font-weight: 700;
}

.no-disponible .portada,
.evento-finalizado .portada {
  filter: grayscale(0.7);
  opacity: 0.8;
}

.no-disponible .titulo {
  color: var(--color-muted);
}

/* ---------- Estados vacíos ---------- */
.vacio {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  padding: clamp(1.5rem, 4vw, 2.5rem);
  overflow: hidden;
  isolation: isolate;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  color: var(--color-muted);
}

.vacio .contour {
  inset: -30% -40% -30% 45%;
  z-index: -1;
  color: var(--color-primary-soft);
}

.vacio h2 {
  margin: 0;
  font-size: var(--text-2xl);
}

.vacio p {
  max-width: 56ch;
  margin: 0;
}

.vacio-icono svg {
  width: 2.25rem;
  height: 2.25rem;
  fill: var(--color-primary-soft);
  stroke: var(--color-primary);
  stroke-width: 1.6;
  stroke-linejoin: round;
}

.vacio-filtro {
  border-radius: var(--radius-lg);
}

.acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.25rem;
}

/* ---------- Toast "Deshacer" ---------- */
.toast-zona {
  position: fixed;
  right: 0;
  bottom: clamp(1rem, 3vw, 1.5rem);
  left: 0;
  z-index: 60;
  display: flex;
  justify-content: center;
  padding: 0 var(--page-gutter);
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 1rem;
  max-width: 560px;
  padding: 0.75rem 0.75rem 0.75rem 1.1rem;
  border-radius: var(--radius-pill);
  background: var(--color-night);
  box-shadow: var(--shadow-lg);
  color: #ffffff;
  font-size: var(--text-sm);
  pointer-events: auto;
}

.toast-deshacer {
  flex: 0 0 auto;
  min-height: 36px;
  padding: 0.35rem 0.95rem;
  border: 1px solid rgb(255 255 255 / 45%);
  border-radius: var(--radius-pill);
  background: transparent;
  color: #ffffff;
  font-weight: 700;
  cursor: pointer;
}

.toast-deshacer:hover {
  background: rgb(255 255 255 / 14%);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity var(--transition-base),
    transform var(--transition-base);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (max-width: 560px) {
  .filtros,
  .orden {
    width: 100%;
  }

  .filtro {
    flex: 1;
    justify-content: center;
  }

  .orden select {
    flex: 1;
  }

  .acciones,
  .acciones .btn {
    width: 100%;
  }

  .toast {
    border-radius: var(--radius-lg);
  }
}
</style>
