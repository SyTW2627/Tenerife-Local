import { expect, test, type Page } from '@playwright/test'

const usuario = {
  id: 'user-ruta',
  nombre: 'Ana Pérez',
  email: 'ana@example.com',
  rol: 'user',
  perfilViajero: { gustos: ['Playa'], presupuesto: 'medio', nivelMovilidad: 'estandar' },
}

const ruta = {
  _id: 'ruta-123',
  usuario: usuario.id,
  titulo: 'Fin de semana en Tenerife',
  fechaInicio: '2026-12-07T12:00:00.000Z',
  fechaFin: '2026-12-07T12:00:00.000Z',
  gustosAplicados: ['Playa'],
  dias: [
    {
      diaNumero: 1,
      fecha: '2026-12-07T12:00:00.000Z',
      actividades: [
        {
          horaInicio: '10:00',
          horaFin: '12:00',
          tipo: 'lugar',
          titulo: 'Playa de Benijo',
          ubicacion: 'Anaga',
        },
      ],
    },
  ],
}

async function iniciarSesion(page: Page) {
  await page.addInitScript((usuarioGuardado) => {
    sessionStorage.setItem('token', 'token-de-prueba')
    sessionStorage.setItem('usuario', JSON.stringify(usuarioGuardado))
  }, usuario)
}

test('genera una ruta y muestra su itinerario', async ({ page }) => {
  let datosEnviados: unknown
  await iniciarSesion(page)

  await page.route('**/api/rutas/generar', async (route) => {
    datosEnviados = route.request().postDataJSON()
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify(ruta),
    })
  })
  await page.route('**/api/rutas/ruta-123', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(ruta),
    }),
  )

  await page.goto('/rutas/nueva')
  await page.getByLabel('Título (opcional)').fill(ruta.titulo)
  await page.getByLabel('Fecha de inicio').fill('2026-12-07')
  await page.getByLabel('Fecha de fin').fill('2026-12-07')
  await page.getByRole('button', { name: 'Generar y guardar ruta' }).click()

  await expect(page).toHaveURL(/\/rutas\/ruta-123$/)
  await expect(page.getByRole('heading', { name: ruta.titulo })).toBeVisible()
  await expect(page.getByText('Playa de Benijo')).toBeVisible()
  expect(datosEnviados).toEqual({
    fechaInicio: '2026-12-07',
    fechaFin: '2026-12-07',
    titulo: ruta.titulo,
  })
})
