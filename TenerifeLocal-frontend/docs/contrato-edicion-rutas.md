# Contrato: edición del itinerario de una ruta (SCRUM-126)

El backend solo ofrece `POST /rutas/generar`, `GET /rutas`, `GET /rutas/:id` y
`DELETE /rutas/:id`: **no se puede actualizar una ruta**. El frontend ya está preparado para el
endpoint propuesto y, mientras no exista, guarda las ediciones en el navegador.

## Comportamiento actual del frontend (`src/stores/rutas.ts`)

1. `guardarItinerario(id, dias)` envía `PATCH /api/rutas/:id` con `{ dias }`.
2. Si responde **404, 405 o 501**, se considera que el endpoint no existe: se guarda en
   `localStorage` con la clave `tenerifelocal:rutas-editadas:v1:<idRuta>` y no se vuelve a
   intentar el `PATCH` durante la sesión.
3. Cualquier otro error (403, 500, red…) **no guarda nada** y la vista muestra el mensaje.
4. Al cargar una ruta (`GET /rutas/:id` o `GET /rutas`) se aplica la copia local si existe; la
   vista avisa de que hay cambios locales y permite "Restaurar original".
5. Al borrar la ruta se elimina también su copia local.

Las operaciones de edición son funciones puras en `src/utils/edicionRuta.ts`: reordenar
(recalcula horas conservando duración y huecos), mover al final de otro día, quitar y cambiar
el horario (sin solapes y dentro del día).

## Endpoint propuesto

```http
PATCH /api/rutas/:id
Authorization: Bearer <token>
Content-Type: application/json

{ "dias": DiaRuta[] }
```

- Solo el dueño de la ruta (403 si no lo es; 404 si no existe; 400 si el id no es válido).
- Debe validar cada día y actividad igual que el modelo `Ruta` (`horaInicio`/`horaFin` en
  `HH:MM`, `horaFin > horaInicio`, sin solapes, `tipo` en `lugar | evento | comida`) y que los
  `diaNumero`/`fecha` coinciden con los de la ruta (no se pueden crear ni borrar días).
- Responde **200** con la `Ruta` completa actualizada.

Cuando exista, el frontend lo usará automáticamente y borrará la copia local tras el primer
guardado correcto. Para subir ediciones locales antiguas basta con abrir la ruta y hacer
cualquier cambio (o "Deshacer"), que reenvía el itinerario completo.
