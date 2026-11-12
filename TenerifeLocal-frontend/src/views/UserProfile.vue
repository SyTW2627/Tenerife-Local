<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useUsuarioStore } from '@/stores/usuario'

const usuarioStore = useUsuarioStore()
const usuario = computed(() => usuarioStore.usuario)
const preferencias = computed(() => {
  const perfilViajero = usuario.value?.perfilViajero
  return (perfilViajero?.gustos ?? []).map((gusto) => ({
    gusto,
    presupuesto: perfilViajero?.presupuesto,
    nivelMovilidad: perfilViajero?.nivelMovilidad,
  }))
})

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
          <span class="count">{{ preferencias.length }}</span>
          <span>intereses guardados</span>
        </div>
      </section>

      <section class="traveler-section" aria-labelledby="traveler-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Preferencias de viaje</p>
            <h2 id="traveler-title">Así te gusta viajar</h2>
          </div>
          <p class="section-note">
            Tus preferencias nos ayudan a encontrar experiencias para ti.
          </p>
        </div>

        <div v-if="preferencias.length" class="traveler-grid">
          <article
            v-for="(perfil, index) in preferencias"
            :key="`${perfil.gusto}-${index}`"
            class="traveler-card"
          >
            <div class="traveler-card-heading">
              <span class="profile-number">0{{ index + 1 }}</span>
              <span class="profile-label">Preferencia de viaje</span>
            </div>
            <h3>{{ perfil.gusto }}</h3>
            <dl class="preference-list">
              <div class="preference">
                <dt>Presupuesto</dt>
                <dd
                  :class="[
                    'preference-value',
                    perfil.presupuesto && `preference-value--${perfil.presupuesto}`,
                  ]"
                >
                  {{ perfil.presupuesto ? etiquetasPresupuesto[perfil.presupuesto] : 'Sin indicar' }}
                </dd>
              </div>
              <div class="preference">
                <dt>Nivel de movilidad</dt>
                <dd class="preference-value">
                  {{
                    perfil.nivelMovilidad
                      ? etiquetasMovilidad[perfil.nivelMovilidad]
                      : 'Sin indicar'
                  }}
                </dd>
              </div>
            </dl>
          </article>
        </div>
        <p v-else class="empty-preferences">
          Todavía no has añadido preferencias de viaje a tu cuenta.
        </p>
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

.traveler-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.traveler-card {
  padding: 1.35rem 1.45rem;
  border: 1px solid #e6ece8;
  border-radius: 16px;
  background: #fff;
}

.traveler-card-heading {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.profile-number {
  color: #31826a;
  font-size: 0.8rem;
  font-weight: 700;
}

.profile-label {
  color: #8a948e;
  font-size: 0.76rem;
}

.traveler-card h3 {
  min-height: 2.8rem;
  margin: 1rem 0 1.15rem;
  color: #283a32;
  font-size: 1.12rem;
  font-weight: 700;
  line-height: 1.35;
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

  .traveler-grid {
    grid-template-columns: 1fr;
  }
}
</style>
