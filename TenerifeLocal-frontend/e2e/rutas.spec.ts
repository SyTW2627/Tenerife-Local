import { expect, test, type Page } from '@playwright/test'

function fechaLocalISO(desplazamientoDias = 0) {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + desplazamientoDias)
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

const hoy = fechaLocalISO(0)
const fechaFutura = fechaLocalISO(10)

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
  fechaInicio: `${hoy}T12:00:00.000Z`,
  fechaFin: `${hoy}T12:00:00.000Z`,
  gustosAplicados: ['Playa'],
  dias: [
    {
      diaNumero: 1,
      fecha: `${hoy}T12:00:00.000Z`,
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

async function elegirHoyEnDatePicker(page: Page, etiqueta: string) {
  await page.getByLabel(etiqueta).click()
  const calendario = page.getByRole('dialog', { name: 'Seleccionar fecha' })
  await expect(calendario).toBeVisible()
  await calendario.getByRole('button', { name: 'Hoy' }).click()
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
  await elegirHoyEnDatePicker(page, 'Fecha de inicio')
  await elegirHoyEnDatePicker(page, 'Fecha de fin')
  await page.getByRole('button', { name: 'Generar y guardar ruta' }).click()

  await expect(page).toHaveURL(/\/rutas\/ruta-123$/)
  await expect(page.getByRole('heading', { name: ruta.titulo })).toBeVisible()
  await expect(page.getByRole('button', { name: /Playa de Benijo/ }).first()).toBeVisible()
  expect(datosEnviados).toEqual({
    fechaInicio: hoy,
    fechaFin: hoy,
    titulo: ruta.titulo,
  })
})

test('filtra las rutas y confirma la eliminación desde el detalle', async ({ page }) => {
  await iniciarSesion(page)

  const proxima = {
    ...ruta,
    _id: 'ruta-proxima',
    titulo: 'Escapada al norte',
    fechaInicio: `${fechaFutura}T12:00:00.000Z`,
    fechaFin: `${fechaFutura}T12:00:00.000Z`,
  }
  const pasada = {
    ...ruta,
    _id: 'ruta-pasada',
    titulo: 'Aventura terminada',
    fechaInicio: '2024-03-01T12:00:00.000Z',
    fechaFin: '2024-03-02T12:00:00.000Z',
  }

  await page.route('**/api/rutas', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([pasada, proxima]),
      })
      return
    }
    await route.continue()
  })
  await page.route('**/api/rutas/ruta-proxima', async (route) => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({ status: 204, body: '' })
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(proxima),
    })
  })

  await page.goto('/rutas')
  await expect(page.getByRole('heading', { name: 'Escapada al norte' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Aventura terminada' })).toBeVisible()

  await page.getByRole('button', { name: /^Pasadas/ }).click()
  await expect(page.getByRole('heading', { name: 'Aventura terminada' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Escapada al norte' })).toHaveCount(0)

  await page.goto('/rutas/ruta-proxima')
  await page.getByRole('button', { name: 'Eliminar ruta' }).click()
  const dialogo = page.getByRole('alertdialog', { name: '¿Eliminar esta ruta?' })
  await expect(dialogo).toBeVisible()
  await dialogo.getByRole('button', { name: 'Eliminar ruta' }).click()

  await expect(page).toHaveURL(/\/rutas$/)
  await expect(page.getByRole('heading', { name: 'Mis rutas' })).toBeVisible()
})