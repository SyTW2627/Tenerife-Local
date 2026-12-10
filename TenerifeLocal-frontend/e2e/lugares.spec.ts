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

test('muestra el estado vacío y permite limpiar una búsqueda sin resultados', async ({ page }) => {
  await page.route('**/api/lugares**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '[]',
    }),
  )

  await page.goto('/lugares')
  await page
    .getByPlaceholder('Busca playas, parques, museos...')
    .fill('Sitio que no existe')
  await page.getByRole('button', { name: 'Buscar' }).click()

  await expect(page.getByText('No se encontraron lugares con esos filtros.')).toBeVisible()
  await page.getByRole('button', { name: 'Ver todos los lugares' }).click()
  await expect(page.getByPlaceholder('Busca playas, parques, museos...')).toHaveValue('')
})

test('envía el filtro de valoración y el botón de limpiar restablece los filtros', async ({ page }) => {
  let parametros: URLSearchParams | null = null
  await page.route('**/api/lugares**', async (route) => {
    parametros = new URL(route.request().url()).searchParams
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          _id: '1',
          nombre: 'Reserva del Pinar',
          descripcion: 'Bosque y senderos.',
          etiquetaVisual: 'turquesa',
          categorias: ['Naturaleza'],
        },
      ]),
    })
  })

  await page.goto('/lugares')
  await page.getByRole('button', { name: /Filtros/ }).click()
  await page.getByRole('button', { name: 'Ordenar lugares por' }).click()
  await page.getByRole('option', { name: 'Mayor valoración ★' }).click()

  await expect(page.getByRole('heading', { name: 'Reserva del Pinar' })).toBeVisible()
  await expect.poll(() => parametros?.get('orden')).toBe('valoracion')

  await page.getByRole('button', { name: /Limpiar filtros/ }).click()
  await expect(page.getByRole('button', { name: 'Ordenar lugares por' })).toContainText(
    'Destacados (Por defecto)',
  )
  await expect.poll(() => parametros?.get('orden')).toBeNull()
})