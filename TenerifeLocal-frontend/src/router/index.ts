import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AboutUs from '@/views/AboutUs.vue'
import HomeView from '@/views/HomeView.vue'
import LugaresView from '@/views/LugaresView.vue'
import LogIn from '@/views/LogIn.vue'
import SignUp from '@/views/SignUp.vue'
import UserProfile from '@/views/UserProfile.vue'
import EventosView from '@/views/EventosView.vue'
import EventoView from '@/views/EventoView.vue'
import LugarView from '@/views/LugarView.vue'
import CrearLugarView from '@/views/CrearLugarView.vue'
import AdminLugaresView from '@/views/AdminLugaresView.vue'
import CrearEventoView from '@/views/CrearEventoView.vue'
import AdminEventosView from '@/views/AdminEventosView.vue'
import RutasView from '@/views/RutasView.vue'
import CrearRutaView from '@/views/CrearRutaView.vue'
import RutaDetalleView from '@/views/RutaDetalleView.vue'
import GuardadosView from '@/views/GuardadosView.vue'
import ResenasDetalleView from '@/views/ResenasDetalleView.vue'
import { useUsuarioStore } from '@/stores/usuario'

declare module 'vue-router' {
  interface RouteMeta {
    breadcrumb?: string
    requiresAuth?: boolean
    requiresAdmin?: boolean
  }
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: HomeView,
    meta: { breadcrumb: 'Home' },
  },
  {
    path: '/about',
    name: 'Acerca de',
    component: AboutUs,
    meta: { breadcrumb: 'Acerca de' },
  },
  {
    path: '/lugares',
    name: 'Lugares',
    component: LugaresView,
    meta: { breadcrumb: 'Lugares' },
  },
  {
    path: '/lugares/nuevo',
    name: 'Crear Lugar',
    component: CrearLugarView,
    meta: { breadcrumb: 'Proponer lugar', requiresAuth: true },
  },
  {
    path: '/lugares/:id',
    name: 'Lugar',
    component: LugarView,
    meta: { breadcrumb: 'Detalle del lugar' },
  },
  {
    path: '/lugares/:id/resenas',
    name: 'Resenas Lugar',
    component: ResenasDetalleView,
    props: { tipoReferencia: 'Lugar' },
    meta: { breadcrumb: 'Reseñas' },
  },
  {
    path: '/admin/lugares',
    name: 'Admin Lugares',
    component: AdminLugaresView,
    meta: { breadcrumb: 'Moderación', requiresAuth: true, requiresAdmin: true },
  },
  {
    path: '/eventos',
    name: 'Eventos',
    component: EventosView,
    meta: { breadcrumb: 'Eventos' },
  },
  {
    path: '/rutas',
    name: 'Mis rutas',
    component: RutasView,
    meta: { breadcrumb: 'Mis rutas', requiresAuth: true },
  },
  {
    path: '/rutas/nueva',
    name: 'Crear ruta',
    component: CrearRutaView,
    meta: { breadcrumb: 'Generar ruta', requiresAuth: true },
  },
  {
    path: '/rutas/:id',
    name: 'Detalle ruta',
    component: RutaDetalleView,
    meta: { breadcrumb: 'Detalle de ruta', requiresAuth: true },
  },

  {
    path: '/eventos/nuevo',
    name: 'Crear Evento',
    component: CrearEventoView,
    meta: { breadcrumb: 'Proponer evento', requiresAuth: true },
  },

  {
    path: '/eventos/:id',
    name: 'Evento',
    component: EventoView,
    meta: { breadcrumb: 'Detalle del evento' },
  },
  {
    path: '/eventos/:id/resenas',
    name: 'Resenas Evento',
    component: ResenasDetalleView,
    props: { tipoReferencia: 'Evento' },
    meta: { breadcrumb: 'Reseñas' },
  },
  {
    path: '/admin/eventos',
    name: 'Admin Eventos',
    component: AdminEventosView,
    meta: { breadcrumb: 'Moderación de eventos', requiresAuth: true, requiresAdmin: true },
  },

  {
    path: '/guardados',
    name: 'Guardados',
    component: GuardadosView,
    meta: { breadcrumb: 'Guardados' },
  },
  {
    path: '/profile',
    name: 'User Profile',
    component: UserProfile,
    meta: { breadcrumb: 'Mi perfil' },
  },
  {
    path: '/signup',
    name: 'Sign Up',
    component: SignUp,
    meta: { breadcrumb: 'Registro' },
  },
  {
    path: '/login',
    name: 'Log In',
    component: LogIn,
    meta: { breadcrumb: 'Iniciar sesión' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  // Al cambiar de vista se empieza arriba; al volver atrás se recupera la posición
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

// Guardia de navegación para rutas protegidas
router.beforeEach((to) => {
  const usuarioStore = useUsuarioStore()

  if (to.meta.requiresAuth && !usuarioStore.usuario) {
    return { name: 'Log In' }
  }

  if (to.meta.requiresAdmin && usuarioStore.usuario?.rol !== 'admin') {
    return { name: 'Lugares' }
  }
})

export default router
