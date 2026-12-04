<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'
import type { PerfilViajero } from '@/stores/usuario'
import CuestionarioGustos from '@/components/CuestionarioGustos.vue'
import HistorialUsuario from '@/components/HistorialUsuario.vue'
import { ETIQUETAS_COMPANIA, normalizarPerfilCliente } from '@/constants/taxonomia'

const usuarioStore = useUsuarioStore()
const usuario = computed(() => usuarioStore.usuario)

// Extraemos el perfil completo para pasarlo al cuestionario y a la vista
const perfilOriginal = computed(() =>
  normalizarPerfilCliente(usuario.value?.perfilViajero ?? undefined),
)

// Variable para la edición temporal y control de interfaz
const editandoGustos = ref(false)
const perfilEditado = ref<PerfilViajero>({ gustos: [] })
const guardando = ref(false)

const mensajeExito = ref<string | null>(null)
const mensajeError = ref<string | null>(null)

const iniciales = computed(() =>
  (usuario.value?.nombre ?? '')
    .split(' ')
    .map((parte) => parte[0])
    .slice(0, 2)
    .join('')
    .toUpperCase(),
)

const etiquetasPresupuesto = {
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
} as const

const etiquetasMovilidad = {
  reducida: 'Reducida',
  estandar: 'Estándar',
  alta: 'Alta',
} as const

// FUNCIONES DE EDICIÓN
const activarEdicion = () => {
  mensajeExito.value = null
  mensajeError.value = null
  perfilEditado.value = JSON.parse(JSON.stringify(perfilOriginal.value))
  editandoGustos.value = true
}

const guardarCambios = async () => {
  guardando.value = true
  mensajeError.value = null
  try {
    await usuarioStore.actualizarGustos(perfilEditado.value)
    editandoGustos.value = false
    mensajeExito.value = 'Tus preferencias se han actualizado correctamente.'
    setTimeout(() => {
      mensajeExito.value = null
    }, 4000)
  } catch {
    mensajeError.value = 'No se pudieron guardar tus preferencias. Inténtalo de nuevo.'
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <section class="profile-page" aria-labelledby="profile-title">
    <template v-if="usuario">
      <p class="eyebrow">Tu espacio personal</p>
      <div class="page-heading">
        <div>
          <h1 id="profile-title">Mi perfil</h1>
          <p class="page-description">
            Conoce la información que nos ayuda a diseñar viajes a tu manera.
          </p>
        </div>
        <div class="account-actions">
          <button type="button" class="logout-button" @click="usuarioStore.cerrarSesion()">
            Cerrar sesión
          </button>
        </div>
      </div>

      <section class="identity-card" aria-label="Datos personales">
        <div class="avatar" aria-hidden="true">{{ iniciales }}</div>
        <div class="identity-copy">
          <h2>{{ usuario.nombre }}</h2>
          <p>{{ usuario.email }}</p>
          <!-- Distintivo informativo (no es una acción) -->
          <span class="account-badge">
            <span aria-hidden="true">{{ usuario.rol === 'admin' ? '🛡️' : '👤' }}</span>
            {{ usuario.rol === 'admin' ? 'Administrador' : 'Cuenta personal' }}
          </span>
        </div>
        <div class="profile-count">
          <span class="count">{{ perfilOriginal.gustos?.length || 0 }}</span>
          <span>intereses guardados</span>
        </div>
      </section>

      <section class="traveler-section" aria-labelledby="traveler-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Preferencias de viaje</p>
            <h2 id="traveler-title">Así te gusta viajar</h2>
            <p class="section-note">
              Tus preferencias nos ayudan a encontrar experiencias para ti.
            </p>
          </div>
          <div class="acciones-perfil">
            <!-- Botón para activar el cuestionario -->
            <button v-if="!editandoGustos" type="button" class="btn-editar" @click="activarEdicion">
              <span aria-hidden="true">✏️</span> Modificar gustos
            </button>
          </div>
        </div>
        <Transition name="feedback">
          <p v-if="mensajeExito" class="feedback-banner feedback-exito" role="status">
            <span class="feedback-icon" aria-hidden="true">✓</span>
            <span>
              <strong>¡Gustos guardados!</strong>
              {{ mensajeExito }}
            </span>
          </p>
        </Transition>
        <p v-if="mensajeError" class="feedback-banner feedback-error" role="alert">
          {{ mensajeError }}
        </p>
        <!-- MODO EDICIÓN (CUESTIONARIO) -->
        <div v-if="editandoGustos" class="panel-edicion">
          <CuestionarioGustos v-model="perfilEditado" />

          <div class="botones-edicion">
            <button
              type="button"
              class="btn-cancelar"
              @click="editandoGustos = false"
              :disabled="guardando"
            >
              Cancelar
            </button>
            <button type="button" class="btn-guardar" @click="guardarCambios" :disabled="guardando">
              {{ guardando ? 'Guardando...' : 'Guardar mis gustos' }}
            </button>
          </div>
        </div>

        <!-- MODO LECTURA (NUEVO DISEÑO CONSOLIDADO) -->
        <div v-else>
          <article
            v-if="
              perfilOriginal.gustos?.length ||
              perfilOriginal.presupuesto ||
              perfilOriginal.nivelMovilidad
            "
            class="traveler-card global-card"
            :class="{ 'recien-guardado': mensajeExito }"
          >
            <div class="card-section">
              <h3 class="section-title">Tus Intereses</h3>
              <div
                v-if="
                  perfilOriginal.gustos?.length ||
                  perfilOriginal.compania ||
                  perfilOriginal.hijos !== undefined ||
                  perfilOriginal.presupuesto ||
                  perfilOriginal.nivelMovilidad
                "
                class="tags-container"
              >
                <span v-for="gusto in perfilOriginal.gustos" :key="gusto" class="gusto-tag">
                  {{ gusto }}
                </span>
              </div>
              <p v-else class="empty-text">Aún no has indicado tus intereses.</p>
            </div>

            <div class="card-section logistics-section">
              <h3 class="section-title">Logística habitual</h3>
              <dl class="preference-list">
                <div class="preference">
                  <dt>Compañía habitual</dt>
                  <dd class="preference-value">
                    {{
                      perfilOriginal.compania
                        ? ETIQUETAS_COMPANIA[perfilOriginal.compania]
                        : 'Sin indicar'
                    }}
                  </dd>
                </div>
                <div class="preference">
                  <dt>Viaja con hijos</dt>
                  <dd class="preference-value">
                    {{
                      perfilOriginal.hijos === undefined
                        ? 'Sin indicar'
                        : perfilOriginal.hijos
                          ? 'Sí'
                          : 'No'
                    }}
                  </dd>
                </div>
                <div class="preference">
                  <dt>Presupuesto</dt>
                  <dd
                    :class="[
                      'preference-value',
                      perfilOriginal.presupuesto &&
                        `preference-value--${perfilOriginal.presupuesto}`,
                    ]"
                  >
                    {{
                      perfilOriginal.presupuesto
                        ? etiquetasPresupuesto[perfilOriginal.presupuesto]
                        : 'Sin indicar'
                    }}
                  </dd>
                </div>
                <div class="preference">
                  <dt>Nivel de movilidad</dt>
                  <dd class="preference-value">
                    {{
                      perfilOriginal.nivelMovilidad
                        ? etiquetasMovilidad[perfilOriginal.nivelMovilidad]
                        : 'Sin indicar'
                    }}
                  </dd>
                </div>
              </dl>
            </div>
          </article>

          <p v-else class="empty-preferences">
            Todavía no has añadido preferencias de viaje a tu cuenta.
          </p>
        </div>
      </section>

      <HistorialUsuario />
    </template>

    <div v-else class="profile-empty">
      <p class="eyebrow">Tu espacio personal</p>
      <h1 id="profile-title">Mi perfil</h1>
      <p class="page-description">Inicia sesión para consultar los datos de tu cuenta.</p>
      <RouterLink to="/login" class="login-link">Iniciar sesión</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.profile-page {
  width: min(100% - 2 * var(--page-gutter), 960px);
  margin: 0 auto;
  padding: 2.5rem 0 3rem;
  color: var(--color-text);
}

.eyebrow {
  margin: 0 0 0.5rem;
  color: var(--color-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.page-heading,
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1.5rem;
}

.page-heading h1,
.profile-empty h1 {
  margin: 0;
  font-size: clamp(3rem, 8vw, 5.25rem);
  font-weight: 500;
  line-height: 0.95;
  letter-spacing: -0.04em;
}

.page-description {
  margin: 0.5rem 0 0;
  color: var(--color-muted);
  line-height: 1.6;
}

.account-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.75rem;
}

.logout-button {
  min-height: 42px;
  padding: 0.5rem 1.1rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
  font-size: var(--text-sm);
  font-weight: 600;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.logout-button:hover {
  border-color: var(--color-error-border);
  color: var(--color-error);
}

/* ---------- Tarjeta de identidad ---------- */
.identity-card {
  display: flex;
  align-items: center;
  gap: 1.1rem;
  margin-top: 2rem;
  padding: 1.5rem 1.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.avatar {
  display: grid;
  width: 64px;
  height: 64px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-active));
  box-shadow: 0 8px 18px -8px rgb(14 116 144 / 70%);
  color: var(--color-on-primary);
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-style: italic;
  font-weight: 500;
}

.identity-copy {
  min-width: 0;
}

.identity-copy h2 {
  margin: 0;
  font-size: var(--text-xl);
}

.identity-copy p {
  margin: 0.2rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
  overflow-wrap: anywhere;
}

/* Distintivo informativo: plano, sin borde ni hover, para no parecer un botón */
.account-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.6rem;
  padding: 0.2rem 0.65rem;
  border-radius: var(--radius-pill);
  background: var(--color-tag-neutral-bg);
  color: var(--color-tag-neutral);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: default;
  user-select: none;
}

.profile-count {
  display: grid;
  gap: 0.1rem;
  margin-left: auto;
  padding-left: 1.5rem;
  border-left: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: var(--text-xs);
  text-align: right;
}

.count {
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: 2.4rem;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
}

/* ---------- Preferencias ---------- */
.traveler-section {
  margin-top: 2.75rem;
}

.section-heading {
  margin-bottom: 1.25rem;
}

.section-heading h2 {
  margin: 0;
  font-size: var(--text-2xl);
}

.section-note {
  max-width: 460px;
  margin: 0.4rem 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
  line-height: 1.5;
  text-align: left;
}

.acciones-perfil {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
}

.btn-editar {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 42px;
  padding: 0.5rem 1.15rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.btn-editar:hover {
  background: var(--color-primary-hover);
  transform: translateY(-1px);
}

.traveler-card {
  padding: 1.5rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  transition:
    border-color 600ms var(--ease-out),
    box-shadow 600ms var(--ease-out);
}

.traveler-card.recien-guardado {
  border-color: var(--color-success-border);
  box-shadow: 0 0 0 4px var(--color-success-bg);
}

.global-card {
  padding: clamp(1.25rem, 3vw, 2rem);
}

.card-section {
  margin-bottom: 1.75rem;
}

.card-section:last-child {
  margin-bottom: 0;
}

.section-title {
  margin: 0 0 1rem;
  padding-bottom: 0.6rem;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-ink);
  font-size: var(--text-base);
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

/* Etiquetas informativas: esquinas suaves, sin borde ni cursor, no parecen botones */
.gusto-tag {
  padding: 0.3rem 0.7rem;
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  color: var(--color-ink);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: default;
}

.gusto-tag::before {
  content: '#';
  margin-right: 0.15rem;
  color: var(--color-accent);
}

.empty-text {
  margin: 0;
  color: var(--color-subtle);
  font-size: var(--text-sm);
}

.preference-list {
  display: grid;
  gap: 0.75rem;
  margin: 0;
}

.preference {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.preference dt {
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.preference-value {
  margin: 0;
  padding: 0.3rem 0.75rem;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
  color: var(--color-ink);
  font-size: var(--text-xs);
  font-weight: 700;
  white-space: nowrap;
}

.preference-value--bajo {
  background: var(--color-tag-gem-bg);
  color: var(--color-tag-gem);
}

.preference-value--medio {
  background: var(--color-accent-soft);
  color: #a24f12;
}

.preference-value--alto {
  background: var(--color-tag-must-bg);
  color: var(--color-tag-must);
}

.empty-preferences {
  margin: 0;
  padding: 1.25rem 1.4rem;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  color: var(--color-muted);
  font-size: var(--text-sm);
}

/* ---------- Modo edición ---------- */
.panel-edicion {
  animation: fade-up 260ms var(--ease-out) both;
}

.botones-edicion {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1rem;
}

.btn-cancelar,
.btn-guardar {
  min-height: 46px;
  padding: 0.7rem 1.5rem;
  border-radius: var(--radius-pill);
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.btn-cancelar {
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-ink);
}

.btn-cancelar:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.btn-guardar {
  border: 0;
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.btn-guardar:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.btn-guardar:disabled,
.btn-cancelar:disabled {
  opacity: 0.65;
  cursor: wait;
}

/* ---------- Mensajes ---------- */
.feedback-banner {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin: 0 0 1rem;
  padding: 0.9rem 1.1rem;
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}

.feedback-banner strong {
  display: block;
}

.feedback-icon {
  display: grid;
  flex: 0 0 auto;
  width: 1.6rem;
  height: 1.6rem;
  place-items: center;
  border-radius: 50%;
  background: var(--color-success);
  color: #fff;
  font-weight: 800;
  animation: pop-in 420ms var(--ease-out) both;
}

.feedback-exito {
  border: 1px solid var(--color-success-border);
  background: var(--color-success-bg);
  color: var(--color-success);
}

.feedback-error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error);
  font-weight: 600;
}

.feedback-enter-active,
.feedback-leave-active {
  transition:
    opacity 260ms var(--ease-out),
    transform 260ms var(--ease-out);
}

.feedback-enter-from,
.feedback-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@keyframes pop-in {
  0% {
    transform: scale(0.4);
  }
  70% {
    transform: scale(1.15);
  }
  100% {
    transform: scale(1);
  }
}

/* ---------- Sin sesión ---------- */
.profile-empty {
  max-width: 520px;
  margin: 3rem auto;
  padding: 2rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.login-link {
  display: inline-flex;
  min-height: 46px;
  align-items: center;
  justify-content: center;
  margin-top: 1.25rem;
  padding: 0.65rem 1.4rem;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-size: var(--text-sm);
  font-weight: 700;
  text-decoration: none;
}

.login-link:hover {
  background: var(--color-primary-hover);
  color: var(--color-on-primary);
}

@media (max-width: 640px) {
  .page-heading,
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.85rem;
  }

  .identity-card {
    flex-wrap: wrap;
    padding: 1.25rem;
  }

  .profile-count {
    width: 100%;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    padding: 0.85rem 0 0;
    border-top: 1px solid var(--color-border);
    border-left: 0;
    text-align: left;
  }

  .botones-edicion {
    flex-direction: column-reverse;
  }
}
</style>
