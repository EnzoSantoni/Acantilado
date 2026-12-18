# Comentarios (Fase 2)

Los lectores pueden dejarle un comentario a cada capítulo. No se ve nada hasta que Abril lo aprueba en el panel. Modelo de datos y seguridad general en `docs/backend.md`; pantallas del panel en `docs/panel.md`; textos exactos en `docs/contenido.md`.

## Qué deja el lector

- **Nombre (o seudónimo)** y **comentario**. Nada más: sin cuenta, sin login, sin mail.
- Se guarda también **el capítulo** al que comenta.
- No se guarda la IP (ver "Contra el abuso").

## En la página del capítulo

Al final de cada capítulo, después del texto y del botón de like (ver `docs/estadisticas.md`) y antes del pie ("Continúa…" o el fin de la entrega):

1. **Los comentarios aprobados de ese capítulo**, del más viejo al más nuevo. Si no hay ninguno, esta parte **no aparece**.
2. **El formulario**, siempre.

### Estilo

Con las piezas de `docs/diseno.md`, sin cajas ni bordes redondeados:

- Rótulo de la sección (`Comentarios`) en versalitas, con un filete arriba.
- Cada comentario: el texto **en cursiva**, 19px, interlineado 1.7, color `parrafo`; debajo, el **nombre en versalitas** (13px, letter-spacing 0.22em, `secundario`). Entre comentarios, un filete y 24px de aire de cada lado.
- El texto se muestra como texto plano: los saltos de línea se respetan y nada se interpreta como HTML ni Markdown.

### Formulario

- Campos: `Nombre o seudónimo` (una línea) y `Comentario` (varias líneas). Etiquetas visibles, arriba de cada campo, en versalitas. Campos con borde 1px `filete`, fondo `fondo`, 18px, sin bordes redondeados, alto mínimo 44px.
- Botón `Enviar`, con el estilo de botón de `docs/diseno.md`.
- Un **campo trampa** contra bots (ver abajo), invisible para las personas.
- **Al mandarlo**, el formulario se reemplaza por el aviso de que el comentario va a aparecer cuando Abril lo apruebe. El lector no ve su comentario publicado hasta entonces.
- Si falla, el formulario queda con lo escrito y un mensaje arriba del botón, en `texto`, sin rojo: uno para datos inválidos y uno genérico (textos en `docs/contenido.md`).

## `POST /api/comentarios`

Recibe:

```js
{ capitulo: "<id>", nombre: "…", texto: "…", sitio: "" }  // sitio: el campo trampa
```

Devuelve:

- **202** `{ estado: "pendiente" }`: guardado, espera a Abril.
- **400** `{ error }`: falta algo, se pasa de largo, tiene malas palabras o el capítulo no se puede leer.
- **429** `{ error }`: demasiados comentarios seguidos.

Se guarda como `{ capitulo, nombre, texto, estado: "pendiente", destacado: false, creado }`.

## Contra el abuso

- **Filtro de malas palabras en castellano**, con una lista propia en `netlify/lib/malas-palabras.js`. Compara sin mayúsculas ni tildes y por palabra entera (para no frenar palabras que las contienen). Si el nombre o el comentario tienen una, se rechaza con 400 y el mensaje de `docs/contenido.md`. La lista la revisan Enzo y Abril.
- **Campo trampa:** un campo `sitio` oculto (fuera de la pantalla y con `tabindex="-1"` y `autocomplete="off"`, no con `display:none`). Si llega con algo, la API responde 202 como si nada y no guarda.
- **Límites de largo:** nombre de 1 a 60 caracteres; comentario de 1 a 2.000. Se recortan los espacios de los bordes antes de medir.
- **Límite de cantidad:** como mucho 3 comentarios cada 10 minutos por hash de IP (ver "Seguridad" en `docs/backend.md`), y 50 comentarios pendientes por capítulo: pasado eso, 429 hasta que Abril revise.
- Solo se puede comentar un capítulo que se puede leer.

## En el panel

- **Pendientes**, del más viejo al más nuevo, con el capítulo de cada uno. Acciones: **Aprobar** y **Rechazar**.
- **Aprobados**: se pueden **destacar** (o sacar de destacados) y también rechazar después.
- **Rechazados**: quedan en su lista por si Abril se arrepiente; se pueden aprobar.
- `GET /api/panel/comentarios?estado=pendiente|aprobado|rechazado` devuelve `[{ id, nombre, texto, estado, destacado, creado, capitulo: { numero, entrega } }]` (`entrega` es el número de la entrega).
- `PUT /api/panel/comentarios/:id` recibe `{ estado?, destacado? }`. Solo un comentario aprobado puede estar destacado: rechazarlo lo saca de destacados.

## Destacados en la portada

- Abril marca destacados de cualquier capítulo.
- Van en la portada, en la sección **"Lo que dicen los lectores"**, entre "Las entregas" y "Cómo enterarte de la próxima" (ver `docs/portada.md`).
- Sin destacados, la sección no aparece.
- Muestra como mucho 6, los más recientes primero.
