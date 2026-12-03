import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/api'
import { esCompaniaValida, type CategoriaTaxonomia, type Compania } from '@/constants/taxonomia'

export type { CategoriaTaxonomia, Compania }
export type Presupuesto = 'bajo' | 'medio' | 'alto'
export type NivelMovilidad = 'reducida' | 'estandar' | 'alta'
export type RolUsuario = 'user' | 'admin'

export interface PerfilViajero {
  gustos: CategoriaTaxonomia[]
  compania?: Compania
  hijos?: boolean
  presupuesto?: Presupuesto
  nivelMovilidad?: NivelMovilidad
}

export interface UsuarioAutenticado {
  id: string
  nombre: string
  email: string
  rol: RolUsuario
  perfilViajero: PerfilViajero | null
}

const TOKEN_KEY = 'token'
const USER_KEY = 'usuario'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isUsuarioAutenticado(value: unknown): value is UsuarioAutenticado {
  if (!isRecord(value)) return false

  const perfil = value.perfilViajero
  const perfilValido =
    perfil === null ||
    perfil === undefined ||
    (isRecord(perfil) &&
      Array.isArray(perfil.gustos) &&
      perfil.gustos.every((gusto) => typeof gusto === 'string') &&
      (perfil.presupuesto === undefined ||
        perfil.presupuesto === 'bajo' ||
        perfil.presupuesto === 'medio' ||
        perfil.presupuesto === 'alto') &&
      (perfil.nivelMovilidad === undefined ||
        perfil.nivelMovilidad === 'reducida' ||
        perfil.nivelMovilidad === 'estandar' ||
        perfil.nivelMovilidad === 'alta') &&
      (perfil.compania === undefined || esCompaniaValida(perfil.compania)) &&
      (perfil.hijos === undefined || typeof perfil.hijos === 'boolean'))

  return (
    typeof value.id === 'string' &&
    typeof value.nombre === 'string' &&
    typeof value.email === 'string' &&
    (value.rol === 'user' || value.rol === 'admin') &&
    perfilValido
  )
}

function readStoredUser(): UsuarioAutenticado | null {
  const storedUser = sessionStorage.getItem(USER_KEY)
  if (!storedUser) return null

  const user: unknown = JSON.parse(storedUser)
  if (!isUsuarioAutenticado(user)) {
    throw new Error('Los datos de usuario guardados en la sesión no son válidos.')
  }
  return user
}

export const useUsuarioStore = defineStore('usuario', () => {
  const token = ref(sessionStorage.getItem(TOKEN_KEY))
  const usuario = ref<UsuarioAutenticado | null>(readStoredUser())

  function iniciarSesion(accessToken: string, user: UsuarioAutenticado) {
    sessionStorage.setItem(TOKEN_KEY, accessToken)
    sessionStorage.setItem(USER_KEY, JSON.stringify(user))
    token.value = accessToken
    usuario.value = user
  }

  function cerrarSesion() {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(USER_KEY)
    token.value = null
    usuario.value = null
  }

  // --- AÑADIMOS LA FUNCIÓN DE REGISTRO AL STORE ---
  async function registrar(datos: { nombre: string; email: string; password: string; perfilViajero?: PerfilViajero }) {
    try {
      const respuesta = await api.post('/auth/signup', datos)
      return respuesta.data
    } catch (error) {
      console.error('Error en el registro', error)
      throw error
    }
  }

 async function actualizarGustos(nuevosDatosPerfil: PerfilViajero) {
   if (!usuario.value) return
   try {
     const respuesta = await api.put<UsuarioAutenticado>(
       `/auth/perfil/${usuario.value.id}`, 
       nuevosDatosPerfil
     )
     usuario.value = respuesta.data
     sessionStorage.setItem(USER_KEY, JSON.stringify(respuesta.data))
   } catch (error) {
     console.error('Error al actualizar el perfil:', error)
     throw error 
   } 
 }

  // Y exportamos "registrar" para que SignUp.vue pueda usarlo
  return { token, usuario, iniciarSesion, cerrarSesion, registrar, actualizarGustos }
})