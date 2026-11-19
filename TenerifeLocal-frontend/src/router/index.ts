import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AboutUs from '@/views/AboutUs.vue'
import HomeView from '@/views/HomeView.vue'
import LugaresView from '@/views/LugaresView.vue'
import LogIn from '@/views/LogIn.vue'
import SignUp from '@/views/SignUp.vue'
import UserProfile from '@/views/UserProfile.vue'
import EventosView from '@/views/EventosView.vue'
import LugarView from '@/views/LugarView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    breadcrumb?: string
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
    path: '/lugares/:id',
    name: 'Lugar',
    component: LugarView,
    meta: { breadcrumb: 'Detalle del lugar' },
  },
  {
    path: '/eventos',
    name: 'Eventos',
    component: EventosView,
    meta: { breadcrumb: 'Eventos' },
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
})

export default router
