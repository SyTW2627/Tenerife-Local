import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AboutUs from '@/views/AboutUs.vue'
import HomeView from '@/views/HomeView.vue'
import LugaresView from '@/views/LugaresView.vue'
import UserProfile from '@/views/UserProfile.vue'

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
    meta: { breadcrumb: 'Home'}
  },
  {
    path: '/about',
    name: 'About Us',
    component: AboutUs,
    meta: { breadcrumb: 'About Us'}
  },
  {
    path: '/lugares',
    name: 'Lugares',
    component: LugaresView,
    meta: { breadcrumb: 'Lugares'}
  },
  {
    path: '/profile',
    name: 'User Profile',
    component: UserProfile,
    meta: { breadcrumb: 'Mi perfil'}
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router