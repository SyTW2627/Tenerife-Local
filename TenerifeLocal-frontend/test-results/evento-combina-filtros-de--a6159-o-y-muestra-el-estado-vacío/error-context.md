# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: evento.spec.ts >> combina filtros de periodo y tipo y muestra el estado vacío
- Location: e2e/evento.spec.ts:114:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.selectOption: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByLabel('Cuándo:')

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
            - generic [aria-hidden] [ref=e23]: Agenda
            - text: Descubre Tenerife
          - heading "Eventos" [level=1] [ref=e24]
          - paragraph [ref=e25]: Encuentra festividades, actividades culturales y eventos locales.
        - generic [ref=e28]: 📅 Agenda cultural de Tenerife
        - generic [ref=e29]:
          - generic [ref=e30]:
            - textbox "Busca eventos locales" [ref=e31]
            - button "Buscar" [ref=e32] [cursor=pointer]
            - button "Filtros" [expanded] [active] [ref=e33] [cursor=pointer]
          - generic [ref=e39]:
            - generic [ref=e40]:
              - generic [ref=e41]:
                - generic [ref=e42]: Cuándo
                - group "Filtrar por periodo" [ref=e43]:
                  - button "Todos" [pressed] [ref=e44] [cursor=pointer]
                  - button "Próximos" [ref=e45] [cursor=pointer]
                  - button "Pasados" [ref=e46] [cursor=pointer]
              - generic [ref=e47]:
                - generic [ref=e48]: Tipo de evento
                - group "Filtrar por tipo de evento" [ref=e49]:
                  - button "Todos los tipos" [pressed] [ref=e50] [cursor=pointer]
                  - button "Festividad" [ref=e51] [cursor=pointer]
                  - button "Actividad cultural" [ref=e52] [cursor=pointer]
                  - button "Evento local" [ref=e53] [cursor=pointer]
                  - button "Evento deportivo" [ref=e54] [cursor=pointer]
                  - button "Gastronomía" [ref=e55] [cursor=pointer]
            - generic [ref=e58]:
              - generic [ref=e59]: Ordenar por
              - button "Ordenar eventos por" [ref=e61] [cursor=pointer]:
                - generic [ref=e62]: Fecha (Por defecto)
        - paragraph [ref=e66]: 1 evento encontrado
        - list [ref=e67]:
          - listitem [ref=e68]:
            - generic [ref=e70]:
              - generic [ref=e71]: "20"
              - generic [ref=e72]: dic 2026
            - button "Guardar «Fiesta gastronómica» para después" [ref=e73] [cursor=pointer]
            - generic [ref=e76]: gastronomía
            - generic [ref=e78]:
              - heading [level=2] [ref=e79]:
                - link "Fiesta gastronómica" [ref=e80] [cursor=pointer]:
                  - /url: /eventos/evento-gastronomia
              - generic [ref=e81]:
                - generic [ref=e82]:
                  - term [ref=e83]: Fecha
                  - definition [ref=e84]: 20 dic 2026
                - generic [ref=e85]:
                  - term [ref=e86]: Lugar
                  - definition [ref=e87]: —
              - generic [ref=e88]:
                - paragraph [ref=e89]:
                  - generic [aria-hidden] [ref=e90]: ☆
                  - text: Sin reseñas todavía
                - link "Ver detalles del evento" [ref=e91] [cursor=pointer]:
                  - /url: /eventos/evento-gastronomia
                  - text: Ver detalles del evento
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
  42  |     const detalle = url.pathname.match(/\/api\/eventos\/([^/]+)(\/similares)?$/)
  43  |     if (detalle && detalle[1] !== 'recomendados') {
  44  |       const evento = eventos.find((e) => e._id === detalle[1])
  45  |       await route.fulfill({
  46  |         status: evento ? 200 : 404,
  47  |         contentType: 'application/json',
  48  |         body: JSON.stringify(detalle[2] ? [] : (evento ?? { message: 'No encontrado' })),
  49  |       })
  50  |       return
  51  |     }
  52  | 
  53  |     const texto = url.searchParams.get('texto')?.trim() ?? ''
  54  |     if (texto) busquedaRealizada = texto
  55  | 
  56  |     const resultados = texto
  57  |       ? eventos.filter((evento) => evento.titulo.toLowerCase().includes(texto.toLowerCase()))
  58  |       : eventos
  59  | 
  60  |     await route.fulfill({
  61  |       status: 200,
  62  |       contentType: 'application/json',
  63  |       body: JSON.stringify(resultados),
  64  |     })
  65  |   })
  66  |   await page.route('**/api/resenas/Evento/evento-jazz', (route) =>
  67  |     route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  68  |   )
  69  | 
  70  |   let datosResena: unknown
  71  |   await page.route('**/api/resenas', async (route) => {
  72  |     datosResena = route.request().postDataJSON()
  73  |     await route.fulfill({
  74  |       status: 201,
  75  |       contentType: 'application/json',
  76  |       body: JSON.stringify({
  77  |         _id: 'resena-evento-1',
  78  |         puntuacion: 4,
  79  |         comentario: 'Una noche de música increíble.',
  80  |         usuario: { nombre: usuario.nombre },
  81  |       }),
  82  |     })
  83  |   })
  84  | 
  85  |   await page.goto('/eventos')
  86  |   await expect(page.getByRole('heading', { name: 'Eventos' })).toBeVisible()
  87  |   await page.getByPlaceholder('Busca eventos locales').fill('Jazz')
  88  |   await page.getByRole('button', { name: 'Buscar' }).click()
  89  | 
  90  |   await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
  91  |   await expect(page.getByRole('heading', { name: 'Feria de Gastronomía Canaria' })).toHaveCount(0)
  92  |   expect(busquedaRealizada).toBe('Jazz')
  93  | 
  94  |   // El listado ya no incluye el formulario de reseñas: se publica desde el detalle
  95  |   await expect(page.getByLabel('Tu comentario')).toHaveCount(0)
  96  |   await page.getByRole('link', { name: 'Ver detalles del evento' }).click()
  97  |   await expect(page).toHaveURL(/\/eventos\/evento-jazz$/)
  98  |   await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
  99  | 
  100 |   await page.getByRole('button', { name: '4 estrellas' }).click()
  101 |   await page.getByLabel('Tu comentario').fill('Una noche de música increíble.')
  102 |   await page.getByRole('button', { name: 'Publicar reseña' }).click()
  103 | 
  104 |   await expect(page.getByText('Una noche de música increíble.')).toBeVisible()
  105 |   expect(datosResena).toEqual({
  106 |     usuario: usuario.id,
  107 |     referenciaId: 'evento-jazz',
  108 |     tipoReferencia: 'Evento',
  109 |     puntuacion: 4,
  110 |     comentario: 'Una noche de música increíble.',
  111 |   })
  112 | });
  113 | 
  114 | test('combina filtros de periodo y tipo y muestra el estado vacío', async ({ page }) => {
  115 |   let parametros: URLSearchParams | null = null
  116 |   await page.route('**/api/eventos**', async (route) => {
  117 |     parametros = new URL(route.request().url()).searchParams
  118 |     const periodo = parametros.get('periodo')
  119 |     const tipo = parametros.get('tipo')
  120 | 
  121 |     await route.fulfill({
  122 |       status: 200,
  123 |       contentType: 'application/json',
  124 |       body:
  125 |         periodo === 'pasados' && tipo === 'gastronomía'
  126 |           ? '[]'
  127 |           : JSON.stringify([
  128 |               {
  129 |                 _id: 'evento-gastronomia',
  130 |                 titulo: 'Fiesta gastronómica',
  131 |                 tipo: 'gastronomía',
  132 |                 fechaInicio: '2026-12-20T00:00:00.000Z',
  133 |                 fechaFin: '2026-12-20T00:00:00.000Z',
  134 |                 lugarReferencia: null,
  135 |               },
  136 |             ]),
  137 |     })
  138 |   })
  139 | 
  140 |   await page.goto('/eventos')
  141 |   await page.getByRole('button', { name: /Filtros/ }).click()
> 142 |   await page.getByLabel('Cuándo:').selectOption('pasados')
      |                                    ^ Error: locator.selectOption: Test timeout of 30000ms exceeded.
  143 |   await page.getByLabel('Tipo:').selectOption('gastronomía')
  144 | 
  145 |   await expect(page.getByText('No se encontraron eventos con esos filtros.')).toBeVisible()
  146 |   expect(parametros?.get('periodo')).toBe('pasados')
  147 |   expect(parametros?.get('tipo')).toBe('gastronomía')
  148 | 
  149 |   await page.getByRole('button', { name: /Limpiar filtros/ }).click()
  150 |   await expect(page.getByRole('heading', { name: 'Fiesta gastronómica' })).toBeVisible()
  151 | })
  152 | 
  153 | test('guarda un evento desde su ficha y conserva el estado en Guardados', async ({ page }) => {
  154 |   const evento = {
  155 |     _id: 'evento-jazz',
  156 |     titulo: 'Festival de Jazz de Tenerife',
  157 |     descripcion: 'Música en directo junto al océano.',
  158 |     tipo: 'actividad cultural',
  159 |     fechaInicio: '2026-12-10T00:00:00.000Z',
  160 |     fechaFin: '2026-12-12T00:00:00.000Z',
  161 |     lugarReferencia: { _id: 'lugar-1', nombre: 'Auditorio de Tenerife' },
  162 |   }
  163 | 
  164 |   await page.route('**/api/resenas/Evento/evento-jazz', (route) =>
  165 |     route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  166 |   )
  167 |   await page.route('**/api/lugares**', (route) =>
  168 |     route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  169 |   )
  170 |   await page.route('**/api/eventos**', async (route) => {
  171 |     const url = new URL(route.request().url())
  172 |     if (url.pathname.endsWith('/api/eventos/evento-jazz/similares')) {
  173 |       await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
  174 |       return
  175 |     }
  176 |     if (url.pathname.endsWith('/api/eventos/evento-jazz')) {
  177 |       await route.fulfill({
  178 |         status: 200,
  179 |         contentType: 'application/json',
  180 |         body: JSON.stringify(evento),
  181 |       })
  182 |       return
  183 |     }
  184 |     await route.fulfill({
  185 |       status: 200,
  186 |       contentType: 'application/json',
  187 |       body: JSON.stringify([evento]),
  188 |     })
  189 |   })
  190 | 
  191 |   await page.goto('/eventos/evento-jazz')
  192 |   await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
  193 |   await page.getByRole('button', { name: 'Guardar para después' }).click()
  194 |   await expect(page.getByRole('button', { name: 'Guardado' })).toBeVisible()
  195 | 
  196 |   await page.goto('/guardados')
  197 |   await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
  198 |   await page.getByRole('button', { name: /^Eventos/ }).click()
  199 |   await expect(page.getByRole('heading', { name: 'Festival de Jazz de Tenerife' })).toBeVisible()
  200 | })
```