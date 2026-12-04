# Contrato: historial del usuario (SCRUM-127)

El perfil (`src/components/HistorialUsuario.vue`, store `src/stores/historial.ts`) consume dos
endpoints que **todavía no existen en el backend**. Mientras respondan `404`, el frontend usa un
respaldo con datos públicos y muestra un aviso de historial parcial.

Ambos endpoints requieren `Authorization: Bearer <token>` y devuelven solo datos del usuario
autenticado (`req.usuario.id`), nunca de otro.

## `GET /api/usuarios/me/resenas`

Reseñas escritas por el usuario, de cualquier lugar o evento (incluidos los que ya no estén
publicados).

```jsonc
[
  {
    "_id": "…",
    "tipoReferencia": "Lugar",          // "Lugar" | "Evento"
    "referenciaId": "…",                // id del lugar o evento
    "referencia": { "_id": "…", "nombre": "Teide" }, // opcional; para eventos vale "titulo"
    "puntuacion": 5,                    // 1–5
    "comentario": "…",
    "createdAt": "2026-03-10T10:00:00.000Z"
  }
]
```

## `GET /api/usuarios/me/propuestas`

Lugares y eventos con `creadoPor` igual al usuario, **en cualquier estado**.

```jsonc
{
  "lugares": [
    {
      "_id": "…", "nombre": "…",
      "estado": "pendiente",            // "pendiente" | "aprobado" | "rechazado"
      "createdAt": "…", "zona": "Norte", "categorias": ["Playa"]
    }
  ],
  "eventos": [
    {
      "_id": "…", "titulo": "…",
      "estado": "aprobado",
      "createdAt": "…", "fechaInicio": "…", "tipo": "festividad"
    }
  ]
}
```

## Comportamiento del respaldo (mientras el endpoint responda 404)

| Historial  | Cómo se obtiene                                                        | Limitación                                   |
| ---------- | ---------------------------------------------------------------------- | -------------------------------------------- |
| Reseñas    | `GET /lugares` y `/eventos`, y `GET /resenas/:tipo/:id` de cada ficha (máx. 6 en paralelo), filtrando por usuario | Una petición por ficha; no ve reseñas de fichas no publicadas |
| Propuestas | `GET /lugares` y `/eventos` filtrados por `creadoPor`                  | Solo aparecen las **aprobadas**              |

Cualquier otro error (401, 500…) se muestra tal cual y **no** activa el respaldo. Cuando el
backend implemente estos endpoints no hace falta tocar el frontend: el aviso de historial
parcial desaparece solo.
