<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'
import type { PerfilViajero } from '@/stores/usuario'
import CuestionarioGustos from '@/components/CuestionarioGustos.vue'

const usuarioStore = useUsuarioStore()
const usuario = computed(() => usuarioStore.usuario)

// Extraemos el perfil completo para pasarlo al cuestionario y a la vista
const perfilOriginal = computed(() => usuario.value?.perfilViajero || { gustos: [] })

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
          <span class="demo-badge">Cuenta personal</span>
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
          </div>
          <div class="acciones-perfil">
            <p class="section-note">
              Tus preferencias nos ayudan a encontrar experiencias para ti.
            </p>
            <!-- Botón para activar el cuestionario -->
            <button v-if="!editandoGustos" class="btn-editar" @click="activarEdicion">
              Modificar gustos
            </button>
          </div>
        </div>
        <p v-if="mensajeExito" class="feedback-banner feedback-exito" role="status">
          ✓ {{ mensajeExito }}
        </p>
        <p v-if="mensajeError" class="feedback-banner feedback-error" role="alert">
          {{ mensajeError }}
        </p>
        <!-- MODO EDICIÓN (CUESTIONARIO) -->
        <div v-if="editandoGustos" class="panel-edicion">
          <CuestionarioGustos v-model="perfilEditado" />
          
          <div class="botones-edicion">
            <button class="btn-cancelar" @click="editandoGustos = false" :disabled="guardando">
              Cancelar
            </button>
            <button class="btn-guardar" @click="guardarCambios" :disabled="guardando">
              {{ guardando ? 'Guardando...' : 'Guardar mis gustos' }}
            </button>
          </div>
        </div>

        <!-- MODO LECTURA (NUEVO DISEÑO CONSOLIDADO) -->
        <div v-else>
          <article v-if="perfilOriginal.gustos?.length || perfilOriginal.presupuesto || perfilOriginal.nivelMovilidad" class="traveler-card global-card">
            
            <div class="card-section">
              <h3 class="section-title">Tus Intereses</h3>
              <div v-if="perfilOriginal.gustos?.length" class="tags-container">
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
                  <dt>Presupuesto</dt>
                  <dd :class="['preference-value', perfilOriginal.presupuesto && `preference-value--${perfilOriginal.presupuesto}`]">
                    {{ perfilOriginal.presupuesto ? etiquetasPresupuesto[perfilOriginal.presupuesto] : 'Sin indicar' }}
                  </dd>
                </div>
                <div class="preference">
                  <dt>Nivel de movilidad</dt>
                  <dd class="preference-value">
                    {{ perfilOriginal.nivelMovilidad ? etiquetasMovilidad[perfilOriginal.nivelMovilidad] : 'Sin indicar' }}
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
  width: min(100% - 3rem, 960px);
  margin: 0 auto;
  padding: 3.5rem 0 4rem;
  color: #23332d;
}

.eyebrow {
  margin: 0 0 0.55rem;
  color: #31826a;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.page-heading,
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1.5rem;
}

.page-heading h1 {
  margin: 0;
  color: #1d2b26;
  font-size: clamp(2rem, 5vw, 2.8rem);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.page-description {
  margin: 0.65rem 0 0;
  color: #65736d;
  line-height: 1.6;
}

.demo-badge {
  flex: 0 0 auto;
  padding: 0.5rem 0.8rem;
  border: 1px solid #d5e9df;
  border-radius: 999px;
  background: #f0f8f3;
  color: #39735d;
  font-size: 0.78rem;
  font-weight: 600;
}

.account-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.75rem;
}

.logout-button {
  min-height: 38px;
  padding: 0.45rem 0.8rem;
  border: 1px solid #d5e9df;
  border-radius: 9px;
  background: #fff;
  color: #39735d;
  cursor: pointer;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
}

.logout-button:hover {
  background: #f0f8f3;
}

.identity-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  padding: 1.4rem 1.6rem;
  border: 1px solid #e6ece8;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 32px rgb(34 62 49 / 5%);
}

.avatar {
  display: grid;
  width: 58px;
  height: 58px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: #dff0e6;
  color: #277052;
  font-size: 1.05rem;
  font-weight: 700;
}

.identity-copy {
  min-width: 0;
}

.identity-copy h2 {
  margin: 0;
  color: #1d2b26;
  font-size: 1.1rem;
  font-weight: 700;
}

.identity-copy p {
  margin: 0.35rem 0 0;
  color: #697770;
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}

.profile-count {
  display: grid;
  gap: 0.15rem;
  margin-left: auto;
  padding-left: 1.5rem;
  border-left: 1px solid #e7ece9;
  color: #75817b;
  font-size: 0.78rem;
  text-align: right;
}

.count {
  color: #267353;
  font-size: 1.25rem;
  font-weight: 700;
}

.traveler-section {
  margin-top: 3rem;
}

.section-heading {
  align-items: flex-end;
  margin-bottom: 1.15rem;
}

.section-heading h2 {
  margin: 0;
  color: #1d2b26;
  font-size: 1.45rem;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.section-note {
  max-width: 310px;
  margin: 0;
  color: #748078;
  font-size: 0.84rem;
  line-height: 1.5;
  text-align: right;
}

.traveler-card {
  padding: 1.35rem 1.45rem;
  border: 1px solid #e6ece8;
  border-radius: 16px;
  background: #fff;
}

.preference-list {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding-top: 1rem;
  border-top: 1px solid #edf1ee;
}

.preference {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.preference dt {
  color: #758078;
  font-size: 0.82rem;
}

.preference-value {
  margin: 0;
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  background: #f1f4f2;
  color: #4a5a51;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}

.preference-value--bajo {
  background: #edf5e9;
  color: #527645;
}

.preference-value--medio {
  background: #fff4df;
  color: #8a6829;
}

.preference-value--alto {
  background: #f9eae5;
  color: #95583f;
}

.empty-preferences {
  margin: 0;
  padding: 1.25rem 1.4rem;
  border: 1px dashed #cfddd3;
  border-radius: 12px;
  color: #748078;
  font-size: 0.9rem;
}

.profile-empty {
  max-width: 520px;
  margin: 3rem auto;
  padding: 2rem;
  border: 1px solid #e6ece8;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 32px rgb(34 62 49 / 5%);
}

.profile-empty h1 {
  margin: 0;
  color: #1d2b26;
  font-size: clamp(2rem, 5vw, 2.8rem);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.login-link {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  margin-top: 1.1rem;
  padding: 0.65rem 1rem;
  border-radius: 9px;
  background: #287452;
  color: #fff;
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
}

/* NUEVOS ESTILOS TARJETA ÚNICA */
.global-card {
  padding: 2rem; 
  box-shadow: 0 4px 15px rgba(0,0,0,0.02);
}

.card-section {
  margin-bottom: 2rem;
}

.card-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 1rem;
  color: #31826a;
  margin: 0 0 1rem 0;
  border-bottom: 1px solid #edf1ee;
  padding-bottom: 0.5rem;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.gusto-tag {
  background: #f0f8f3;
  color: #287452;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.9rem;
  font-weight: 600;
  border: 1px solid #d5e9df;
}

.empty-text {
  color: #8a948e;
  font-style: italic;
  font-size: 0.9rem;
  margin: 0;
}

/* --- ESTILOS MODO EDICIÓN --- */
.acciones-perfil {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
}

.btn-editar {
  background: #f0f8f3;
  color: #267353;
  border: 1px solid #d5e9df;
  padding: 0.4rem 1rem;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-editar:hover {
  background: #287452;
  color: white;
}

.panel-edicion {
  animation: fadeIn 0.3s ease;
}

.botones-edicion {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1rem;
}

.btn-cancelar {
  background: #fff;
  border: 1px solid #dce5df;
  color: #65736d;
  padding: 0.75rem 1.5rem;
  border-radius: 9px;
  font-weight: 600;
  cursor: pointer;
}

.btn-guardar {
  background: #287452;
  color: #fff;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 9px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-guardar:hover:not(:disabled) {
  background: #205e43;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 640px) {
  .profile-page {
    width: min(100% - 2rem, 480px);
    padding: 2.5rem 0 3rem;
  }

  .page-heading,
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.85rem;
  }

  .identity-card {
    flex-wrap: wrap;
    padding: 1.1rem;
  }

  .profile-count {
    width: 100%;
    grid-template-columns: auto 1fr;
    align-items: center;
    margin: 0;
    padding: 0.8rem 0 0;
    border-top: 1px solid #e7ece9;
    border-left: 0;
    text-align: left;
  }

  .section-note {
    text-align: left;
  }

  .acciones-perfil {
    align-items: flex-start;
  }
}

.feedback-banner {
  margin: 0 0 1rem;
  padding: 0.8rem 1rem;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 600;
}

.feedback-exito {
  background: #eaf6f0;
  border: 1px solid #b9e0cc;
  color: #1f5c41;
}

.feedback-error {
  background: #fff3f1;
  border: 1px solid #f0c2bc;
  color: #8b1e1e;
}
</style>