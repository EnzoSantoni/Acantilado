# Boceto

Tres tableros que armó el chat de Abril para ver el diseño:

- `Main.dc.html`: la portada.
- `Lectura.dc.html`: la apertura de la Entrega I y el capítulo 1.
- `Final.dc.html`: los capítulos 2 y 3, el fin de la entrega y el colofón.

Son HTML de una herramienta de diseño (etiquetas `<x-dc>` y estilos en línea): no se copian al proyecto. Sirven para ver proporciones, aire y jerarquía.

**Si el boceto y la spec no coinciden, gana la spec** (`docs/portada.md`, `docs/entrega.md`, `docs/diseno.md`, `docs/contenido.md`). Diferencias conocidas:

- Tiene la frase "No está terminada: la estoy escribiendo ahora.", que Abril sacó.
- El número romano de las entregas no publicadas está en un gris que no pasa el contraste.
- Dice "Fin de la primera entrega": va "Fin de la entrega I".
- Tiene una línea de introducción en "Dónde salió a la calle" que la spec no pide. No va, salvo que Abril diga lo contrario.
- Los botones dicen "@[tu cuenta]": el texto y el link reales están en `docs/contenido.md`.

Lo que sí se toma del boceto:

- **El texto de los capítulos 1 a 3.** Es la versión final de Abril: `Lectura.dc.html` (capítulo 1, sección `id="cap1"`) y `Final.dc.html` (capítulos 2 y 3, `id="cap2"` e `id="cap3"`). Se extrae con un script (ver `docs/contenido.md`).
- **La página de la entrega con el primer capítulo debajo del índice**, como en `Lectura.dc.html`, y los capítulos siguientes en su propia página; cada uno con el link "Continúa en el capítulo N →" al pie, salvo el último (ver `docs/entrega.md`).
