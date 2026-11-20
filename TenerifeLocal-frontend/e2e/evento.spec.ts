import { expect, test } from '@playwright/test'

test('busca un evento y publica una reseña', async ({ page }) => {
  const usuario = {
    id: 'user-evento',
    nombre: 'Lucía García',
    email: 'lucia@example.com',
    rol: 'user',
    perfilViajero: null,
  }
  await page.addInitScript(
    ({ token, usuarioGuardado }) => {
      sessionStorage.setItem('token', token)
      sessionStorage.setItem('usuario', JSON.stringify(usuarioGuardado))
    },
    { token: 'token-evento', usuarioGuardado: usuario },
  )

  const eventos = [
    {
      _id: 'evento-jazz',
      titulo: 'Festival de Jazz de Tenerife',
      tipo: 'actividad cultural',
      fechaInicio: '2026-12-10T00:00:00.000Z',
      fechaFin: '2026-12-12T00:00:00.000Z',
      lugarReferencia: { _id: 'lugar-1', nombre: 'Auditorio de Tenerife' },
    },
    {
      _id: 'evento-feria',
      titulo: 'Feria de Gastronomía Canaria',
      tipo: 'evento local',
      fechaInicio: '2026-12-20T00:00:00.000Z',
      fechaFin: '2026-12-20T00:00:00.000Z',
      lugarReferencia: { _id: 'lugar-2', nombre: 'La Laguna' },
    },
  ]

  let busquedaRealizada: string | null = null
  await page.route('**/api/eventos**', async (route) => {
    const texto = new URL(route.request().url()).searchParams.get('texto')?.trim() ?? ''
    if (texto) busquedaRealizada = texto

    const resultados = texto
      ? eventos.filter((evento) => evento.titulo.toLowerCase().includes(texto.toLowerCase()))
      : eventos

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(resultados),
    })
  })
  await page.route('**/api/resenas/Evento/evento-jazz', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )

  let datosResena: unknown
  await page.route('**/api/resenas', async (route) => {
    datosResena = route.request().postDataJSON()
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        _id: 'resena-evento-1',
        puntuacion: 4,
        comentario: 'Una noche de música increíble.',
        usuario: { nombre: usuario.nombre },
      }),
    })
  })

  await page.goto('/eventos')
  await expect(page.getByRole('heading', { name: 'Eventos' })).toBeVisible()
  await page.getByPlaceholder('Busca eventos locales').fill('Jazz')
  await page.getByRole('button', { name: 'Buscar' }).click()

  await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Feria de Gastronomía Canaria' })).toHaveCount(0)
  expect(busquedaRealizada).toBe('Jazz')

  await page.getByRole('button', { name: '4 estrellas' }).click()
  await page.getByLabel('Tu comentario').fill('Una noche de música increíble.')
  await page.getByRole('button', { name: 'Publicar reseña' }).click()

  await expect(page.getByText('Una noche de música increíble.')).toBeVisible()
  expect(datosResena).toEqual({
    usuario: usuario.id,
    referenciaId: 'evento-jazz',
    tipoReferencia: 'Evento',
    puntuacion: 4,
    comentario: 'Una noche de música increíble.',
  })
});