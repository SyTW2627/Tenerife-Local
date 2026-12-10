# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: lugares.spec.ts >> envía el filtro de valoración y el botón de limpiar restablece los filtros
- Location: e2e/lugares.spec.ts:50:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.selectOption: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByLabel('Ordenar por:')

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
          - link "Iniciar sesión" [ref=e14] [cursor=pointer]:
            - /url: /login
        - 'link "Guardados: 0 elementos" [ref=e15] [cursor=pointer]':
          - /url: /guardados
    - main [ref=e18]:
      - generic [ref=e19]:
        - generic [ref=e21]:
          - paragraph [ref=e22]:
            - generic [aria-hidden] [ref=e23]: Explora
            - text: Descubre Tenerife
          - heading "Lugares" [level=1] [ref=e24]
          - paragraph [ref=e25]: Explora los rincones que hacen única a la isla.
        - generic [ref=e28]: 🗺 Rincones únicos de la isla
        - generic [ref=e29]:
          - generic [ref=e30]:
            - textbox "Busca playas, parques, museos..." [ref=e31]
            - button "Buscar" [ref=e32] [cursor=pointer]
            - button "Filtros" [expanded] [active] [ref=e33] [cursor=pointer]
          - generic [ref=e39]:
            - generic [ref=e40]:
              - generic [ref=e41]:
                - generic [ref=e42]: Zona de la isla
                - group "Filtrar por zona" [ref=e43]:
                  - button "Toda la isla" [pressed] [ref=e44] [cursor=pointer]
                  - button "Norte" [ref=e45] [cursor=pointer]
                  - button "Sur" [ref=e46] [cursor=pointer]
                  - button "Anaga" [ref=e47] [cursor=pointer]
                  - button "Teide" [ref=e48] [cursor=pointer]
                  - button "Oeste" [ref=e49] [cursor=pointer]
              - generic [ref=e50]:
                - generic [ref=e51]: Presupuesto
                - group "Filtrar por presupuesto" [ref=e52]:
                  - button "Cualquiera" [pressed] [ref=e53] [cursor=pointer]
                  - button "€ Económico" [ref=e54] [cursor=pointer]
                  - button "€€ Medio" [ref=e55] [cursor=pointer]
                  - button "€€€ Alto" [ref=e56] [cursor=pointer]
              - generic [ref=e57]:
                - generic [ref=e58]: Accesibilidad
                - group "Filtrar por accesibilidad" [ref=e59]:
                  - button "Cualquiera" [pressed] [ref=e60] [cursor=pointer]
                  - button "♿ Alta" [ref=e61] [cursor=pointer]
                  - button "Media" [ref=e62] [cursor=pointer]
                  - button "Terreno exigente" [ref=e63] [cursor=pointer]
            - generic [ref=e66]:
              - generic [ref=e67]: Ordenar por
              - button "Ordenar lugares por" [ref=e69] [cursor=pointer]:
                - generic [ref=e70]: Destacados (Por defecto)
        - paragraph [ref=e74]: 1 lugar encontrado
        - list [ref=e75]:
          - listitem [ref=e76]:
            - generic [ref=e78]: "01"
            - button "Guardar «Reserva del Pinar» para después" [ref=e79] [cursor=pointer]
            - generic [ref=e82]: Joya local
            - generic [ref=e83]:
              - generic [ref=e84]: Naturaleza
              - heading "Reserva del Pinar" [level=2] [ref=e86]
              - paragraph [ref=e87]: Bosque y senderos.
              - generic [ref=e88]:
                - paragraph [ref=e89]:
                  - generic [aria-hidden] [ref=e90]: ☆
                  - text: Sin reseñas todavía
                - link "Ver detalles" [ref=e91] [cursor=pointer]:
                  - /url: /lugares/1
                  - text: Ver detalles
                  - generic [aria-hidden] [ref=e92]: →
    - contentinfo [ref=e93]:
      - generic [ref=e94]:
        - generic [ref=e95]:
          - paragraph [ref=e96]:
            - text: Tenerife,
            - emphasis [ref=e97]: como alguien de aquí.
          - link "Generar mi ruta" [ref=e98] [cursor=pointer]:
            - /url: /rutas/nueva
            - text: Generar mi ruta
            - generic [aria-hidden] [ref=e99]: →
        - navigation "Enlaces del pie de página" [ref=e100]:
          - generic [ref=e101]:
            - paragraph [ref=e102]: Explora
            - link "Lugares" [ref=e103] [cursor=pointer]:
              - /url: /lugares
            - link "Eventos" [ref=e104] [cursor=pointer]:
              - /url: /eventos
            - link "Mis rutas" [ref=e105] [cursor=pointer]:
              - /url: /rutas
          - generic [ref=e106]:
            - paragraph [ref=e107]: Proyecto
            - link "Acerca de" [ref=e108] [cursor=pointer]:
              - /url: /about
            - link "Mi perfil" [ref=e109] [cursor=pointer]:
              - /url: /profile
      - generic [ref=e110]:
        - generic [ref=e111]: TenerifeLocal
        - generic [ref=e114]: Sistemas y Tecnologías Web 2026/2027 · Equipo 14
  - generic [ref=e115]:
    - generic "Toggle devtools panel" [ref=e116] [cursor=pointer]
    - generic "Toggle Component Inspector" [ref=e122] [cursor=pointer]
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test'
  2  | 
  3  | test('busca lugares desde la página de Lugares', async ({ page }) => {
  4  |   await page.route('**/api/lugares**', route =>
  5  |     route.fulfill({
  6  |       status: 200,
  7  |       contentType: 'application/json',
  8  |       body: JSON.stringify([
  9  |         {
  10 |           _id: '1',
  11 |           nombre: 'Parque Rural de Anaga',
  12 |           descripcion: 'Senderos y naturaleza.',
  13 |           etiquetaVisual: 'rojo',
  14 |           categorias: ['Naturaleza'],
  15 |         },
  16 |       ]),
  17 |     }),
  18 |   )
  19 | 
  20 |   await page.goto('/lugares')
  21 |   await expect(page.getByRole('heading', { name: 'Lugares' })).toBeVisible()
  22 |   await expect(page.getByRole('heading', { name: 'Parque Rural de Anaga' })).toBeVisible()
  23 | 
  24 |   await page.getByPlaceholder('Busca playas, parques, museos...').fill('Anaga')
  25 |   await page.getByRole('button', { name: 'Buscar' }).click()
  26 | 
  27 |   await expect(page.getByRole('heading', { name: 'Parque Rural de Anaga' })).toBeVisible()
  28 | })
  29 | 
  30 | test('muestra el estado vacío y permite limpiar una búsqueda sin resultados', async ({ page }) => {
  31 |   await page.route('**/api/lugares**', (route) =>
  32 |     route.fulfill({
  33 |       status: 200,
  34 |       contentType: 'application/json',
  35 |       body: '[]',
  36 |     }),
  37 |   )
  38 | 
  39 |   await page.goto('/lugares')
  40 |   await page
  41 |     .getByPlaceholder('Busca playas, parques, museos...')
  42 |     .fill('Sitio que no existe')
  43 |   await page.getByRole('button', { name: 'Buscar' }).click()
  44 | 
  45 |   await expect(page.getByText('No se encontraron lugares con esos filtros.')).toBeVisible()
  46 |   await page.getByRole('button', { name: 'Ver todos los lugares' }).click()
  47 |   await expect(page.getByPlaceholder('Busca playas, parques, museos...')).toHaveValue('')
  48 | })
  49 | 
  50 | test('envía el filtro de valoración y el botón de limpiar restablece los filtros', async ({ page }) => {
  51 |   let parametros: URLSearchParams | null = null
  52 |   await page.route('**/api/lugares**', async (route) => {
  53 |     parametros = new URL(route.request().url()).searchParams
  54 |     await route.fulfill({
  55 |       status: 200,
  56 |       contentType: 'application/json',
  57 |       body: JSON.stringify([
  58 |         {
  59 |           _id: '1',
  60 |           nombre: 'Reserva del Pinar',
  61 |           descripcion: 'Bosque y senderos.',
  62 |           etiquetaVisual: 'turquesa',
  63 |           categorias: ['Naturaleza'],
  64 |         },
  65 |       ]),
  66 |     })
  67 |   })
  68 | 
  69 |   await page.goto('/lugares')
  70 |   await page.getByRole('button', { name: /Filtros/ }).click()
> 71 |   await page.getByLabel('Ordenar por:').selectOption('valoracion')
     |                                         ^ Error: locator.selectOption: Test timeout of 30000ms exceeded.
  72 | 
  73 |   await expect(page.getByRole('heading', { name: 'Reserva del Pinar' })).toBeVisible()
  74 |   expect(parametros?.get('orden')).toBe('valoracion')
  75 | 
  76 |   await page.getByRole('button', { name: /Limpiar filtros/ }).click()
  77 |   await expect(page.getByLabel('Ordenar por:')).toHaveValue('')
  78 |   await expect.poll(() => parametros?.get('orden')).toBeNull()
  79 | })
```