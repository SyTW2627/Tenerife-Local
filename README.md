# Tenerife Local 
Descubriendo gemas locales
## arquitectura

frontend - Vue.js
backend - Node.js + Express
database - MongoDB

## Integración continua

GitHub Actions ejecuta la CI cada vez que se actualiza `frontend-dev`, `dev` o
`main`, también cuando se integra un pull request en esas ramas. Los trabajos
del frontend y del backend se ejecutan en paralelo:

- **Backend:** instala dependencias con `npm ci` y ejecuta `npm test`.
- **Frontend:** instala dependencias con `npm ci`, ejecuta las pruebas unitarias
  y después `npm run build` para validar los tipos y generar la compilación.
- **E2E:** instala Chromium, inicia el frontend y ejecuta los flujos de Playwright.
  Las llamadas a la API se simulan en las pruebas, así que no requiere el backend
  ni MongoDB.

El resultado aparece en la pestaña **Actions** del repositorio. Para impedir
que se integren cambios si falla la CI, se puede configurar una regla de
protección de ramas en GitHub y exigir los tres trabajos: **Backend tests**,
**Frontend tests and build** y **Frontend E2E tests**.

TRABAJO FINALIZADO
