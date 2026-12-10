<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useEventosStore, type Evento } from '@/stores/eventos'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import { usePasarela } from '@/composables/usePasarela'

const eventosStore = useEventosStore()
const ahora = Date.now()

const eventosProximos = computed(() =>
  eventosStore.eventos
    .filter((evento) => {
      const inicio = new Date(evento.fechaInicio).getTime()
      const fin = new Date(evento.fechaFin).getTime()
      return Number.isFinite(inicio) && Number.isFinite(fin) && fin >= ahora
    })
    .sort((a, b) => new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime())
    .slice(0, 3),
)

const { indiceActual, direccion, posicion, irA, siguiente, anterior, alPulsarTecla, gestos } =
  usePasarela(computed(() => eventosProximos.value.length))

const eventoActual = computed(() => eventosProximos.value[indiceActual.value])

const imagenesFallidas = ref<Record<string, boolean>>({})

const imagenActual = computed(() => {
  const imagenes = eventoActual.value?.imagenes
  if (!imagenes?.length) return null
  return imagenes.find((url) => url.trim() && !imagenesFallidas.value[url]) ?? null
})

function marcarImagenFallida(url: string) {
  imagenesFallidas.value = { ...imagenesFallidas.value, [url]: true }
}

function formatearFecha(fecha: string) {
  const fechaEvento = new Date(fecha)
  if (Number.isNaN(fechaEvento.getTime())) return 'Fecha por confirmar'

  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(fechaEvento)
}

function rangoFechas(evento: Evento) {
  const inicio = formatearFecha(evento.fechaInicio)
  const fin = formatearFecha(evento.fechaFin)
  return inicio === fin ? inicio : `${inicio} – ${fin}`
}

// Partes de la fecha para el "calendario" editorial de la portada de la tarjeta
function partesFecha(fecha: string) {
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return null
  const formato = (opciones: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: 'UTC' }).format(d)
  return {
    dia: formato({ day: '2-digit' }),
    mes: formato({ month: 'long' }),
    semana: formato({ weekday: 'long' }),
    anio: formato({ year: 'numeric' }),
  }
}

function nombreLugar(lugar: Evento['lugarReferencia']) {
  return typeof lugar === 'object' && lugar !== null ? lugar.nombre : 'Lugar por confirmar'
}

onMounted(() => eventosStore.obtenerEventos())
</script>

<template>
  <section
    class="pasarela pasarela-eventos"
    aria-labelledby="pasarela-eventos-titulo"
    aria-roledescription="carrusel"
    @keydown="alPulsarTecla"
  >
    <header class="pasarela-heading">
      <div>
        <p class="eyebrow"><span class="section-index" aria-hidden="true">02</span> Agenda local</p>
        <h2 id="pasarela-eventos-titulo">Próximos eventos en Tenerife</h2>
        <p class="pasarela-subtitulo">Planes para descubrir y disfrutar de la isla.</p>
      </div>

      <div
        v-if="!eventosStore.cargando && !eventosStore.error && eventosProximos.length > 1"
        class="controles"
      >
        <span class="contador" aria-hidden="true">
          {{ posicion.actual }}
          <span>/ {{ posicion.total }}</span>
        </span>
        <button
          class="control pasarela-eventos__control"
          type="button"
          aria-label="Evento anterior"
          aria-controls="pasarela-eventos-ventana"
          @click="anterior"
        >
          <span aria-hidden="true">←</span>
        </button>
        <button
          class="control pasarela-eventos__control"
          type="button"
          aria-label="Siguiente evento"
          aria-controls="pasarela-eventos-ventana"
          @click="siguiente"
        >
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </header>

    <SkeletonLoader
      v-if="eventosStore.cargando"
      variant="carousel"
      label="Cargando próximos eventos..."
    />

    <div v-else-if="eventosStore.error" class="estado error" role="alert">
      <p>No se pudieron cargar los eventos: {{ eventosStore.error }}</p>
      <button type="button" class="btn btn-primary" @click="eventosStore.obtenerEventos()">
        Intentar de nuevo
      </button>
    </div>

    <div v-else-if="eventosProximos.length === 0" class="estado">
      <p>No hay eventos próximos por el momento.</p>
      <RouterLink to="/eventos" class="btn btn-secondary">Explorar todos los eventos</RouterLink>
    </div>

    <div v-else class="pasarela-eventos__contenido">
      <p class="sr-only" aria-live="polite" aria-atomic="true">
        <template v-if="eventoActual">
          Evento {{ indiceActual + 1 }} de {{ eventosProximos.length }}: {{ eventoActual.titulo }}
        </template>
      </p>

      <div id="pasarela-eventos-ventana" class="pasarela-viewport" v-bind="gestos">
        <Transition :name="`cambio-${direccion}`">
          <article
            v-if="eventoActual"
            :key="eventoActual._id"
            class="pasarela-card pasarela-eventos__tarjeta"
            role="group"
            aria-roledescription="diapositiva"
            :aria-label="`${indiceActual + 1} de ${eventosProximos.length}`"
          >
            <div
              class="pasarela-cover pasarela-eventos__calendario"
              :class="{ 'con-imagen': Boolean(imagenActual) }"
              aria-hidden="true"
            >
              <template v-if="imagenActual">
                <img
                  :src="imagenActual"
                  alt=""
                  class="calendario-imagen"
                  loading="lazy"
                  @error="marcarImagenFallida(imagenActual)"
                />
                <span class="calendario-scrim" />
              </template>
              <span v-else class="contour" />

              <template v-if="partesFecha(eventoActual.fechaInicio)">
                <span class="calendario-semana">{{
                  partesFecha(eventoActual.fechaInicio)!.semana
                }}</span>
                <span class="calendario-dia">{{ partesFecha(eventoActual.fechaInicio)!.dia }}</span>
                <span class="calendario-mes">
                  {{ partesFecha(eventoActual.fechaInicio)!.mes }}
                  {{ partesFecha(eventoActual.fechaInicio)!.anio }}
                </span>
              </template>
              <span v-else class="calendario-mes">Fecha por confirmar</span>
            </div>

            <div class="pasarela-info">
              <p class="posicion">
                {{ indiceActual + 1 }} de {{ eventosProximos.length }} próximos eventos
              </p>
              <span v-if="eventoActual.tipo" class="pasarela-eventos__tipo">
                {{ eventoActual.tipo }}
              </span>
              <h3>{{ eventoActual.titulo }}</h3>
              <dl class="pasarela-eventos__datos">
                <div>
                  <dt>Cuándo</dt>
                  <dd class="pasarela-eventos__fecha">{{ rangoFechas(eventoActual) }}</dd>
                </div>
                <div>
                  <dt>Dónde</dt>
                  <dd class="pasarela-eventos__lugar">
                    {{ nombreLugar(eventoActual.lugarReferencia) }}
                  </dd>
                </div>
              </dl>
              <div class="pasarela-eventos__acciones">
                <RouterLink class="btn btn-primary" :to="`/eventos/${eventoActual._id}`">
                  Ver evento <span aria-hidden="true">→</span>
                </RouterLink>
                <RouterLink class="pasarela-eventos__enlace link-arrow" to="/eventos">
                  Ver todos los eventos <span aria-hidden="true">→</span>
                </RouterLink>
              </div>
            </div>
          </article>
        </Transition>
      </div>

      <nav
        v-if="eventosProximos.length > 1"
        class="indicadores pasarela-eventos__indicadores"
        aria-label="Eventos próximos"
      >
        <button
          v-for="(evento, indice) in eventosProximos"
          :key="evento._id"
          type="button"
          aria-controls="pasarela-eventos-ventana"
          :aria-label="`Mostrar evento ${indice + 1}: ${evento.titulo}`"
          :aria-current="indice === indiceActual ? 'true' : undefined"
          @click="irA(indice)"
        />
      </nav>
    </div>
  </section>
</template>

<style scoped src="@/assets/pasarela.css"></style>
<style scoped src="@/assets/pasarela-eventos.css"></style>
<style scoped>
.pasarela-eventos__calendario.con-imagen {
  position: relative;
  overflow: hidden;
  isolation: isolate;
}

.calendario-imagen {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--transition-slow, 400ms ease);
}

.pasarela-eventos__tarjeta:hover .calendario-imagen {
  transform: scale(1.04);
}

.calendario-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(
    to top,
    rgb(10 22 29 / 84%) 0%,
    rgb(10 22 29 / 44%) 52%,
    rgb(10 22 29 / 34%) 100%
  );
}

.pasarela-eventos__calendario.con-imagen .calendario-semana,
.pasarela-eventos__calendario.con-imagen .calendario-dia,
.pasarela-eventos__calendario.con-imagen .calendario-mes {
  position: relative;
  z-index: 2;
  color: #ffffff;
  text-shadow: 0 2px 14px rgb(0 0 0 / 45%);
}
</style>