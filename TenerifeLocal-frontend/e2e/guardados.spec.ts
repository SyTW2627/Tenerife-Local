import { expect, test } from '@playwright/test'

test('guarda un lugar desde su ficha y permite quitarlo desde Guardados', async ({ page }) => {
  const lugar = {
    _id: 'teide',
    nombre: 'Parque Nacional del Teide',
    descripcion: 'Paisaje volcánico y senderos.',
    etiquetaVisual: 'rojo',
    categorias: ['Montaña'],
    zona: 'Centro',
  }

  await page.route('**/api/lugares/teide', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(lugar),
    }),
  )
  await page.route('**/api/resenas/Lugar/teide', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )
  await page.route('**/api/lugares', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([lugar]),
    }),
  )
  await page.route('**/api/eventos**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )

  await page.goto('/lugares/teide')
  await expect(page.getByRole('heading', { name: 'Parque Nacional del Teide' })).toBeVisible()

  const botonGuardar = page.getByRole('button', { name: 'Guardar para después' })
  await botonGuardar.click()
  await expect(page.getByRole('button', { name: 'Guardado' })).toBeVisible()

  await page.goto('/guardados')
  await expect(page.getByRole('heading', { name: 'Mis guardados' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Parque Nacional del Teide' })).toBeVisible()

  await page
    .getByRole('button', { name: 'Quitar «Parque Nacional del Teide» de guardados' })
    .click()
  await expect(page.getByRole('heading', { name: 'Aún no has guardado nada' })).toBeVisible()

  await expect
    .poll(() =>
      page.evaluate(() =>
        localStorage.getItem('tenerifelocal:favoritos:v1:invitado'),
      ),
    )
    .toBe('[]')
})
