# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: rutas.spec.ts >> filtra las rutas y confirma la eliminación desde el detalle
- Location: e2e/rutas.spec.ts:78:1

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  getByRole('heading', { name: 'Escapada al norte' })
Expected: 0
Received: 1
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" getByRole('heading', { name: 'Escapada al norte' }) with timeout 5000ms
  - waiting for getByRole('heading', { name: 'Escapada al norte' })
    14 × locator resolved to 1 element
       - unexpected value "1"

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e3]:
    - banner [ref=e4]:
      - generic [ref=e5]:
        - link "TenerifeLocal logo TenerifeLocal" [ref=e6] [cursor=pointer]:
          - /url: /
          - img "TenerifeLocal logo" [ref=e7]
          - generic [ref=e8]: TenerifeLocal
        - navigation [ref=e9]:
          - link "Inicio" [ref=e10] [cursor=pointer]:
            - /url: /
          - link "Lugares" [ref=e11] [cursor=pointer]:
            - /url: /lugares
          - link "Eventos" [ref=e12] [cursor=pointer]:
            - /url: /eventos
          - link "Acerca de" [ref=e13] [cursor=pointer]:
            - /url: /about
          - link "Mis rutas" [ref=e14] [cursor=pointer]:
            - /url: /rutas
          - link "Mi perfil" [ref=e15] [cursor=pointer]:
            - /url: /profile
        - 'link "Guardados: 0 elementos" [ref=e16] [cursor=pointer]':
          - /url: /guardados
    - main [ref=e19]:
      - generic [ref=e20]:
        - generic [ref=e21]:
          - generic [ref=e22]:
            - paragraph [ref=e23]:
              - generic [aria-hidden] [ref=e24]: Viajes
              - text: Tus próximos viajes
            - heading [level=1] [ref=e25]:
              - text: Mis
              - emphasis [ref=e26]: rutas
            - paragraph [ref=e27]: "Itinerarios día a día creados con tus gustos: lugares, comidas y eventos en orden."
          - link "Generar una ruta" [ref=e28] [cursor=pointer]:
            - /url: /rutas/nueva
            - text: Generar una ruta
            - generic [aria-hidden] [ref=e29]: →
        - generic [ref=e30]:
          - paragraph [ref=e31]:
            - strong [ref=e32]: 2 rutas guardadas
            - text: · 2 días · 2 paradas
          - group "Filtrar rutas" [ref=e33]:
            - button "Todas 2" [ref=e34] [cursor=pointer]:
              - text: Todas
              - generic [ref=e35]: "2"
            - button "Próximas 0" [ref=e36] [cursor=pointer]:
              - text: Próximas
              - generic [ref=e37]: "0"
            - button "Pasadas 2" [active] [pressed] [ref=e38] [cursor=pointer]:
              - text: Pasadas
              - generic [ref=e39]: "2"
        - list [ref=e40]:
          - listitem [ref=e41]:
            - link "Finalizada Escapada al norte 7 dic 2026 1 lugar Playa 1 parada Ver itinerario" [ref=e42] [cursor=pointer]:
              - /url: /rutas/ruta-proxima
              - generic [ref=e43]:
                - generic [ref=e44]: Finalizada
                - generic [aria-hidden] [ref=e45]:
                  - generic [ref=e46]: "1"
                  - generic [ref=e47]: día
              - generic [ref=e48]:
                - heading "Escapada al norte" [level=2] [ref=e49]
                - paragraph [ref=e50]:
                  - generic [aria-hidden] [ref=e51]: 📅
                  - time [ref=e52]: 7 dic 2026
                - generic [ref=e53]: 1 lugar
                - generic [ref=e55]: Playa
              - generic [ref=e57]:
                - generic [ref=e58]: 1 parada
                - generic [ref=e59]:
                  - text: Ver itinerario
                  - generic [aria-hidden] [ref=e60]: →
          - listitem [ref=e61]:
            - link "Finalizada Aventura terminada 1 mar – 2 mar 2024 1 lugar Playa 1 parada Ver itinerario" [ref=e62] [cursor=pointer]:
              - /url: /rutas/ruta-pasada
              - generic [ref=e63]:
                - generic [ref=e64]: Finalizada
                - generic [aria-hidden] [ref=e65]:
                  - generic [ref=e66]: "1"
                  - generic [ref=e67]: día
              - generic [ref=e68]:
                - heading "Aventura terminada" [level=2] [ref=e69]
                - paragraph [ref=e70]:
                  - generic [aria-hidden] [ref=e71]: 📅
                  - time [ref=e72]: 1 mar – 2 mar 2024
                - generic [ref=e73]: 1 lugar
                - generic [ref=e75]: Playa
              - generic [ref=e77]:
                - generic [ref=e78]: 1 parada
                - generic [ref=e79]:
                  - text: Ver itinerario
                  - generic [aria-hidden] [ref=e80]: →
    - contentinfo [ref=e81]:
      - generic [ref=e82]:
        - generic [ref=e83]:
          - paragraph [ref=e84]:
            - text: Tenerife,
            - emphasis [ref=e85]: como alguien de aquí.
          - link "Generar mi ruta" [ref=e86] [cursor=pointer]:
            - /url: /rutas/nueva
            - text: Generar mi ruta
            - generic [aria-hidden] [ref=e87]: →
        - navigation "Enlaces del pie de página" [ref=e88]:
          - generic [ref=e89]:
            - paragraph [ref=e90]: Explora
            - link "Lugares" [ref=e91] [cursor=pointer]:
              - /url: /lugares
            - link "Eventos" [ref=e92] [cursor=pointer]:
              - /url: /eventos
            - link "Mis rutas" [ref=e93] [cursor=pointer]:
              - /url: /rutas
          - generic [ref=e94]:
            - paragraph [ref=e95]: Proyecto
            - link "Acerca de" [ref=e96] [cursor=pointer]:
              - /url: /about
            - link "Mi perfil" [ref=e97] [cursor=pointer]:
              - /url: /profile
      - generic [ref=e98]:
        - generic [ref=e99]: TenerifeLocal
        - generic [ref=e102]: Sistemas y Tecnologías Web 2026/2027 · Equipo 14
  - generic [ref=e103]:
    - generic "Toggle devtools panel" [ref=e104] [cursor=pointer]
    - generic "Toggle Component Inspector" [ref=e110] [cursor=pointer]
```

# Test source

```ts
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
  68  |   await expect(page).toHaveURL(/\/rutas\/ruta-123$/)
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
> 123 |   await expect(page.getByRole('heading', { name: 'Escapada al norte' })).toHaveCount(0)
      |                                                                          ^ Error: expect(locator).toHaveCount(expected) failed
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