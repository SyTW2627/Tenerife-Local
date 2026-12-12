<script setup lang="ts">
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import MapaRuta from '@/components/MapaRuta.vue'
import RutaParada from '@/components/RutaParada.vue'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { TIPOS_PARADA } from '@/constants/rutas'
import { computed, nextTick, ref, watch } from 'vue'
import {
  ErrorEdicion,
  editarHorario,
  moverADia,
  moverParada,
  quitarParada,
} from '@/utils/edicionRuta'
import {
  enlacesMapsDia,
  generarDocumentoImprimible,
  imprimirDocumento,
  textoEnlacesRuta,
} from '@/utils/exportarRuta'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useRutasStore, type DiaRuta } from '@/stores/rutas'
import CustomTimePicker from '@/components/CustomTimePicker.vue'

const route = useRoute()
const router = useRouter()
const rutasStore = useRutasStore()
const errorEliminar = ref<string | null>(null)
const confirmandoBorrado = ref(false)
const eliminando = ref(false)
const raiz = ref<HTMLElement | null>(null)

// ---------- Edición del itinerario ----------
const editando = ref(false)
const estadoGuardado = ref('')
const errorEdicion = ref<string | null>(null)
const diasPrevios = ref<DiaRuta[] | null>(null)
/** Cada día debe conservar al menos una parada (SCRUM-119) */
const AVISO_UNICA_PARADA = 'Es la única parada del día: cada día necesita al menos una.'
const paradaAQuitar = ref<{ dia: number; indice: number } | null>(null)
const confirmandoRestaurar = ref(false)
const horario = ref<{ dia: number; indice: number; inicio: string; fin: string } | null>(null)
const errorHorario = ref<string | null>(null)

// ---------- Mapa ----------
const diaMapa = ref(0)
const paradaMapa = ref<number | null>(null)

/** Al pulsar una parada del itinerario se selecciona en el mapa */
function seleccionarEnMapa(dia: number, indice: number) {
  diaMapa.value = dia
  paradaMapa.value = indice
}

function seleccionarDiaMapa(dia: number) {
  diaMapa.value = dia
  paradaMapa.value = null
}

/** Desde el mapa: lleva a la parada en la línea de tiempo y le da el foco */
async function irAParada(dia: number, indice: number) {
  await nextTick()
  const parada = raiz.value?.querySelector<HTMLElement>(`[data-parada="${dia}-${indice}"]`)
  if (!parada) return
  parada.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  parada.querySelector<HTMLButtonElement>('.stop-toggle')?.focus({ preventScroll: true })
}

// ---------- Exportación ----------
const avisoExportar = ref('')
const errorExportar = ref<string | null>(null)

const ruta = computed(() => rutasStore.rutaActual)

const totalParadas = computed(
  () => ruta.value?.dias.reduce((total, dia) => total + dia.actividades.length, 0) ?? 0,
)

function formatearFecha(fecha: string, estilo: 'full' | 'corta' = 'full') {
  return new Intl.DateTimeFormat(
    'es-ES',
    estilo === 'full'
      ? { dateStyle: 'full', timeZone: 'UTC' }
      : { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' },
  ).format(new Date(fecha))
}

function plural(total: number, singular: string, pluralTexto: string) {
  return `${total} ${total === 1 ? singular : pluralTexto}`
}

/** Resumen del día: número de paradas y franja horaria total */
function resumenDia(dia: DiaRuta) {
  const paradas = plural(dia.actividades.length, 'parada', 'paradas')
  const primera = dia.actividades[0]
  const ultima = dia.actividades[dia.actividades.length - 1]
  return primera && ultima ? `${paradas} · ${primera.horaInicio}–${ultima.horaFin}` : paradas
}

/** Clave estable de una parada para que Vue conserve su estado (y el foco) al reordenar */
function claveParada(dia: DiaRuta, index: number) {
  const base = (a: DiaRuta['actividades'][number]) => `${a.tipo}-${a.referenciaId ?? a.titulo}`
  const propia = base(dia.actividades[index]!)
  const repetidas = dia.actividades.slice(0, index).filter((a) => base(a) === propia).length
  return `${propia}-${repetidas}`
}

function alternarEdicion() {
  editando.value = !editando.value
  errorEdicion.value = null
  horario.value = null
  if (!editando.value) diasPrevios.value = null
}

/**
 * Aplica una operación sobre los días y la guarda. Si la operación no es válida o falla el
 * guardado, el itinerario no cambia y se explica el motivo.
 */
async function aplicar(operacion: (dias: DiaRuta[]) => DiaRuta[], exito: string) {
  const actual = ruta.value
  if (!actual || rutasStore.guardando) return false
  errorEdicion.value = null

  let nuevos: DiaRuta[]
  try {
    nuevos = operacion(actual.dias)
  } catch (e) {
    errorEdicion.value = e instanceof ErrorEdicion ? e.message : 'No se pudo aplicar el cambio.'
    return false
  }
  if (nuevos === actual.dias) return false

  const previos = actual.dias
  estadoGuardado.value = 'Guardando cambios…'
  try {
    await rutasStore.guardarItinerario(actual._id, nuevos)
    diasPrevios.value = previos
    estadoGuardado.value = rutasStore.edicionLocal
      ? `${exito} Guardado en este navegador.`
      : `${exito} Cambios guardados.`
    return true
  } catch (e) {
    estadoGuardado.value = ''
    errorEdicion.value =
      e instanceof Error && e.message ? e.message : 'No se pudieron guardar los cambios.'
    return false
  }
}

/** Devuelve el foco al control equivalente de la parada tras moverla */
async function enfocar(dia: number, indice: number, preferido: 'subir' | 'bajar') {
  await nextTick()
  const parada = raiz.value?.querySelector(`[data-parada="${dia}-${indice}"]`)
  const otro = preferido === 'subir' ? 'bajar' : 'subir'
  const boton =
    parada?.querySelector<HTMLButtonElement>(`.edit-${preferido}:not(:disabled)`) ??
    parada?.querySelector<HTMLButtonElement>(`.edit-${otro}:not(:disabled)`)
  boton?.focus()
}

async function mover(dia: number, indice: number, delta: -1 | 1) {
  const titulo = ruta.value?.dias[dia]?.actividades[indice]?.titulo ?? 'La parada'
  const ok = await aplicar(
    (dias) => moverParada(dias, dia, indice, delta),
    `«${titulo}» ahora es la parada ${indice + delta + 1}.`,
  )
  if (ok) await enfocar(dia, indice + delta, delta < 0 ? 'subir' : 'bajar')
}

async function moverOtroDia(dia: number, indice: number, evento: Event) {
  const select = evento.target as HTMLSelectElement
  const destino = Number(select.value)
  select.value = ''
  if (!Number.isInteger(destino) || !ruta.value?.dias[destino]) return
  const titulo = ruta.value.dias[dia]?.actividades[indice]?.titulo ?? 'La parada'
  await aplicar(
    (dias) => moverADia(dias, dia, indice, destino),
    `«${titulo}» se ha movido al final del día ${ruta.value.dias[destino]!.diaNumero}.`,
  )
}

function pedirQuitar(dia: number, indice: number) {
  errorEdicion.value = null
  paradaAQuitar.value = { dia, indice }
}

const paradaPendiente = computed(() => {
  const p = paradaAQuitar.value
  return p ? (ruta.value?.dias[p.dia]?.actividades[p.indice] ?? null) : null
})

async function confirmarQuitar() {
  const p = paradaAQuitar.value
  if (!p) return
  const titulo = paradaPendiente.value?.titulo ?? 'La parada'
  const diaNumero = ruta.value?.dias[p.dia]?.diaNumero
  await aplicar(
    (dias) => quitarParada(dias, p.dia, p.indice),
    `«${titulo}» se ha quitado del día ${diaNumero}.`,
  )
  paradaAQuitar.value = null
}

async function deshacer() {
  const previos = diasPrevios.value
  if (!previos) return
  if (await aplicar(() => previos, 'Cambio deshecho.')) diasPrevios.value = null
}

function abrirHorario(dia: number, indice: number) {
  const actividad = ruta.value?.dias[dia]?.actividades[indice]
  if (!actividad) return
  errorHorario.value = null
  horario.value = { dia, indice, inicio: actividad.horaInicio, fin: actividad.horaFin }
}

async function guardarHorario() {
  const h = horario.value
  if (!h) return
  errorHorario.value = null
  try {
    editarHorario(ruta.value?.dias ?? [], h.dia, h.indice, h.inicio, h.fin)
  } catch (e) {
    errorHorario.value = e instanceof Error ? e.message : 'Horario no válido.'
    return
  }
  const ok = await aplicar(
    (dias) => editarHorario(dias, h.dia, h.indice, h.inicio, h.fin),
    `Nuevo horario: ${h.inicio}–${h.fin}.`,
  )
  if (ok) horario.value = null
}

async function restaurarOriginal() {
  const id = ruta.value?._id
  if (!id) return
  await rutasStore.descartarEdicionLocal(id)
  confirmandoRestaurar.value = false
  diasPrevios.value = null
  estadoGuardado.value = 'Se ha restaurado el itinerario original.'
}

// ---------- Exportar ----------
function avisar(mensaje: string) {
  errorExportar.value = null
  avisoExportar.value = mensaje
}

async function copiar(texto: string, exito: string) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Sin portapapeles')
    await navigator.clipboard.writeText(texto)
    avisar(exito)
  } catch {
    avisoExportar.value = ''
    errorExportar.value =
      'No hemos podido copiar el enlace. Ábrelo en Google Maps y compártelo desde allí.'
  }
}

function copiarEnlacesDia(dia: DiaRuta) {
  const texto = enlacesMapsDia(dia)
    .map((e) => e.url)
    .join('\n')
  return copiar(texto, `Enlace de Google Maps del día ${dia.diaNumero} copiado.`)
}

function copiarEnlacesRuta() {
  if (!ruta.value) return
  return copiar(textoEnlacesRuta(ruta.value), 'Enlaces de Google Maps de todos los días copiados.')
}

function exportarPdf() {
  if (!ruta.value) return
  try {
    imprimirDocumento(generarDocumentoImprimible(ruta.value))
    avisar('Se ha abierto el diálogo de impresión: elige «Guardar como PDF» para descargarlo.')
  } catch {
    avisoExportar.value = ''
    errorExportar.value = 'No se ha podido preparar el PDF. Inténtalo de nuevo.'
  }
}

function cargar() {
  const id = route.params.id
  // Al navegar a la ficha de una parada cambia params.id: no se debe pedir como ruta
  if (route.name === 'Detalle ruta' && typeof id === 'string') void rutasStore.obtenerRuta(id)
}

watch(() => route.params.id, cargar, { immediate: true })

function pedirConfirmacion() {
  errorEliminar.value = null
  confirmandoBorrado.value = true
}

async function eliminar() {
  const id = route.params.id
  if (typeof id !== 'string' || eliminando.value) return

  eliminando.value = true
  try {
    await rutasStore.eliminarRuta(id)
    confirmandoBorrado.value = false
    await router.push({ name: 'Mis rutas' })
  } catch (e) {
    confirmandoBorrado.value = false
    errorEliminar.value =
      rutasStore.error ?? (e instanceof Error ? e.message : 'No se pudo eliminar la ruta.')
  } finally {
    eliminando.value = false
  }
}
</script>

<template>
  <section ref="raiz" class="detail-page">
    <RouterLink :to="{ name: 'Mis rutas' }" class="back-link">← Volver a mis rutas</RouterLink>

    <!-- Solo se muestra el skeleton en la carga inicial; al borrar la ruta sigue visible -->
    <SkeletonLoader
      v-if="rutasStore.cargando && !ruta"
      variant="timeline"
      :count="3"
      label="Cargando ruta..."
    />

    <div v-else-if="!ruta" class="state-card state-error" role="alert">
      <h2>No hemos podido abrir esta ruta</h2>
      <p>{{ rutasStore.error ?? 'La ruta no existe o ya no está disponible.' }}</p>
      <div class="state-actions">
        <button type="button" class="btn btn-primary" @click="cargar">Intentar de nuevo</button>
        <RouterLink :to="{ name: 'Mis rutas' }" class="btn btn-secondary">
          Ver mis rutas
        </RouterLink>
      </div>
    </div>

    <article v-else>
      <header class="detail-heading">
        <div>
          <p class="eyebrow">
            <span class="section-index" aria-hidden="true">Ruta</span> Tu itinerario
          </p>
          <h1>{{ ruta.titulo }}</h1>
          <p class="detail-dates">
            {{ formatearFecha(ruta.fechaInicio) }}
            <template v-if="ruta.fechaInicio !== ruta.fechaFin">
              – {{ formatearFecha(ruta.fechaFin) }}
            </template>
          </p>
          <ul class="route-stats" aria-label="Resumen de la ruta">
            <li>
              <strong>{{ ruta.dias.length }}</strong>
              {{ ruta.dias.length === 1 ? 'día' : 'días' }}
            </li>
            <li>
              <strong>{{ totalParadas }}</strong> {{ totalParadas === 1 ? 'parada' : 'paradas' }}
            </li>
          </ul>
        </div>
        <button
          type="button"
          class="delete-button"
          :disabled="eliminando"
          aria-haspopup="dialog"
          @click="pedirConfirmacion"
        >
          <span aria-hidden="true">🗑</span> Eliminar ruta
        </button>
      </header>

      <p v-if="errorEliminar" class="error" role="alert">{{ errorEliminar }}</p>

      <!-- Barra de acciones: editar y exportar -->
      <div class="route-actions">
        <button
          type="button"
          class="btn edit-toggle"
          :class="editando ? 'btn-primary' : 'btn-secondary'"
          :aria-pressed="editando"
          :disabled="!totalParadas"
          @click="alternarEdicion"
        >
          <span aria-hidden="true">{{ editando ? '✓' : '✎' }}</span>
          {{ editando ? 'Terminar edición' : 'Editar itinerario' }}
        </button>
        <div class="export-actions" role="group" aria-label="Exportar la ruta">
          <button type="button" class="btn btn-soft export-pdf" @click="exportarPdf">
            <span aria-hidden="true">⤓</span> Descargar PDF
          </button>
          <button
            v-if="totalParadas"
            type="button"
            class="btn btn-soft export-maps"
            @click="copiarEnlacesRuta"
          >
            <span aria-hidden="true">🗺️</span> Copiar enlaces de Maps
          </button>
        </div>
      </div>

      <p v-if="avisoExportar" class="notice notice-ok" role="status">{{ avisoExportar }}</p>
      <p v-if="errorExportar" class="error" role="alert">{{ errorExportar }}</p>

      <div v-if="rutasStore.edicionLocal" class="notice notice-local" role="note">
        <span>
          Has editado esta ruta: los cambios se guardan en este navegador hasta que el servidor
          permita sincronizarlos.
        </span>
        <button type="button" class="link-button" @click="confirmandoRestaurar = true">
          Restaurar original
        </button>
      </div>

      <div v-if="editando" class="edit-panel">
        <p class="edit-help">
          Reordena las paradas con las flechas, muévelas a otro día, ajusta su horario o quítalas.
          Al reordenar, cada parada mantiene su duración y se recalculan las horas.
        </p>
        <p class="edit-status" role="status" aria-live="polite">
          <span v-if="rutasStore.guardando" class="saving-dot" aria-hidden="true"></span>
          {{ estadoGuardado }}
          <button
            v-if="diasPrevios && !rutasStore.guardando"
            type="button"
            class="link-button edit-undo"
            @click="deshacer"
          >
            Deshacer
          </button>
        </p>
        <p v-if="errorEdicion" class="error edit-error" role="alert">{{ errorEdicion }}</p>
      </div>

      <div class="timeline-toolbar">
        <ul class="stop-legend" aria-label="Tipos de parada">
          <li v-for="(tipo, clave) in TIPOS_PARADA" :key="clave" :class="`stop-chip stop-${clave}`">
            <span aria-hidden="true">{{ tipo.icono }}</span> {{ tipo.etiqueta }}
          </li>
        </ul>
        <p v-if="totalParadas && !editando" class="timeline-hint">
          Pulsa una parada para ver sus detalles.
        </p>
      </div>

      <nav v-if="ruta.dias.length > 1" class="day-nav" aria-label="Ir a un día">
        <a
          v-for="(dia, i) in ruta.dias"
          :key="dia.diaNumero"
          :href="`#dia-${dia.diaNumero}`"
          @click="seleccionarDiaMapa(i)"
        >
          Día {{ dia.diaNumero }}
          <span class="day-nav-date">{{ formatearFecha(dia.fecha, 'corta') }}</span>
        </a>
      </nav>

      <MapaRuta
        v-if="ruta.dias.length && totalParadas"
        v-model:dia="diaMapa"
        v-model:parada="paradaMapa"
        :dias="ruta.dias"
        @ir-a-parada="irAParada"
      />

      <div v-if="ruta.dias.length" class="days">
        <section
          v-for="(dia, diaIndex) in ruta.dias"
          :id="`dia-${dia.diaNumero}`"
          :key="dia.diaNumero"
          class="day-card"
          :aria-labelledby="`dia-${dia.diaNumero}-titulo`"
        >
          <header class="day-heading">
            <span class="day-number" aria-hidden="true">{{ dia.diaNumero }}</span>
            <div class="day-heading-text">
              <h2 :id="`dia-${dia.diaNumero}-titulo`">
                Día {{ dia.diaNumero }}
                <span class="day-date">· {{ formatearFecha(dia.fecha) }}</span>
              </h2>
              <p class="day-summary">{{ resumenDia(dia) }}</p>
            </div>
            <span v-if="dia.zona" class="day-zone">
              <span aria-hidden="true">🗺️</span> Zona {{ dia.zona }}
            </span>
          </header>

          <p
            v-if="dia.trafico?.aviso"
            class="day-traffic"
            :class="`day-traffic--${dia.trafico.nivel}`"
          >
            <span aria-hidden="true">🚗</span>
            <span>{{ dia.trafico.aviso }} <small>(estimación)</small></span>
          </p>

          <div v-if="dia.actividades.length" class="day-maps">
            <a
              v-for="enlace in enlacesMapsDia(dia)"
              :key="enlace.url"
              :href="enlace.url"
              class="day-maps-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span aria-hidden="true">🧭</span>
              {{
                enlace.etiqueta ? `Google Maps · ${enlace.etiqueta}` : 'Ver el día en Google Maps'
              }}
              <span class="sr-only">(día {{ dia.diaNumero }}, se abre en una pestaña nueva)</span>
            </a>
            <button type="button" class="link-button day-maps-copy" @click="copiarEnlacesDia(dia)">
              Copiar enlace<span class="sr-only"> del día {{ dia.diaNumero }}</span>
            </button>
          </div>

          <ol v-if="dia.actividades.length" class="timeline">
            <RutaParada
              v-for="(actividad, index) in dia.actividades"
              :key="claveParada(dia, index)"
              :data-parada="`${diaIndex}-${index}`"
              :class="{ 'en-mapa': diaMapa === diaIndex && paradaMapa === index }"
              @click="seleccionarEnMapa(diaIndex, index)"
              :actividad="actividad"
              :orden="index + 1"
              :siguiente-inicio="dia.actividades[index + 1]?.horaInicio"
            >
              <template v-if="editando" #edicion>
                <div
                  class="edit-controls"
                  role="group"
                  :aria-label="`Editar «${actividad.titulo}»`"
                >
                  <button
                    type="button"
                    class="icon-button edit-subir"
                    :disabled="index === 0 || rutasStore.guardando"
                    :aria-label="`Subir «${actividad.titulo}»`"
                    @click="mover(diaIndex, index, -1)"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    class="icon-button edit-bajar"
                    :disabled="index === dia.actividades.length - 1 || rutasStore.guardando"
                    :aria-label="`Bajar «${actividad.titulo}»`"
                    @click="mover(diaIndex, index, 1)"
                  >
                    ↓
                  </button>
                  <label v-if="ruta.dias.length > 1" class="edit-dia">
                    <span class="sr-only">Mover «{{ actividad.titulo }}» a otro día</span>
                    <select
                      class="edit-dia-select"
                      :disabled="rutasStore.guardando || dia.actividades.length <= 1"
                      :title="dia.actividades.length <= 1 ? AVISO_UNICA_PARADA : undefined"
                      @change="moverOtroDia(diaIndex, index, $event)"
                    >
                      <option value="">Mover a…</option>
                      <template v-for="(otro, otroIndex) in ruta.dias" :key="otro.diaNumero">
                        <option v-if="otroIndex !== diaIndex" :value="otroIndex">
                          Día {{ otro.diaNumero }}
                        </option>
                      </template>
                    </select>
                  </label>
                  <button
                    type="button"
                    class="text-button edit-horario"
                    :disabled="rutasStore.guardando"
                    :aria-expanded="horario?.dia === diaIndex && horario.indice === index"
                    @click="abrirHorario(diaIndex, index)"
                  >
                    Horario
                  </button>
                  <button
                    type="button"
                    class="text-button text-button-danger edit-quitar"
                    :disabled="rutasStore.guardando || dia.actividades.length <= 1"
                    :title="dia.actividades.length <= 1 ? AVISO_UNICA_PARADA : undefined"
                    aria-haspopup="dialog"
                    @click="pedirQuitar(diaIndex, index)"
                  >
                    Quitar<span class="sr-only"> «{{ actividad.titulo }}»</span>
                  </button>
                </div>

                <form
                  v-if="horario && horario.dia === diaIndex && horario.indice === index"
                  class="edit-horario-form"
                  @submit.prevent="guardarHorario"
                >
                  <div class="horario-field">
                    <label :for="`hora-inicio-${diaIndex}-${index}`">Inicio</label>
                    <CustomTimePicker
                      :id="`hora-inicio-${diaIndex}-${index}`"
                      v-model="horario.inicio"
                      class="hora-inicio"
                      required
                    />
                  </div>
                  <div class="horario-field">
                    <label :for="`hora-fin-${diaIndex}-${index}`">Fin</label>
                    <CustomTimePicker
                      :id="`hora-fin-${diaIndex}-${index}`"
                      v-model="horario.fin"
                      class="hora-fin"
                      required
                    />
                  </div>
                  <button type="submit" class="btn btn-primary" :disabled="rutasStore.guardando">
                    Guardar
                  </button>
                  <button type="button" class="link-button" @click="horario = null">
                    Cancelar
                  </button>
                  <p v-if="errorHorario" class="form-error" role="alert">{{ errorHorario }}</p>
                </form>
              </template>
            </RutaParada>
          </ol>
          <p v-else class="empty-day">
            No hay actividades planificadas para este día: aprovéchalo para descansar o
            <RouterLink to="/lugares">explorar lugares cercanos</RouterLink>.
          </p>
        </section>
      </div>
      <div v-else class="state-card">
        <p>Esta ruta todavía no tiene días planificados.</p>
        <RouterLink :to="{ name: 'Crear ruta' }" class="btn btn-primary">
          Generar otra ruta <span aria-hidden="true">→</span>
        </RouterLink>
      </div>
    </article>

    <ConfirmDialog
      :open="confirmandoBorrado"
      title="¿Eliminar esta ruta?"
      confirm-label="Eliminar ruta"
      :busy="eliminando"
      @cancel="confirmandoBorrado = false"
      @confirm="eliminar"
    >
      <p>
        Vas a eliminar <strong>{{ ruta?.titulo }}</strong> con
        {{ plural(totalParadas, 'parada', 'paradas') }}.
      </p>
      <p>Esta acción no se puede deshacer.</p>
    </ConfirmDialog>

    <ConfirmDialog
      :open="paradaAQuitar !== null"
      title="¿Quitar esta parada?"
      confirm-label="Quitar parada"
      busy-label="Quitando..."
      :busy="rutasStore.guardando"
      @cancel="paradaAQuitar = null"
      @confirm="confirmarQuitar"
    >
      <p>
        Vas a quitar <strong>{{ paradaPendiente?.titulo }}</strong>
        <template v-if="paradaPendiente">
          ({{ paradaPendiente.horaInicio }}–{{ paradaPendiente.horaFin }})</template
        >
        del itinerario. El resto de paradas mantiene su horario.
      </p>
      <p>Podrás deshacerlo justo después.</p>
    </ConfirmDialog>

    <ConfirmDialog
      :open="confirmandoRestaurar"
      title="¿Restaurar el itinerario original?"
      confirm-label="Restaurar"
      busy-label="Restaurando..."
      tone="primary"
      :busy="rutasStore.cargando"
      @cancel="confirmandoRestaurar = false"
      @confirm="restaurarOriginal"
    >
      <p>Se descartarán todos los cambios que hiciste en esta ruta desde este navegador.</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.detail-page {
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  padding: 2.5rem var(--page-gutter) 3rem;
  color: var(--color-text);
}

.back-link {
  display: inline-flex;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.back-link:hover {
  color: var(--color-primary);
}

.detail-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin: 1.75rem 0 1.75rem;
  padding-bottom: 1.75rem;
  border-bottom: 1px solid var(--color-border);
}

.detail-heading h1 {
  max-width: 18ch;
  margin: 0 0 0.6rem;
  font-size: clamp(2.4rem, 6vw, 4rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.035em;
}

.detail-dates {
  margin: 0;
  color: var(--color-muted);
}

.detail-dates::first-letter {
  text-transform: uppercase;
}

/* Resumen como cifras editoriales (dato, no botón) */
.route-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 2rem;
  margin: 1.5rem 0 0;
  padding: 0;
  list-style: none;
}

.route-stats li {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.route-stats li + li {
  padding-left: 2rem;
  border-left: 1px solid var(--color-border);
}

.route-stats strong {
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: 2.4rem;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
}

.delete-button {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 44px;
  padding: 0.55rem 1.1rem;
  border: 1px solid var(--color-error-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-error);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

.delete-button:hover:not(:disabled) {
  background: var(--color-error-bg);
}

.delete-button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.stop-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0 0 1.5rem;
  padding: 0;
  list-style: none;
}

/* ---------- Etiquetas por tipo de parada ---------- */
.stop-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.7rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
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

.stop-chip {
  background: var(--stop-bg, var(--color-tag-neutral-bg));
  color: var(--stop-color, var(--color-tag-neutral));
}

/* ---------- Días ---------- */
.day-card {
  margin-bottom: 1.25rem;
  padding: clamp(1.1rem, 3vw, 1.5rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  animation: fade-up 280ms var(--ease-out) both;
}

.day-heading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.day-number {
  display: grid;
  flex: 0 0 auto;
  width: 2.4rem;
  place-items: center;
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: 2.2rem;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
}

.day-heading h2 {
  margin: 0;
  font-size: 1.5rem;
}

.day-date {
  color: var(--color-muted);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: 500;
}

.day-zone {
  margin-left: auto;
  padding: 0.25rem 0.75rem;
  border-radius: var(--radius-pill);
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
  font-size: var(--text-xs);
  font-weight: 700;
}

.day-traffic {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
  margin: 0 0 0.85rem;
  padding: 0.55rem 0.8rem;
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-md);
  background: var(--color-warning-bg);
  color: var(--color-warning);
  font-size: var(--text-sm);
}

.day-traffic--denso {
  border-color: var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

/* ---------- Línea temporal (las paradas viven en RutaParada.vue) ---------- */
.timeline {
  display: grid;
  gap: 0.85rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 1.25rem;
}

.timeline-toolbar .stop-legend {
  margin: 0;
}

.timeline-hint {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

/* ---------- Navegación entre días ---------- */
.day-nav {
  position: sticky;
  top: calc(var(--header-height) + 0.5rem);
  z-index: 5;
  display: flex;
  gap: 0.5rem;
  margin: 0 0 1.25rem;
  padding: 0.35rem;
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: rgb(255 255 255 / 92%);
  box-shadow: var(--shadow-xs);
  backdrop-filter: blur(6px);
  scrollbar-width: none;
}

.day-nav a {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: baseline;
  gap: 0.4rem;
  min-height: 36px;
  padding: 0.4rem 0.95rem;
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 700;
  white-space: nowrap;
}

.day-nav a:hover {
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
}

.day-nav-date {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 600;
}

.day-card {
  scroll-margin-top: calc(var(--header-height) + 4.5rem);
}

.day-heading-text {
  min-width: 0;
}

.day-summary {
  margin: 0.15rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

/* ---------- Estados ---------- */
.state-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  margin-top: 1.75rem;
  padding: clamp(1.25rem, 4vw, 2rem);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-muted);
}

.state-card h2 {
  margin: 0;
  font-size: var(--text-xl);
}

.state-card p {
  margin: 0;
}

.state-error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
}

.state-error h2 {
  color: var(--color-error);
}

.state-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.empty-day {
  padding: 1rem;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  color: var(--color-muted);
}

.error {
  margin: 1rem 0;
  padding: 1rem 1.25rem;
  border: 1px solid var(--color-error-border);
  border-radius: var(--radius-md);
  background: var(--color-error-bg);
  color: var(--color-error);
}

/* ---------- Acciones: editar y exportar ---------- */
.route-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.export-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 1rem;
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}

.notice-ok {
  border: 1px solid var(--color-primary-soft-hover);
  background: var(--color-primary-soft);
  color: var(--color-primary-active);
}

.notice-local {
  border: 1px solid var(--color-warning-border);
  background: var(--color-warning-bg);
  color: var(--color-warning);
}

.link-button {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-primary);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.notice-local .link-button {
  color: var(--color-warning);
}

.edit-panel {
  margin-bottom: 1rem;
  padding: 0.9rem 1.1rem;
  border: 1px dashed var(--color-primary);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.edit-help {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.edit-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-height: 1.5em;
  margin: 0.4rem 0 0;
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 600;
}

.edit-status:empty {
  display: none;
}

.saving-dot {
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 50%;
  background: var(--color-primary);
  animation: pulso 900ms ease-in-out infinite alternate;
}

@keyframes pulso {
  to {
    opacity: 0.3;
  }
}

.edit-error {
  margin: 0.5rem 0 0;
}

.day-maps {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 1rem;
  margin: -0.5rem 0 1rem 3.15rem;
  font-size: var(--text-sm);
}

.day-maps-link {
  color: var(--color-primary);
  font-weight: 700;
}

.day-maps-link:hover {
  color: var(--color-primary-active);
}

/* Controles dentro de cada parada (slot #edicion de RutaParada) */
.edit-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.icon-button,
.text-button,
.edit-dia-select {
  min-height: 36px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-ink);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.icon-button {
  width: 36px;
  font-size: 1rem;
}

.text-button,
.edit-dia-select {
  padding: 0 0.85rem;
}

.icon-button:hover:not(:disabled),
.text-button:hover:not(:disabled),
.edit-dia-select:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.text-button-danger {
  margin-left: auto;
  border-color: var(--color-error-border);
  color: var(--color-error);
}

.text-button-danger:hover:not(:disabled) {
  border-color: var(--color-error);
  background: var(--color-error-bg);
  color: var(--color-error);
}

.icon-button:disabled,
.text-button:disabled,
.edit-dia-select:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.edit-horario-form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.6rem;
  margin-top: 0.75rem;
}

.horario-field {
  display: grid;
  gap: 0.25rem;
  width: 118px;
}

.horario-field label {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 700;
}

.horario-field :deep(.picker-trigger) {
  min-height: 38px;
  padding: 0.4rem 0.65rem;
  border-color: var(--color-border-strong);
  border-radius: var(--radius-sm);
}

.form-error {
  flex-basis: 100%;
  margin: 0;
  color: var(--color-error);
  font-size: var(--text-sm);
  font-weight: 600;
}

@media (max-width: 560px) {
  .route-actions,
  .export-actions,
  .route-actions .btn {
    width: 100%;
  }

  .export-actions .btn {
    flex: 1 1 auto;
  }

  .day-maps {
    margin-left: 0;
  }

  .day-heading {
    flex-wrap: wrap;
  }

  .day-zone {
    margin-left: 3.15rem;
  }

  .delete-button {
    width: 100%;
    justify-content: center;
  }

  .route-stats li + li {
    padding-left: 1.25rem;
  }
}
</style>
