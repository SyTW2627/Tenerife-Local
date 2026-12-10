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
    const url = new URL(route.request().url())
    // Detalle del evento y sus similares (la reseña se publica desde la ficha del evento)
    const detalle = url.pathname.match(/\/api\/eventos\/([^/]+)(\/similares)?$/)
    if (detalle && detalle[1] !== 'recomendados') {
      const evento = eventos.find((e) => e._id === detalle[1])
      await route.fulfill({
        status: evento ? 200 : 404,
        contentType: 'application/json',
        body: JSON.stringify(detalle[2] ? [] : (evento ?? { message: 'No encontrado' })),
      })
      return
    }

    const texto = url.searchParams.get('texto')?.trim() ?? ''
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

  // El listado ya no incluye el formulario de reseñas: se publica desde el detalle
  await expect(page.getByLabel('Tu comentario')).toHaveCount(0)
  await page.getByRole('link', { name: 'Ver detalles del evento' }).click()
  await expect(page).toHaveURL(/\/eventos\/evento-jazz$/)
  await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()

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

test('combina filtros de periodo y tipo y muestra el estado vacío', async ({ page }) => {
  let parametros = null as URLSearchParams | null
  await page.route('**/api/eventos**', async (route) => {
    parametros = new URL(route.request().url()).searchParams
    const periodo = parametros.get('periodo')
    const tipo = parametros.get('tipo')

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body:
        periodo === 'pasados' && tipo === 'gastronomía'
          ? '[]'
          : JSON.stringify([
              {
                _id: 'evento-gastronomia',
                titulo: 'Fiesta gastronómica',
                tipo: 'gastronomía',
                fechaInicio: '2026-12-20T00:00:00.000Z',
                fechaFin: '2026-12-20T00:00:00.000Z',
                lugarReferencia: null,
              },
            ]),
    })
  })

  await page.goto('/eventos')
  await page.getByRole('button', { name: /Filtros/ }).click()
  await page
    .getByRole('group', { name: 'Filtrar por periodo' })
    .getByRole('button', { name: 'Pasados' })
    .click()
  await page
    .getByRole('group', { name: 'Filtrar por tipo de evento' })
    .getByRole('button', { name: 'Gastronomía' })
    .click()

  await expect(page.getByText('No se encontraron eventos con esos filtros.')).toBeVisible()
  expect(parametros?.get('periodo')).toBe('pasados')
  expect(parametros?.get('tipo')).toBe('gastronomía')

  await page.getByRole('button', { name: /Limpiar filtros/ }).click()
  await expect(page.getByRole('heading', { name: 'Fiesta gastronómica' })).toBeVisible()
})

test('guarda un evento desde su ficha y conserva el estado en Guardados', async ({ page }) => {
  const evento = {
    _id: 'evento-jazz',
    titulo: 'Festival de Jazz de Tenerife',
    descripcion: 'Música en directo junto al océano.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-10T00:00:00.000Z',
    fechaFin: '2026-12-12T00:00:00.000Z',
    lugarReferencia: { _id: 'lugar-1', nombre: 'Auditorio de Tenerife' },
  }

  await page.route('**/api/resenas/Evento/evento-jazz', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )
  await page.route('**/api/lugares**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )
  await page.route('**/api/eventos**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/api/eventos/evento-jazz/similares')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      return
    }
    if (url.pathname.endsWith('/api/eventos/evento-jazz')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(evento),
      })
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([evento]),
    })
  })

  await page.goto('/eventos/evento-jazz')
  await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
  await page.getByRole('button', { name: 'Guardar para después' }).click()
  await expect(page.getByRole('button', { name: 'Guardado' })).toBeVisible()

  await page.goto('/guardados')
  await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
  await page.getByRole('button', { name: /^Eventos/ }).click()
  await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
})