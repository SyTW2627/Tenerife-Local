import { expect, test } from '@playwright/test'

test('busca lugares desde la página de Lugares', async ({ page }) => {
  await page.route('**/api/lugares**', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          _id: '1',
          nombre: 'Parque Rural de Anaga',
          descripcion: 'Senderos y naturaleza.',
          etiquetaVisual: 'rojo',
          categorias: ['Naturaleza'],
        },
      ]),
    }),
  )

  await page.goto('/lugares')
  await expect(page.getByRole('heading', { name: 'Lugares' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Parque Rural de Anaga' })).toBeVisible()

  await page.getByPlaceholder('Busca playas, parques, museos...').fill('Anaga')
  await page.getByRole('button', { name: 'Buscar' }).click()

  await expect(page.getByRole('heading', { name: 'Parque Rural de Anaga' })).toBeVisible()
})