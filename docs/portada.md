# Portada (`/`)

Contenedor: ancho máximo 720px, padding 72px 24px 96px, 56px entre secciones. Textos exactos en `docs/contenido.md`.

## Estructura, de arriba abajo

1. **Línea superior**, en versalitas: `Novela por entregas · Buenos Aires · 2026`.
2. **Título** `Acantilado` (el único `<h1>`): 92px, interlineado 0.95, peso 500, letter-spacing 0.01em. En pantallas angostas tiene que entrar en una línea: que escale (por ejemplo `clamp(56px, 16vw, 92px)`) y llegue a 92px desde unos 600px de ancho.
3. **Autora**, debajo del título: `Abril Novoa`, 21px, cursiva, #4A423B.
4. **Filete.**
5. **Frase:** `Una novela que se publica por entregas, mientras se escribe.` 24px, interlineado 1.5.
6. **Los dos párrafos del concepto:** 19px, interlineado 1.7, color #2B2520, 18px entre párrafos.
7. **Las entregas.** Título de sección `Las entregas` en versalitas, peso 600. Debajo, el índice:
   - Una fila por entrega, con un filete arriba de cada una y otro abajo de la última. Padding 22px arriba y abajo. Sin cajas ni bordes redondeados.
   - Izquierda: número romano 32px, en una columna de 56px, color #8A4F14.
   - Medio: título 21px; subtítulo 16px, #6B625A, 4px debajo del título.
   - Derecha: fecha 16px, #6B625A.
   - **Publicada:** toda la fila es un link a `/entrega/N`. Título: el de la entrega. Subtítulo: `Capítulos 1 a 3 · 10 minutos de lectura`. Fecha: día y mes, sin el año (`19 de diciembre`).
   - **No publicada:** no es clickeable. Título: el de la entrega o, si no tiene, el rango (`Capítulos 4 a 6`). Subtítulo: `Todavía no publicada`. Derecha: el mes previsto (`Febrero`). Todo en #6B625A, también el número romano.
   - **Sin escribir** (estado `sin-escribir`, hoy no hay ninguna): igual que "no publicada", con el subtítulo `Todavía no escrita`.
8. **Caja "Cómo enterarte de la próxima":** fondo #EFE9DB, borde 1px #CFC6B6, padding 36px 32px. Título 26px, peso 500. Párrafo 18px, interlineado 1.6. **Un solo botón**, al Instagram de la autora. Sin formulario de mail.
9. **Dónde salió a la calle** (con `id="calle"`). Título de sección en versalitas, peso 600. Mismas filas que el índice pero sin número romano, con título 20px y padding 20px: lugar (título), formato (subtítulo) y fecha (derecha). Si un lugar no tiene formato, va solo el lugar. **Entre el título y la lista**, una línea de introducción (texto en `docs/contenido.md`, con *Acantilado* en cursiva): 19px, interlineado 1.7, #2B2520, con 20px debajo (el título conserva sus 12px abajo). Cierra con una línea en prosa: 19px, interlineado 1.7, #2B2520.
10. **Pie:** una línea, 16px, #6B625A, centrada.

## Desde la Fase 2

Todo lo de arriba sigue valiendo; los datos salen de `GET /api/portada` (`docs/backend.md`) y cambia esto:

- **Las entregas, según su estado:**
  - **Publicada:** link normal, como hoy.
  - **Programada:** en gris (`secundario`) y sin link. Título: el de la entrega o el rango. Subtítulo: `Sale el 15 de febrero` (la fecha de Argentina, sin el año). Derecha: el mes de esa fecha.
  - **Las demás (borrador o pausada):** en gris y sin link, como hoy: `Todavía no publicada` y el mes previsto.
  - El estado `sin-escribir` (`Todavía no escrita`) deja de existir: las entregas sin escribir son borradores.
- **"Lo que dicen los lectores"**, una sección nueva **entre "Las entregas" y la caja "Cómo enterarte de la próxima"**, con los comentarios que Abril marcó como destacados (`docs/comentarios.md`). **Sin destacados, la sección no aparece.**
  - Título de sección `Lo que dicen los lectores`, en versalitas, peso 600, como "Las entregas".
  - Cada comentario, con un filete arriba (y otro abajo del último), padding 22px arriba y abajo: el texto **en cursiva**, 19px, interlineado 1.7, color `parrafo`; debajo, el **nombre en versalitas** y, separado por ` · `, `Capítulo N` como link a ese capítulo (en `acento`): a `/entrega/:n/capitulo/:c`, o a `/entrega/:n#cap1` si es el primero de su entrega.
  - Como mucho 6, los más recientes primero.
- **Los textos de Abril** (línea superior, frase, concepto, caja, introducción y cierre de "Dónde salió a la calle" y pie) y la lista de lugares salen de la base: los edita ella desde el panel.
- Se cuenta la visita a la portada (`docs/estadisticas.md`).

## Notas

- Todo sale de `src/contenido/`, nunca escrito a mano en el componente: si mañana se publica la Entrega II, la portada cambia sola.
- Título de la pestaña: `Acantilado — novela por entregas`.
