# Página de una entrega (`/entrega/:n`)

Contenedor: ancho máximo 620px, padding 72px 24px. Si `n` no existe o la entrega no está publicada, redirige a `/`. Textos exactos en `docs/contenido.md`.

## Estructura, de arriba abajo

1. **Barra superior fina**, de ancho completo, con filete abajo y padding 18px 24px. Adentro, alineado al contenedor de 620px:
   - izquierda: link `← Acantilado` (16px) a `/`;
   - derecha: `Entrega I`, en versalitas con letter-spacing 0.2em.
2. **Portadilla**, centrada, 14px entre líneas y 44px de aire abajo:
   - número romano 52px, #8A4F14;
   - título de la entrega (el único `<h1>`): 38px, interlineado 1.2, peso 500;
   - `Publicada el 19 de diciembre de 2026`: 15px, letter-spacing 0.14em, mayúsculas, #6B625A.
3. **Índice de los capítulos de esta entrega**, entre dos filetes, con padding 24px arriba y abajo:
   - rótulo `En esta entrega`, en versalitas con letter-spacing 0.2em;
   - un ítem por capítulo, 19px, que es un link a su ancla (`#cap1`, `#cap2`…): `Capítulo N` en una columna fija de 100px, color #8A4F14, y al lado el título si tiene. Las anclas son `<a href="#capN">` comunes, no `Link` del router.
4. **Los capítulos**, en scroll continuo, sin paginar. Cada uno es una sección con `id="capN"`:
   - 72px de aire antes del número; número 44px, centrado, #8A4F14;
   - debajo, el título si tiene: 15px, letter-spacing 0.14em, mayúsculas, #6B625A;
   - 48px de aire antes del texto;
   - cuerpo: 20px, interlineado 1.75, color #231E1A, 22px entre párrafos;
   - 96px de aire después del capítulo, y un filete entre un capítulo y el siguiente (como en el boceto);
   - **separador de escena:** `✧` centrado, #8A4F14, letter-spacing 0.5em;
   - al saltar a un ancla, el número no puede quedar pegado al borde de arriba: usá `scroll-margin-top`.
5. **Fin de la entrega**, con filete arriba:
   - rótulo `Fin de la entrega I`: 15px, letter-spacing 0.14em, mayúsculas, #6B625A;
   - primera línea: 22px, interlineado 1.6;
   - segunda línea: 19px, interlineado 1.7, #2B2520;
   - el botón de Instagram;
   - el link `Volver al índice de entregas`, a `/`.
6. **Colofón**, al final de todo, con filete arriba: centrado, 16px, interlineado 1.75, #6B625A. Debajo, el link `Ver todas las noches`, que vuelve a la portada, a la sección "Dónde salió a la calle" (`/#calle`). Si el salto al ancla con React Router se complica, alcanza con `/`: anotalo.

## Notas

- El texto de los capítulos se renderiza desde Markdown (ver `docs/contenido.md`); nunca como HTML crudo.
- Título de la pestaña: `Entrega I · Acantilado`.
