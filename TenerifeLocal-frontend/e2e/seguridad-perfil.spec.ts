import { expect, test, type Page } from '@playwright/test'

const usuario = {
  id: 'user-seguro',
  nombre: 'Ana Pérez',
  email: 'ana@example.com',
  rol: 'user' as const,
  perfilViajero: {
    gustos: ['Montaña'],
    presupuesto: 'medio' as const,
    nivelMovilidad: 'estandar' as const,
  },
}

async function iniciarSesion(page: Page) {
  await page.addInitScript((usuarioGuardado) => {
    sessionStorage.setItem('token', 'token-seguro')
    sessionStorage.setItem('usuario', JSON.stringify(usuarioGuardado))
  }, usuario)
}

test('redirige a iniciar sesión al acceder a una ruta protegida', async ({ page }) => {
  await page.goto('/rutas/nueva')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Inicia sesión' })).toBeVisible()
})

test('impide entrar en moderación siendo un usuario normal', async ({ page }) => {
  await iniciarSesion(page)
  await page.goto('/admin/lugares')
  await expect(page).toHaveURL(/\/lugares$/)
  await expect(page.getByRole('heading', { name: 'Lugares' })).toBeVisible()
})

test('cierra sesión y limpia los datos de la sesión', async ({ page }) => {
  await iniciarSesion(page)
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: 'Mi perfil' })).toBeVisible()

  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect
    .poll(() => page.evaluate(() => [sessionStorage.getItem('token'), sessionStorage.getItem('usuario')]))
    .toEqual([null, null])
  await expect(page.locator('.profile-empty').getByRole('link', { name: 'Iniciar sesión' })).toBeVisible()
})

test('muestra reseñas y propuestas en las pestañas del historial', async ({ page }) => {
  await iniciarSesion(page)

  await page.route('**/api/usuarios/me/resenas', (route) =>
    route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"No encontrado"}' }),
  )
  await page.route('**/api/usuarios/me/propuestas', (route) =>
    route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"No encontrado"}' }),
  )
  await page.route('**/api/lugares', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          _id: 'lugar-historial',
          nombre: 'Mirador histórico',
          estado: 'aprobado',
          creadoPor: usuario.id,
          zona: 'Norte',
          categorias: ['Naturaleza'],
        },
      ]),
    }),
  )
  await page.route('**/api/eventos**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )
  await page.route('**/api/resenas/Lugar/lugar-historial', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          _id: 'resena-historial',
          usuario: usuario.id,
          tipoReferencia: 'Lugar',
          referenciaId: 'lugar-historial',
          puntuacion: 5,
          comentario: 'Una vista extraordinaria.',
        },
      ]),
    }),
  )

  await page.goto('/profile')
  await expect(page.getByRole('tab', { name: /Mis reseñas/ })).toBeVisible()
  await expect(page.getByText('Una vista extraordinaria.')).toBeVisible()

  await page.getByRole('tab', { name: /Mis propuestas/ }).click()
  await expect(page.getByRole('heading', { name: 'Mirador histórico' })).toBeVisible()
})
