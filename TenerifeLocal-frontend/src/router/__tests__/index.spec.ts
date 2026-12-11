import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import AboutUs from '@/views/AboutUs.vue'
import HomeView from '@/views/HomeView.vue'
import LugaresView from '@/views/LugaresView.vue'
import LugarView from '@/views/LugarView.vue'
import EventoView from '@/views/EventoView.vue'
import UserProfile from '@/views/UserProfile.vue'
import RutasView from '@/views/RutasView.vue'
import CrearRutaView from '@/views/CrearRutaView.vue'
import RutaDetalleView from '@/views/RutaDetalleView.vue'
import ResenasDetalleView from '@/views/ResenasDetalleView.vue'
import { useUsuarioStore } from '@/stores/usuario'
import appRouter, { routes } from '../index'

describe('router', () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes,
  })

  beforeEach(async () => {
    sessionStorage.clear()
    setActivePinia(createPinia())
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    await router.push('/')
    await router.isReady()
    await appRouter.push('/')
  })

  afterEach(async () => {
    await router.push('/')
    await appRouter.push('/')
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  it('configures the Home and Acerca de routes with breadcrumb metadata', () => {
    const homeRoute = router.getRoutes().find((route) => route.path === '/')
    const aboutRoute = router.getRoutes().find((route) => route.path === '/about')
    const lugaresRoute = router.getRoutes().find((route) => route.path === '/lugares')
    const profileRoute = router.getRoutes().find((route) => route.path === '/profile')
    const signupRoute = router.getRoutes().find((route) => route.path === '/signup')

    expect(homeRoute).toMatchObject({
      name: 'Home',
      meta: { breadcrumb: 'Home' },
    })
    expect(aboutRoute).toMatchObject({
      name: 'Acerca de',
      meta: { breadcrumb: 'Acerca de' },
    })
    expect(lugaresRoute).toMatchObject({
      name: 'Lugares',
      meta: { breadcrumb: 'Lugares' },
    })
    expect(profileRoute).toMatchObject({
      name: 'User Profile',
      meta: { breadcrumb: 'Mi perfil' },
    })
    expect(signupRoute).toMatchObject({
      name: 'Sign Up',
      meta: { breadcrumb: 'Registro' },
    })
  })

  it('resolves / to the Home view', async () => {
    await router.push('/')

    expect(router.currentRoute.value.name).toBe('Home')
    expect(router.currentRoute.value.matched[0]?.components?.default).toBe(HomeView)
  })

  it('navigates to /about and resolves the Acerca de view', async () => {
    await router.push('/about')

    expect(router.currentRoute.value.path).toBe('/about')
    expect(router.currentRoute.value.name).toBe('Acerca de')
    expect(router.currentRoute.value.matched[0]?.components?.default).toBe(AboutUs)
  })

  it('navigates to /profile and resolves the User Profile view', async () => {
    await router.push('/profile')

    expect(router.currentRoute.value.path).toBe('/profile')
    expect(router.currentRoute.value.name).toBe('User Profile')
    expect(router.currentRoute.value.matched[0]?.components?.default).toBe(UserProfile)
  })

  it('navigates to /lugares and resolves the Lugares view', async () => {
    await router.push('/lugares')

    expect(router.currentRoute.value.path).toBe('/lugares')
    expect(router.currentRoute.value.name).toBe('Lugares')
    expect(router.currentRoute.value.matched[0]?.components?.default).toBe(LugaresView)
  })

  it('navigates to a place detail and resolves the Lugar view', async () => {
    await router.push('/lugares/teide')

    expect(router.currentRoute.value.path).toBe('/lugares/teide')
    expect(router.currentRoute.value.name).toBe('Lugar')
    expect(router.currentRoute.value.matched[0]?.components?.default).toBe(LugarView)
  })

  it('resolves review pages for places and events with their reference type', () => {
    const lugar = router.getRoutes().find((route) => route.path === '/lugares/:id/resenas')
    const evento = router.getRoutes().find((route) => route.path === '/eventos/:id/resenas')

    expect(lugar).toMatchObject({
      name: 'Resenas Lugar',
      props: { default: { tipoReferencia: 'Lugar' } },
      meta: { breadcrumb: 'Reseñas' },
    })
    expect(evento).toMatchObject({
      name: 'Resenas Evento',
      props: { default: { tipoReferencia: 'Evento' } },
      meta: { breadcrumb: 'Reseñas' },
    })
    expect(lugar?.components?.default).toBe(ResenasDetalleView)
    expect(evento?.components?.default).toBe(ResenasDetalleView)
  })

  it('resolves event details and their dynamic identifiers', async () => {
    await router.push('/eventos/fiesta-del-pueblo')

    expect(router.currentRoute.value).toMatchObject({
      name: 'Evento',
      params: { id: 'fiesta-del-pueblo' },
    })
    expect(router.currentRoute.value.matched[0]?.components?.default).toBe(EventoView)

    await router.push('/eventos/fiesta-del-pueblo/resenas')
    expect(router.currentRoute.value).toMatchObject({
      name: 'Resenas Evento',
      params: { id: 'fiesta-del-pueblo' },
    })
  })

  it('resolves the route list, generator and detail as authenticated pages', async () => {
    const listRoute = router.getRoutes().find((route) => route.path === '/rutas')
    const createRoute = router.getRoutes().find((route) => route.path === '/rutas/nueva')
    const detailRoute = router.getRoutes().find((route) => route.path === '/rutas/:id')

    expect(listRoute).toMatchObject({
      name: 'Mis rutas',
      meta: { breadcrumb: 'Mis rutas', requiresAuth: true },
    })
    expect(createRoute).toMatchObject({
      name: 'Crear ruta',
      meta: { breadcrumb: 'Generar ruta', requiresAuth: true },
    })
    expect(detailRoute).toMatchObject({
      name: 'Detalle ruta',
      meta: { breadcrumb: 'Detalle de ruta', requiresAuth: true },
    })
    expect(listRoute?.components?.default).toBe(RutasView)
    expect(createRoute?.components?.default).toBe(CrearRutaView)
    expect(detailRoute?.components?.default).toBe(RutaDetalleView)

    await router.push('/rutas/nueva')
    expect(router.currentRoute.value.name).toBe('Crear ruta')
  })

  it('marks proposal and admin routes with the appropriate access metadata', () => {
    const crearLugar = router.getRoutes().find((route) => route.path === '/lugares/nuevo')
    const crearEvento = router.getRoutes().find((route) => route.path === '/eventos/nuevo')
    const adminLugares = router.getRoutes().find((route) => route.path === '/admin/lugares')
    const adminEventos = router.getRoutes().find((route) => route.path === '/admin/eventos')

    expect(crearLugar?.meta).toMatchObject({ requiresAuth: true })
    expect(crearLugar?.meta.requiresAdmin).toBeUndefined()
    expect(crearEvento?.meta).toMatchObject({ requiresAuth: true })
    expect(crearEvento?.meta.requiresAdmin).toBeUndefined()
    expect(adminLugares?.meta).toMatchObject({ requiresAuth: true, requiresAdmin: true })
    expect(adminEventos?.meta).toMatchObject({ requiresAuth: true, requiresAdmin: true })
  })

  it.each(['/lugares/nuevo', '/eventos/nuevo', '/rutas', '/rutas/nueva', '/rutas/mi-ruta',
    '/admin/lugares', '/admin/eventos'])('redirects unauthenticated users from %s to login', async (path) => {
    await appRouter.push(path)

    expect(appRouter.currentRoute.value.name).toBe('Log In')
    expect(appRouter.currentRoute.value.path).toBe('/login')
  })

  it('allows authenticated users into protected pages but redirects non-admins from admin pages', async () => {
    useUsuarioStore().iniciarSesion('token', {
      id: 'user-1',
      nombre: 'Ana',
      email: 'ana@example.com',
      rol: 'user',
      perfilViajero: null,
    })

    await appRouter.push('/rutas/nueva')
    expect(appRouter.currentRoute.value.name).toBe('Crear ruta')

    await appRouter.push('/admin/lugares')
    expect(appRouter.currentRoute.value.name).toBe('Lugares')

    await appRouter.push('/admin/eventos')
    expect(appRouter.currentRoute.value.name).toBe('Lugares')
  })

  it.each(['/admin/lugares', '/admin/eventos'])('allows administrators into %s', async (path) => {
    useUsuarioStore().iniciarSesion('token', {
      id: 'admin-1',
      nombre: 'Admin',
      email: 'admin@example.com',
      rol: 'admin',
      perfilViajero: null,
    })

    await appRouter.push(path)

    expect(appRouter.currentRoute.value.path).toBe(path)
  })

  it('starts each new view at the top and restores the position when going back', () => {
    const scrollBehavior = appRouter.options.scrollBehavior!
    const desde = router.currentRoute.value
    expect(scrollBehavior(desde, desde, null)).toEqual({ top: 0 })
    expect(scrollBehavior(desde, desde, { left: 0, top: 640 })).toEqual({ left: 0, top: 640 })
  })
})
