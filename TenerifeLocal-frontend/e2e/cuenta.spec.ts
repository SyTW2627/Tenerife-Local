import { expect, test, type Page } from '@playwright/test'

const usuario = {
  id: 'user-123',
  nombre: 'Ana Pérez',
  email: 'ana@example.com',
  rol: 'user' as const,
  perfilViajero: {
    gustos: ['Montaña', 'Cultura'],
    compania: 'pareja' as const,
    hijos: false,
    presupuesto: 'medio' as const,
    nivelMovilidad: 'estandar' as const,
  },
}

async function iniciarSesionDePrueba(page: Page) {
  await page.addInitScript(
    ({ token, usuarioGuardado }) => {
      sessionStorage.setItem('token', token)
      sessionStorage.setItem('usuario', JSON.stringify(usuarioGuardado))
    },
    { token: 'token-de-prueba', usuarioGuardado: usuario },
  )
}

test('inicia sesión y muestra el acceso al perfil', async ({ page }) => {
  await page.route('**/api/auth/signin', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: 'token-de-prueba', usuario }),
    }),
  )

  await page.goto('/login')
  await page.getByLabel('Correo electrónico').fill(' ana@example.com ')
  await page.getByLabel('Contraseña').fill('password-segura')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()

  await expect(page.getByRole('heading', { name: '¡Hola, Ana Pérez!' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver mi perfil' })).toHaveAttribute(
    'href',
    '/profile',
  )
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('token')))
    .toBe('token-de-prueba')
})

test('crea una cuenta con preferencias iniciales', async ({ page }) => {
  let datosRegistro: unknown
  await page.route('**/api/auth/signup', async (route) => {
    datosRegistro = route.request().postDataJSON()
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Cuenta creada' }),
    })
  })

  await page.goto('/signup')
  await page.getByLabel('Nombre', { exact: true }).fill(' Ana Pérez ')
  await page.getByLabel('Correo electrónico').fill(' ana@example.com ')
  await page.getByLabel('Contraseña', { exact: true }).fill('password-segura')
  await page.getByLabel('Repite la contraseña').fill('password-segura')
  await page.getByRole('checkbox', { name: /Montaña/ }).check()
  await page.getByRole('checkbox', { name: /Cultura/ }).check()
  await page.getByRole('button', { name: 'Crear cuenta' }).click()

  await expect(page.getByRole('heading', { name: 'Cuenta creada' })).toBeVisible()
  await expect
    .poll(() => datosRegistro)
    .toEqual({
      nombre: 'Ana Pérez',
      email: 'ana@example.com',
      password: 'password-segura',
      perfilViajero: { gustos: ['Montaña', 'Cultura'] },
    })
})

test('publica una reseña de un lugar con su puntuación', async ({ page }) => {
  await iniciarSesionDePrueba(page)
  await page.route('**/api/lugares/teide', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        _id: 'teide',
        nombre: 'Parque Nacional del Teide',
        descripcion: 'Paisaje volcánico y senderos.',
        etiquetaVisual: 'rojo',
        categorias: ['Montaña'],
      }),
    }),
  )
  await page.route('**/api/resenas/Lugar/teide', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )

  let datosResena: unknown
  await page.route('**/api/resenas', async (route) => {
    datosResena = route.request().postDataJSON()
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        _id: 'resena-1',
        puntuacion: 4,
        comentario: 'Una visita inolvidable.',
        usuario: { nombre: usuario.nombre },
      }),
    })
  })

  await page.goto('/lugares/teide')
  await expect(page.getByRole('heading', { name: 'Parque Nacional del Teide' })).toBeVisible()
  await page.getByRole('button', { name: '4 estrellas' }).click()
  await page.getByLabel('Tu comentario').fill('Una visita inolvidable.')
  await page.getByRole('button', { name: 'Publicar reseña' }).click()
  await expect
    .poll(() => datosResena)
    .toEqual({
      usuario: usuario.id,
      referenciaId: 'teide',
      tipoReferencia: 'Lugar',
      puntuacion: 4,
      comentario: 'Una visita inolvidable.',
    })
})

test('actualiza las preferencias de viaje del perfil', async ({ page }) => {
  await iniciarSesionDePrueba(page)
  let datosPerfil: unknown
  await page.route('**/api/auth/perfil/user-123', async (route) => {
    datosPerfil = route.request().postDataJSON()
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...usuario, perfilViajero: datosPerfil }),
    })
  })

  await page.goto('/profile')
  await page.getByRole('button', { name: 'Modificar gustos' }).click()
  // Playa/Montaña es ahora de selección múltiple: sustituimos Montaña por Playa
  await page.getByRole('checkbox', { name: /Playa/ }).check()
  await page.getByRole('checkbox', { name: /Montaña/ }).uncheck()
  await page.getByRole('checkbox', { name: /Cultura/ }).uncheck()
  await page.getByRole('checkbox', { name: /Relax/ }).check()
  await page.getByRole('button', { name: 'Guardar mis gustos' }).click()
  await expect
    .poll(() => datosPerfil)
    .toEqual({
      gustos: ['Playa', 'Relax'],
      compania: 'pareja',
      hijos: false,
      presupuesto: 'medio',
      nivelMovilidad: 'estandar',
    })
})
