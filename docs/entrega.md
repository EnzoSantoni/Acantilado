# Páginas de una entrega (`/entrega/:n` y `/entrega/:n/capitulo/:c`)

Una entrega tiene dos clases de página: la **página de la entrega** (`/entrega/:n`), con la portadilla, el índice y **el primer capítulo completo**, como en `docs/boceto/Lectura.dc.html`; y una **página por cada capítulo siguiente** (`/entrega/:n/capitulo/:c`, del segundo en adelante). Cada capítulo tiene una sola página.

Contenedor de las dos: ancho máximo 620px, padding 72px 24px. Textos exactos en `docs/contenido.md`.

Redirecciones:

- Si `n` no existe o la entrega no está publicada, las dos páginas redirigen a `/`.
- Si `c` no es un capítulo de esa entrega, la página de capítulo redirige a `/entrega/:n`.
- Si `c` es el **primer** capítulo de la entrega (`/entrega/1/capitulo/1`), también redirige a `/entrega/:n`: ese capítulo vive en la página de la entrega.
- La ruta de capítulo **no puede empezar con `/capitulo/`**: esa es la ruta de los QR viejos, que redirige a la portada (ver `docs/arquitectura.md`).

Al pasar de una página a otra, la vista arranca arriba de todo.

## Común a las dos páginas: barra superior

**Barra superior fina**, de ancho completo, con filete abajo y padding 18px 24px. Adentro, alineado al contenedor de 620px:

- izquierda: link `← Acantilado` (16px) a `/`;
- derecha: `Entrega I`, en versalitas con letter-spacing 0.2em.

## Página de la entrega (`/entrega/:n`)

De arriba abajo:

1. **La barra superior.**
2. **Portadilla**, centrada, 14px entre líneas y 44px de aire abajo:
   - número romano 52px, #8A4F14;
   - título de la entrega (el único `<h1>`): 38px, interlineado 1.2, peso 500;
   - `Publicada el 19 de diciembre de 2026`: 15px, letter-spacing 0.14em, mayúsculas, #6B625A.
3. **Índice de los capítulos de esta entrega**, entre dos filetes, con padding 24px arriba y abajo:
   - rótulo `En esta entrega`, en versalitas con letter-spacing 0.2em;
   - un ítem por capítulo, 19px: `Capítulo N` en una columna fija de 100px, color #8A4F14, y al lado el título si tiene;
   - el ítem del **primer** capítulo baja hasta él en esta misma página (ancla `#cap1`); los demás son links (`Link` del router) a sus páginas (`/entrega/1/capitulo/2`, `/entrega/1/capitulo/3`…).
4. **El primer capítulo, completo**, en una sección con `id="cap1"`: la apertura, el texto y el pie, con los mismos valores que la página de un capítulo (abajo). La única diferencia: acá el número del capítulo es un `<h2>`, porque el `<h1>` de esta página es el título de la entrega. Al saltar al ancla, el número no puede quedar pegado al borde de arriba (`scroll-margin-top`).
   - Su pie es `Continúa en el capítulo 2 →`, a `/entrega/1/capitulo/2`. Si la entrega tuviera un solo capítulo, su pie sería el fin de la entrega y el colofón.

Título de la pestaña: `Entrega I · Acantilado`.

## Página de un capítulo (`/entrega/:n/capitulo/:c`, del segundo en adelante)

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

## Desde la Fase 2

Todo lo de arriba sigue valiendo; los datos salen de la API (`docs/backend.md`) y se suman los estados, el like y los comentarios.

### Índice de una entrega, según el estado de cada capítulo

- **Publicado:** link normal, como hoy (`Capítulo N` en `acento` y el título si tiene).
- **El resto**, en gris (`secundario`, #6B625A, también `Capítulo N`), **sin link y sin título**: solo `Capítulo N` y, en la columna del título, el estado:
  - programado → `Sale el 15 de febrero` (la fecha de Argentina, sin el año);
  - borrador → `Próximamente`;
  - pausado → `No disponible por ahora`.

### El primer capítulo en la página de la entrega

Si el primer capítulo **no** se puede leer, la página de la entrega muestra solo la barra, la portadilla y el índice, como en las correcciones de la Fase 1, y su ítem del índice queda en gris sin ancla.

### Al final de cada capítulo

Después del texto, en este orden, antes del pie:

1. **El botón de like** (`docs/estadisticas.md`), centrado, con 48px de aire arriba.
2. **Los comentarios aprobados** de ese capítulo, si hay, y **el formulario** (`docs/comentarios.md`), con 72px de aire arriba.
3. **El pie**, como arriba (filete, "Continúa…" o el fin de la entrega y el colofón).

### El pie si el capítulo siguiente no se puede leer

- **"Continúa en el capítulo N →" va solo si el siguiente se puede leer.** Si no, en su lugar va una línea en gris, sin link, con el mismo cuerpo de 17px: `El capítulo N sale el 15 de febrero` si está programado, o `El capítulo N todavía no está publicado` si no.
- **El fin de la entrega y el colofón van solo en el último capítulo de la entrega**, no en el último publicado.

### Redirecciones

Siguen igual. "No existe" y "no se puede leer" son lo mismo: la API devuelve 404 y la página redirige como hoy (entrega → `/`; capítulo → `/entrega/:n`). Mientras carga, la página no muestra nada que después cambie de lugar; si la API falla, un mensaje (`docs/contenido.md`).
