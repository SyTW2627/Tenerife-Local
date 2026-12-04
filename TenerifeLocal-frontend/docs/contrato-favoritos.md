# Contrato: favoritos "Guardar para después" (SCRUM-125)

El backend **no tiene todavía endpoints de favoritos**. Mientras tanto, el frontend los guarda en
`localStorage` con el store `src/stores/favoritos.ts`, que es el único punto que sabe dónde se
persisten (las vistas solo usan `esFavorito`, `alternar`, `quitar`, `restaurar` y `sincronizar`).

## Persistencia local actual

| Situación  | Clave de `localStorage`                        |
| ---------- | ---------------------------------------------- |
| Con sesión | `tenerifelocal:favoritos:v1:<idUsuario>`       |
| Sin sesión | `tenerifelocal:favoritos:v1:invitado`          |

- Al iniciar sesión, los guardados de invitado se **fusionan** con los de la cuenta (sin
  duplicados) y se borra la clave de invitado.
- Al cerrar sesión se pasa a la lista de invitado; otro usuario en el mismo navegador no ve
  los guardados del anterior.
- Si `localStorage` no está disponible (modo privado, cuota llena), los favoritos funcionan en
  memoria durante la sesión y la vista "Guardados" avisa.
- Cada favorito guarda una foto mínima (título, imagen, fechas, zona…) para pintar la lista al
  instante; al abrir "Guardados" se refresca con `GET /lugares` y `GET /eventos` y se marcan
  como "Ya no está disponible" los que hayan desaparecido del catálogo.

## Endpoints propuestos para el backend

Todos con `Authorization: Bearer <token>`, solo sobre el usuario autenticado.

```http
GET    /api/usuarios/me/favoritos               → Favorito[]
PUT    /api/usuarios/me/favoritos/:tipo/:id      → 204   (idempotente; tipo = lugar | evento)
DELETE /api/usuarios/me/favoritos/:tipo/:id      → 204   (idempotente)
POST   /api/usuarios/me/favoritos/importar       → Favorito[]  body: { favoritos: [{ tipo, id, guardadoEn }] }
```

`importar` permite subir de una vez lo guardado como invitado o en `localStorage` la primera
vez que el usuario inicia sesión con el backend ya disponible.

```jsonc
// Favorito
{
  "tipo": "lugar",                      // "lugar" | "evento"
  "id": "…",
  "guardadoEn": "2026-12-04T10:00:00.000Z",
  // Datos del elemento poblados para no necesitar otra petición:
  "titulo": "Teide",                    // nombre del lugar o título del evento
  "imagen": "https://…",
  "etiquetaVisual": "rojo",
  "zona": "Teide",
  "categorias": ["Montaña"],
  "tipoEvento": "festividad",
  "fechaInicio": "…", "fechaFin": "…",
  "lugarNombre": "Santa Cruz",
  "noDisponible": false                 // true si el elemento ya no está aprobado/publicado
}
```

Para migrar, basta con sustituir las funciones de lectura/escritura del store por estas
llamadas: la interfaz pública del store y las vistas no cambian.
