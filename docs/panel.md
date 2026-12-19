# Panel de Abril (`/panel`, Fase 2)

Desde el panel, Abril maneja la novela sin depender de Enzo: entregas, capítulos, comentarios, estadísticas y la portada. Está **pensado para el celular**: lo va a usar sola en febrero y marzo. Endpoints y seguridad en `docs/backend.md`.

## Principios

- **Celular primero:** todo se puede hacer desde 360px de ancho, con un dedo. Objetivos táctiles de 44px, nada que dependa del hover, formularios de una columna.
- **Misma estética que el sitio** (`docs/diseno.md`): EB Garamond, los tokens de color, filetes, sin sombras ni bordes redondeados. Más denso que el sitio, pero sin decoración.
- **Nada se pierde:** el editor guarda solo, y lo publicado tiene historial para volver atrás.
- **Lo que tiene consecuencias se confirma:** borrar, publicar, pausar y reordenar piden confirmación, con una frase que dice qué va a pasar ("El capítulo 4 va a quedar visible para todos").
- **En castellano rioplatense y sin palabras técnicas** ("publicado", "borrador", "programado para el 15 de febrero a las 20:00"; nunca "deploy", "status" ni "UTC").
- Las fechas y horas se cargan y se ven **en hora de Argentina**.

## Acceso

- Ruta **`/panel`**, **sin links desde el sitio**. Las páginas del panel llevan `<meta name="robots" content="noindex">`.
- Formulario de **mail y contraseña**. Una sola cuenta, la de Abril, creada con `scripts/crear-cuenta.mjs` (lo corre Enzo).
- Sesión con cookie de 7 días (ver `docs/backend.md`). Al vencer, el panel vuelve al formulario sin perder lo que había en el editor (el autoguardado ya lo guardó).
- Después de 5 intentos fallidos, la cuenta se bloquea 15 minutos y el formulario lo dice.
- **Cambiar la contraseña** desde el panel: actual, nueva (mínimo 10 caracteres) y repetir la nueva.
- **Salir**, en el menú.

## Navegación

Una barra arriba con el nombre del sitio y un menú: **Entregas**, **Comentarios** (con la cantidad de pendientes), **Estadísticas**, **Portada** y **Cuenta**. En el celular, el menú se abre con un botón.

| Ruta | Pantalla |
|---|---|
| `/panel` | Entrar (o, con sesión, va a Entregas) |
| `/panel/entregas` | Entregas |
| `/panel/entregas/:id` | Una entrega y sus capítulos |
| `/panel/capitulos/:id` | Editor de un capítulo |
| `/panel/comentarios` | Comentarios |
| `/panel/estadisticas` | Estadísticas |
| `/panel/portada` | Textos de la portada y lugares |
| `/panel/cuenta` | Cambiar la contraseña y salir |

Todas, salvo `/panel`, exigen sesión: sin sesión, llevan al formulario y después vuelven a donde iban.

## Entregas (`/panel/entregas`)

- Lista de las entregas, por número: número romano, título (o "Sin título"), **estado** con su fecha si está programada, y cuántos capítulos tiene publicados de cuántos.
- **Crear** una entrega: pide el número (sugiere el siguiente) y nace en `borrador`. Así nacen las entregas nuevas desde la II en adelante: no se cargan en el código (decisión de Abril, 17/12/2026).
- Tocar una entrega abre su pantalla.

## Una entrega (`/panel/entregas/:id`)

- **Editar** sus datos: número, título, fecha que se muestra, mes previsto, rango, lectura (sugiere la cuenta de palabras a 230 por minuto), las dos líneas del cierre y el colofón.
- **Estado:** cuatro opciones (borrador, programado, publicado y pausado). "Programado" pide fecha y hora.
- **Borrar:** solo si ninguno de sus capítulos está publicado, programado o pausado, ni se publicó alguna vez (los borradores que nunca salieron se borran con ella).
- **Capítulos** de la entrega, en orden: número, título del borrador, estado (con fecha si está programado) y sus estadísticas (👁 📖 ♥).
  - **Crear** un capítulo (nace en `borrador`, con el número siguiente).
  - **Ordenar:** con botones de subir y bajar (no arrastrar: en el celular es frágil). Si cambia el número de un capítulo publicado, avisa que cambia su dirección.
  - Tocar un capítulo abre el editor.

## Editor de un capítulo (`/panel/capitulos/:id`)

- **Título** (opcional) y **texto**, en un área grande con la fuente del sitio. Abril puede **poner, cambiar o sacar** el título de cualquier capítulo, también de uno publicado (vacío = sin título, como hoy los capítulos 1 y 3). En uno publicado, el cambio sigue el camino del texto: borrador y "Publicar cambios".
- **Formato, el de hoy:** dos botones, **Cursiva** (envuelve lo seleccionado en `*…*`) y **Separador de escena** (inserta `***` en su propia línea, con una línea en blanco antes y después). Nada más: ni negrita, ni títulos, ni links. Lo que se guarda es el mismo Markdown de `docs/contenido.md`.
- **Autoguardado:** guarda el borrador 2 segundos después de que Abril deja de escribir, y al salir de la pantalla. Una línea discreta dice "Guardado a las 20:14" o "Guardando…"; si no hay conexión, "Sin conexión: no se guardó" y reintenta.
- **Estado del capítulo:** las mismas cuatro opciones que la entrega.
- **Si el capítulo ya está publicado**, lo que escribe va al **borrador de cambios**: el lector sigue viendo la versión publicada hasta que Abril toca **"Publicar cambios"**, en el momento o en una fecha. La pantalla dice claramente "Estás editando cambios que todavía no se ven".
- **Historial de versiones:** la lista de versiones guardadas (fecha, hora, cantidad de palabras y por qué se guardó). Se puede ver cada una y **volver a esa versión** (va al borrador, sin publicarla).
- **Vista previa:** muestra el capítulo como lo ve un lector (los mismos componentes del sitio), con el borrador.
- **Borrar:** pide confirmación; uno publicado o programado hay que pausarlo antes, y uno que ya salió y tiene comentarios no se borra (para no perder lo que escribieron los lectores).

## Comentarios (`/panel/comentarios`)

Tres pestañas: **Pendientes**, **Aprobados** y **Rechazados**. Cada comentario muestra el nombre, el texto, la fecha y el capítulo. Acciones: **Aprobar**, **Rechazar** y, en los aprobados, **Destacar** (para la portada). Detalle en `docs/comentarios.md`.

## Estadísticas (`/panel/estadisticas`)

- **Resumen** con los totales de todo el sitio: visitas (portada y capítulos, por separado y juntas), lecturas y likes.
- **Por capítulo**, al lado de cada uno: 👁 visitas, 📖 lecturas, ♥ likes y **hasta dónde leyeron** (cuántos llegaron al 25, 50, 75 y 100 %).
- Sin gráficos en la Fase 2: números claros, en una lista que se lee en el celular. Qué cuenta cada número, en una línea de ayuda debajo (por ejemplo, "Lectura: se quedó al menos 30 segundos y bajó por el texto"). Detalle en `docs/estadisticas.md`.

## Portada (`/panel/portada`)

- **Textos de la portada** que son de Abril: línea superior, frase, los dos párrafos del concepto, título y párrafo de la caja de Instagram, la línea de introducción y la que cierra "Dónde salió a la calle" y el pie.
- **"Dónde salió a la calle":** la lista de lugares (lugar, detalle opcional y fecha). Agregar, editar, borrar y ordenar con subir y bajar.
- Los cambios de la portada se ven al guardar (sin borrador de cambios).

## Cómo se arma

- Es parte de la misma SPA: rutas `/panel/*` en `src/App.jsx`, código en `src/panel/` (páginas, componentes y su cliente de la API). El código del panel se carga aparte (`lazy`), para que el lector no lo descargue.
- Habla solo con `/api/panel/*`, con `credentials: "same-origin"`.
- La regla de `_redirects` de la SPA ya cubre `/panel`: no hace falta otra.
