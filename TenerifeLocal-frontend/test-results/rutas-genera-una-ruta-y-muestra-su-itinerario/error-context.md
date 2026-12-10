# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: rutas.spec.ts >> genera una ruta y muestra su itinerario
- Location: e2e/rutas.spec.ts:42:1

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /\/rutas\/ruta-123$/
Received string:  "http://127.0.0.1:4173/rutas/nueva"
Timeout: 5000ms

Call log:
  - Expect "toHaveURL" with timeout 5000ms
    13 × locator resolved to <html lang="es">…</html>
       - unexpected value "http://127.0.0.1:4173/rutas/nueva"

```

```yaml
- banner:
  - link "TenerifeLocal logo TenerifeLocal":
    - /url: /
    - img "TenerifeLocal logo"
    - text: TenerifeLocal
  - navigation:
    - link "Inicio":
      - /url: /
    - link "Lugares":
      - /url: /lugares
    - link "Eventos":
      - /url: /eventos
    - link "Acerca de":
      - /url: /about
    - link "Mis rutas":
      - /url: /rutas
    - link "Mi perfil":
      - /url: /profile
  - 'link "Guardados: 0 elementos"':
    - /url: /guardados
- main:
  - link "← Volver a mis rutas":
    - /url: /rutas
  - paragraph: Planifica tu viaje
  - heading "Generar una ruta" [level=1]
  - paragraph: El itinerario se personalizará con tus preferencias y se guardará en tu cuenta.
  - text: Título (opcional)
  - textbox "Título (opcional)":
    - /placeholder: Ej. Fin de semana en Tenerife
    - text: Fin de semana en Tenerife
  - text: Fecha de inicio
  - textbox "Fecha de inicio": 2026-12-07
  - text: Fecha de fin
  - textbox "Fecha de fin": 2026-12-07
  - paragraph: Desde hoy (hora de Canarias) y hasta 14 días de duración.
  - button "Generar y guardar ruta"
- contentinfo:
  - paragraph:
    - text: Tenerife,
    - emphasis: como alguien de aquí.
  - link "Generar mi ruta":
    - /url: /rutas/nueva
  - navigation "Enlaces del pie de página":
    - paragraph: Explora
    - link "Lugares":
      - /url: /lugares
    - link "Eventos":
      - /url: /eventos
    - link "Mis rutas":
      - /url: /rutas
    - paragraph: Proyecto
    - link "Acerca de":
      - /url: /about
    - link "Mi perfil":
      - /url: /profile
  - text: TenerifeLocal Sistemas y Tecnologías Web 2026/2027 · Equipo 14
- img
- img
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test'
  2   | 
  3   | const usuario = {
  4   |   id: 'user-ruta',
  5   |   nombre: 'Ana Pérez',
  6   |   email: 'ana@example.com',
  7   |   rol: 'user',
  8   |   perfilViajero: { gustos: ['Playa'], presupuesto: 'medio', nivelMovilidad: 'estandar' },
  9   | }
  10  | 
  11  | const ruta = {
  12  |   _id: 'ruta-123',
  13  |   usuario: usuario.id,
  14  |   titulo: 'Fin de semana en Tenerife',
  15  |   fechaInicio: '2026-12-07T12:00:00.000Z',
  16  |   fechaFin: '2026-12-07T12:00:00.000Z',
  17  |   gustosAplicados: ['Playa'],
  18  |   dias: [
  19  |     {
  20  |       diaNumero: 1,
  21  |       fecha: '2026-12-07T12:00:00.000Z',
  22  |       actividades: [
  23  |         {
  24  |           horaInicio: '10:00',
  25  |           horaFin: '12:00',
  26  |           tipo: 'lugar',
  27  |           titulo: 'Playa de Benijo',
  28  |           ubicacion: 'Anaga',
  29  |         },
  30  |       ],
  31  |     },
  32  |   ],
  33  | }
  34  | 
  35  | async function iniciarSesion(page: Page) {
  36  |   await page.addInitScript((usuarioGuardado) => {
  37  |     sessionStorage.setItem('token', 'token-de-prueba')
  38  |     sessionStorage.setItem('usuario', JSON.stringify(usuarioGuardado))
  39  |   }, usuario)
  40  | }
  41  | 
  42  | test('genera una ruta y muestra su itinerario', async ({ page }) => {
  43  |   let datosEnviados: unknown
  44  |   await iniciarSesion(page)
  45  | 
  46  |   await page.route('**/api/rutas/generar', async (route) => {
  47  |     datosEnviados = route.request().postDataJSON()
  48  |     await route.fulfill({
  49  |       status: 201,
  50  |       contentType: 'application/json',
  51  |       body: JSON.stringify(ruta),
  52  |     })
  53  |   })
  54  |   await page.route('**/api/rutas/ruta-123', (route) =>
  55  |     route.fulfill({
  56  |       status: 200,
  57  |       contentType: 'application/json',
  58  |       body: JSON.stringify(ruta),
  59  |     }),
  60  |   )
  61  | 
  62  |   await page.goto('/rutas/nueva')
  63  |   await page.getByLabel('Título (opcional)').fill(ruta.titulo)
  64  |   await page.getByLabel('Fecha de inicio').fill('2026-12-07')
  65  |   await page.getByLabel('Fecha de fin').fill('2026-12-07')
  66  |   await page.getByRole('button', { name: 'Generar y guardar ruta' }).click()
  67  | 
> 68  |   await expect(page).toHaveURL(/\/rutas\/ruta-123$/)
      |                      ^ Error: expect(page).toHaveURL(expected) failed
  69  |   await expect(page.getByRole('heading', { name: ruta.titulo })).toBeVisible()
  70  |   await expect(page.getByRole('button', { name: /Playa de Benijo/ }).first()).toBeVisible()
  71  |   expect(datosEnviados).toEqual({
  72  |     fechaInicio: '2026-12-07',
  73  |     fechaFin: '2026-12-07',
  74  |     titulo: ruta.titulo,
  75  |   })
  76  | })
  77  | 
  78  | test('filtra las rutas y confirma la eliminación desde el detalle', async ({ page }) => {
  79  |   await iniciarSesion(page)
  80  | 
  81  |   const proxima = {
  82  |     ...ruta,
  83  |     _id: 'ruta-proxima',
  84  |     titulo: 'Escapada al norte',
  85  |   }
  86  |   const pasada = {
  87  |     ...ruta,
  88  |     _id: 'ruta-pasada',
  89  |     titulo: 'Aventura terminada',
  90  |     fechaInicio: '2024-03-01T12:00:00.000Z',
  91  |     fechaFin: '2024-03-02T12:00:00.000Z',
  92  |   }
  93  | 
  94  |   await page.route('**/api/rutas', async (route) => {
  95  |     if (route.request().method() === 'GET') {
  96  |       await route.fulfill({
  97  |         status: 200,
  98  |         contentType: 'application/json',
  99  |         body: JSON.stringify([pasada, proxima]),
  100 |       })
  101 |       return
  102 |     }
  103 |     await route.continue()
  104 |   })
  105 |   await page.route('**/api/rutas/ruta-proxima', async (route) => {
  106 |     if (route.request().method() === 'DELETE') {
  107 |       await route.fulfill({ status: 204, body: '' })
  108 |       return
  109 |     }
  110 |     await route.fulfill({
  111 |       status: 200,
  112 |       contentType: 'application/json',
  113 |       body: JSON.stringify(proxima),
  114 |     })
  115 |   })
  116 | 
  117 |   await page.goto('/rutas')
  118 |   await expect(page.getByRole('heading', { name: 'Escapada al norte' })).toBeVisible()
  119 |   await expect(page.getByRole('heading', { name: 'Aventura terminada' })).toBeVisible()
  120 | 
  121 |   await page.getByRole('button', { name: /^Pasadas/ }).click()
  122 |   await expect(page.getByRole('heading', { name: 'Aventura terminada' })).toBeVisible()
  123 |   await expect(page.getByRole('heading', { name: 'Escapada al norte' })).toHaveCount(0)
  124 | 
  125 |   await page.goto('/rutas/ruta-proxima')
  126 |   await page.getByRole('button', { name: 'Eliminar ruta' }).click()
  127 |   const dialogo = page.getByRole('alertdialog', { name: '¿Eliminar esta ruta?' })
  128 |   await expect(dialogo).toBeVisible()
  129 |   await dialogo.getByRole('button', { name: 'Eliminar ruta' }).click()
  130 | 
  131 |   await expect(page).toHaveURL(/\/rutas$/)
  132 |   await expect(page.getByRole('heading', { name: 'Mis rutas' })).toBeVisible()
  133 | })
  134 | 
```