import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import AboutUs from '@/views/AboutUs.vue'
import HomeView from '@/views/HomeView.vue'
import LugaresView from '@/views/LugaresView.vue'
import LugarView from '@/views/LugarView.vue'
import UserProfile from '@/views/UserProfile.vue'
import RutasView from '@/views/RutasView.vue'
import CrearRutaView from '@/views/CrearRutaView.vue'
import RutaDetalleView from '@/views/RutaDetalleView.vue'
import ResenasDetalleView from '@/views/ResenasDetalleView.vue'
import appRouter, { routes } from '../index'

describe('router', () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes,
  })

  beforeEach(async () => {
    await router.push('/')
    await router.isReady()
  })

  afterEach(async () => {
    await router.push('/')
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

  it('resolves the route list, generator and detail as authenticated pages', async () => {
    const listRoute = router.getRoutes().find((route) => route.path === '/rutas')
    const createRoute = router.getRoutes().find((route) => route.path === '/rutas/nueva')
    const detailRoute = router.getRoutes().find((route) => route.path === '/rutas/:id')

    expect(listRoute).toMatchObject({
      name: 'Mis rutas',
      meta: { breadcrumb: 'Mis rutas', requiresAuth: true },
    })
    expect(listRoute?.components?.default).toBe(RutasView)
    expect(createRoute?.components?.default).toBe(CrearRutaView)
    expect(detailRoute?.components?.default).toBe(RutaDetalleView)

    await router.push('/rutas/nueva')
    expect(router.currentRoute.value.name).toBe('Crear ruta')
  })

  it('starts each new view at the top and restores the position when going back', () => {
    const scrollBehavior = appRouter.options.scrollBehavior!
    const desde = router.currentRoute.value
    expect(scrollBehavior(desde, desde, null)).toEqual({ top: 0 })
    expect(scrollBehavior(desde, desde, { left: 0, top: 640 })).toEqual({ left: 0, top: 640 })
  })
})
