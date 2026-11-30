<script setup lang="ts">
import { isAxiosError } from 'axios'
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import api from '@/api'
import landscape from '@/assets/imagenes-paisajes/paisaje 2.jpg'
import { useUsuarioStore } from '@/stores/usuario'

interface SignInResponse {
  token: string
  usuario: {
    id: string
    nombre: string
    email: string
    rol: 'user' | 'admin'
    perfilViajero?: {
      gustos: string[]
      presupuesto?: 'bajo' | 'medio' | 'alto'
      nivelMovilidad?: 'reducida' | 'estandar' | 'alta'
    } | null
  }
}

const email = ref('')
const password = ref('')
const errorMessage = ref('')
const isSubmitting = ref(false)
const usuarioStore = useUsuarioStore()

async function logIn() {
  errorMessage.value = ''
  isSubmitting.value = true

  try {
    const { data } = await api.post<SignInResponse>('/auth/signin', {
      email: email.value.trim(),
      password: password.value,
    })
    usuarioStore.iniciarSesion(data.token, {
      ...data.usuario,
      perfilViajero: data.usuario.perfilViajero ?? null,
    })
  } catch (error) {
    errorMessage.value = isAxiosError<{ message?: string }>(error)
      ? (error.response?.data?.message ?? 'No se pudo iniciar sesión. Inténtalo de nuevo.')
      : 'No se pudo iniciar sesión. Inténtalo de nuevo.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="login-page" aria-labelledby="login-title">
    <div class="login-card">
      <div
        class="login-visual"
        :style="{
          backgroundImage: `linear-gradient(180deg, rgb(6 18 24 / 30%) 0%, rgb(6 18 24 / 0%) 30%, rgb(6 18 24 / 45%) 55%, rgb(6 18 24 / 90%) 100%), url('${landscape}')`,
        }"
        role="img"
        aria-label="Paisaje natural de Tenerife"
      >
        <RouterLink to="/" class="visual-brand">TenerifeLocal</RouterLink>
        <div class="visual-copy">
          <p class="visual-eyebrow">La isla, a tu manera</p>
          <p class="visual-title">Qué bueno tenerte <em>de vuelta.</em></p>
          <p class="visual-description">Continúa descubriendo rincones auténticos de Tenerife.</p>
        </div>
      </div>

      <div class="login-content">
        <template v-if="usuarioStore.usuario">
          <div class="success-mark" aria-hidden="true">✓</div>
          <p class="eyebrow">Sesión iniciada</p>
          <h1 id="login-title">¡Hola, {{ usuarioStore.usuario.nombre }}!</h1>
          <p class="intro">Tu cuenta ya está disponible en tu perfil.</p>
          <RouterLink to="/profile" class="submit-button places-link"> Ver mi perfil </RouterLink>
        </template>

        <template v-else>
          <p class="eyebrow">Tu próxima aventura</p>
          <h1 id="login-title">Inicia sesión</h1>
          <p class="intro">Entra en tu cuenta y sigue descubriendo la isla.</p>

          <form class="login-form" @submit.prevent="logIn">
            <label for="email">Correo electrónico</label>
            <input
              id="email"
              v-model="email"
              name="email"
              type="email"
              autocomplete="email"
              placeholder="tu@correo.com"
              required
            />

            <label for="password">Contraseña</label>
            <input
              id="password"
              v-model="password"
              name="password"
              type="password"
              autocomplete="current-password"
              placeholder="Tu contraseña"
              required
            />

            <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
            <button class="submit-button" type="submit" :disabled="isSubmitting">
              {{ isSubmitting ? 'Entrando…' : 'Iniciar sesión' }}
            </button>
          </form>

          <p class="signup-prompt">
            ¿Aún no tienes cuenta?
            <RouterLink to="/signup">Regístrate</RouterLink>
          </p>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
.login-page {
  display: grid;
  width: 100%;
  place-items: center;
  padding: 3rem 1.5rem;
  background: var(--color-bg);
  color: var(--color-ink);
}

.login-card {
  display: grid;
  width: min(100%, 980px);
  min-height: 560px;
  grid-template-columns: 0.9fr 1.1fr;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

.login-visual {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  justify-content: space-between;
  padding: 2rem;
  background-position: center;
  background-size: cover;
  color: #fff;
}

.visual-brand {
  width: fit-content;
  color: #fff;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  text-decoration: none;
}

.visual-copy {
  max-width: 340px;
  padding-bottom: 0.6rem;
}

.visual-eyebrow,
.eyebrow {
  margin: 0 0 0.6rem;
  color: var(--color-primary);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.visual-eyebrow {
  color: var(--color-accent-light);
}

.visual-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 3.6vw, 3rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.02;
}

.visual-title em {
  color: var(--color-accent-light);
}

.visual-description {
  margin: 0.9rem 0 0;
  color: rgb(255 255 255 / 88%);
  font-size: 0.95rem;
  line-height: 1.6;
}

.login-content {
  align-self: center;
  width: min(100%, 470px);
  margin: 0 auto;
  padding: 3rem clamp(1.5rem, 5vw, 4rem);
}

.login-content h1 {
  margin: 0;
  color: var(--color-ink);
  font-size: clamp(2.4rem, 4.6vw, 3.1rem);
  font-weight: 500;
  letter-spacing: -0.035em;
}

.intro {
  margin: 0.65rem 0 1.8rem;
  color: var(--color-muted);
  font-size: 0.92rem;
  line-height: 1.55;
}

.login-form {
  display: grid;
  gap: 0.55rem;
}

.login-form label {
  margin-top: 0.35rem;
  color: var(--color-text);
  font-size: 0.82rem;
  font-weight: 600;
}

.login-form input {
  width: 100%;
  min-height: 46px;
  padding: 0.7rem 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: 9px;
  outline: none;
  background: #fff;
  color: var(--color-ink);
  font: inherit;
  font-size: 0.88rem;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.login-form input::placeholder {
  color: var(--color-subtle);
}

.login-form input:focus {
  border-color: var(--color-primary);
  box-shadow: var(--focus-ring);
}

.form-error {
  margin: 0.35rem 0 0;
  color: var(--color-error);
  font-size: 0.84rem;
}

.submit-button {
  display: inline-flex;
  width: 100%;
  min-height: 48px;
  align-items: center;
  justify-content: center;
  margin-top: 0.65rem;
  padding: 0.75rem 1rem;
  border: 0;
  border-radius: 9px;
  background: var(--color-primary);
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
  transition: background 0.2s ease;
}

.submit-button:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.submit-button:disabled {
  cursor: wait;
  opacity: 0.7;
}

.signup-prompt {
  margin: 1.35rem 0 0;
  color: var(--color-muted);
  font-size: 0.82rem;
  text-align: center;
}

.signup-prompt a {
  color: var(--color-primary);
  font-weight: 700;
}

.success-mark {
  display: grid;
  width: 3rem;
  height: 3rem;
  place-items: center;
  margin-bottom: 1.4rem;
  border-radius: 50%;
  background: var(--color-success-bg);
  color: var(--color-success);
  font-size: 1.4rem;
  font-weight: 700;
}

@media (max-width: 720px) {
  .login-page {
    padding: 1.5rem 1rem;
  }

  .login-card {
    width: min(100%, 500px);
    min-height: auto;
    grid-template-columns: 1fr;
  }

  .login-visual {
    min-height: 220px;
    padding: 1.4rem 1.5rem;
  }

  .visual-copy {
    max-width: 400px;
  }

  .visual-title {
    font-size: 1.8rem;
  }

  .login-content {
    padding: 2rem 1.5rem 2.2rem;
  }
}
</style>
