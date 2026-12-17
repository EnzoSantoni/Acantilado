# Páginas de una entrega (`/entrega/:n` y `/entrega/:n/capitulo/:c`)

Una entrega tiene dos clases de página: la **portada de la entrega** (`/entrega/:n`), con la portadilla y el índice, y una **página por capítulo** (`/entrega/:n/capitulo/:c`). El texto de cada capítulo se lee en su propia página, no en un solo scroll.

Contenedor de las dos: ancho máximo 620px, padding 72px 24px. Textos exactos en `docs/contenido.md`.

Redirecciones:

- Si `n` no existe o la entrega no está publicada, las dos páginas redirigen a `/`.
- Si `c` no es un capítulo de esa entrega, la página de capítulo redirige a `/entrega/:n`.
- La ruta de capítulo **no puede empezar con `/capitulo/`**: esa es la ruta de los QR viejos, que redirige a la portada (ver `docs/arquitectura.md`).

Al pasar de una página a otra, la vista arranca arriba de todo.

## Común a las dos páginas: barra superior

**Barra superior fina**, de ancho completo, con filete abajo y padding 18px 24px. Adentro, alineado al contenedor de 620px:

- izquierda: link `← Acantilado` (16px) a `/`;
- derecha: `Entrega I`, en versalitas con letter-spacing 0.2em.

## Portada de la entrega (`/entrega/:n`)

De arriba abajo:

1. **La barra superior.**
2. **Portadilla**, centrada, 14px entre líneas y 44px de aire abajo:
   - número romano 52px, #8A4F14;
   - título de la entrega (el único `<h1>`): 38px, interlineado 1.2, peso 500;
   - `Publicada el 19 de diciembre de 2026`: 15px, letter-spacing 0.14em, mayúsculas, #6B625A.
3. **Índice de los capítulos de esta entrega**, entre dos filetes, con padding 24px arriba y abajo:
   - rótulo `En esta entrega`, en versalitas con letter-spacing 0.2em;
   - un ítem por capítulo, 19px, que es un link (`Link` del router) a la página del capítulo (`/entrega/1/capitulo/1`, `/entrega/1/capitulo/2`…): `Capítulo N` en una columna fija de 100px, color #8A4F14, y al lado el título si tiene.

Esta página **no** muestra el texto de los capítulos, ni el fin de la entrega, ni el colofón.

Título de la pestaña: `Entrega I · Acantilado`.

## Página de un capítulo (`/entrega/:n/capitulo/:c`)

De arriba abajo:

1. **La barra superior.**
2. **La apertura del capítulo**:
   - 72px de aire antes del número; número 44px, centrado, #8A4F14 (es el `<h1>` de esta página, el único);
   - debajo, el título si tiene: 15px, letter-spacing 0.14em, mayúsculas, #6B625A;
   - 48px de aire antes del texto.
3. **El texto**: 20px, interlineado 1.75, color #231E1A, 22px entre párrafos.
   - **Separador de escena:** `✧` centrado, #8A4F14, letter-spacing 0.5em.
4. **Al pie**, después de 96px de aire tras el texto (como en el boceto), según el capítulo:
   - **Si no es el último de la entrega:** un filete, 72px de aire y el link `Continúa en el capítulo N →` (N es el siguiente) a su página, centrado, 17px, con 96px de aire abajo (como en `docs/boceto/Lectura.dc.html`).
   - **Si es el último:** en lugar de ese link, el fin de la entrega y el colofón:
     - **Fin de la entrega**, con filete arriba:
       - rótulo `Fin de la entrega I`: 15px, letter-spacing 0.14em, mayúsculas, #6B625A;
       - primera línea: 22px, interlineado 1.6;
       - segunda línea: 19px, interlineado 1.7, #2B2520;
       - el botón de Instagram;
       - el link `Volver al índice de entregas`, a `/`.
     - **Colofón**, al final de todo, con filete arriba: centrado, 16px, interlineado 1.75, #6B625A. Debajo, el link `Ver todas las noches`, que vuelve a la portada, a la sección "Dónde salió a la calle" (`/#calle`).

Título de la pestaña: `Capítulo N · Entrega I · Acantilado`.

## Notas

- El texto de los capítulos se renderiza desde Markdown (ver `docs/contenido.md`); nunca como HTML crudo.
