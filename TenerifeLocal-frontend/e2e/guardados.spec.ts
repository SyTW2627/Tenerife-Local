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

test('permite deshacer la eliminación de un guardado', async ({ page }) => {
  const lugar = {
    tipo: 'lugar',
    id: 'teide',
    titulo: 'Parque Nacional del Teide',
    guardadoEn: '2026-12-01T10:00:00.000Z',
    categorias: ['Montaña'],
    zona: 'Centro',
  }
  await page.addInitScript((guardado) => {
    localStorage.setItem(
      'tenerifelocal:favoritos:v1:invitado',
      JSON.stringify([guardado]),
    )
  }, lugar)

  await page.route('**/api/lugares', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          _id: 'teide',
          nombre: 'Parque Nacional del Teide',
          descripcion: 'Paisaje volcánico.',
          etiquetaVisual: 'rojo',
          categorias: ['Montaña'],
          zona: 'Centro',
        },
      ]),
    }),
  )
  await page.route('**/api/eventos**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )

  await page.goto('/guardados')
  await page
    .getByRole('button', { name: 'Quitar «Parque Nacional del Teide» de guardados' })
    .click()
  await expect(page.getByRole('button', { name: 'Deshacer' })).toBeVisible()

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByRole('heading', { name: 'Parque Nacional del Teide' })).toBeVisible()
})

test('marca como no disponible un guardado que ya no aparece en el catálogo', async ({ page }) => {
  const lugar = {
    tipo: 'lugar',
    id: 'retirado',
    titulo: 'Mirador retirado',
    guardadoEn: '2026-12-01T10:00:00.000Z',
  }
  await page.addInitScript((guardado) => {
    localStorage.setItem(
      'tenerifelocal:favoritos:v1:invitado',
      JSON.stringify([guardado]),
    )
  }, lugar)

  await page.route('**/api/lugares', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )
  await page.route('**/api/eventos**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )

  await page.goto('/guardados')
  await expect(page.getByRole('heading', { name: 'Mirador retirado' })).toBeVisible()
  await expect(page.getByText('Ya no está disponible')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver ficha de «Mirador retirado»' })).toHaveCount(0)
})
