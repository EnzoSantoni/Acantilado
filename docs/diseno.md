# Diseño: fuente, colores y piezas comunes

Fuente de verdad: la spec que pasó Abril, copiada en este archivo, en `docs/portada.md` y en `docs/entrega.md`. El boceto (`docs/boceto/`) es orientativo.

## Fuente

**EB Garamond** (Google Fonts) para todo el sitio. Pesos 400, 500 y 600, y cursiva 400. Se carga con un `<link>` en `index.html`, con `display=swap`. Respaldo: `Georgia, serif`.

## Paleta

| Token sugerido (`@theme`) | Hex | Uso |
|---|---|---|
| `fondo` | `#F7F4EC` | fondo de todo el sitio; texto del botón |
| `texto` | `#1A1714` | texto principal; fondo del botón |
| `lectura` | `#231E1A` | cuerpo de los capítulos |
| `parrafo` | `#2B2520` | párrafos de la portada y del fin de entrega |
| `autora` | `#4A423B` | nombre de la autora |
| `secundario` | `#6B625A` | versalitas, subtítulos, fechas, colofón y todo lo que va "en gris" |
| `filete` | `#CFC6B6` | filetes y borde de la caja |
| `acento` | `#8A4F14` | números romanos, números de capítulo, links y ✧ |
| `caja` | `#EFE9DB` | fondo de la caja de Instagram |

Si cambiás los nombres de los tokens, anotalo en `docs/progreso.md`.

## Piezas comunes

- **Versalitas:** 13px, `letter-spacing: 0.22em`, mayúsculas, color `secundario`. Las mayúsculas van por CSS: el texto se escribe normal. Algunos lugares piden otro espaciado (0.2em o 0.14em); lo dicen `docs/portada.md` y `docs/entrega.md`.
- **Filete:** línea de 1px, color `filete`.
- **Botón:** padding 15px 28px, 18px, fondo `texto` (#1A1714), texto `fondo` (#F7F4EC), alto mínimo 44px, **sin bordes redondeados**. En el celular el texto puede partirse en dos líneas: no lo achiques.
- **Links:** color `acento`; en hover, #5E350C (como el boceto).

## Reglas

- **Nada de** texturas de papel, manchas, bordes ornamentados, sombras decorativas, sepia ni bordes redondeados.
- **Celular de noche:** contraste alto. Todo texto "en gris" usa `secundario` (#6B625A): da 5,4:1 sobre el fondo y 4,9:1 sobre la caja. No uses grises más claros ni `opacity` para apagar texto.
- **Celular primero:** tiene que verse bien desde 360px de ancho. Contenedores con ancho máximo (720px la portada, 620px la entrega) y 24px de padding lateral.
- **Accesibilidad:** links reales (`<a>` o `Link`), un solo `<h1>` por página, foco visible con el teclado, objetivos táctiles de 44px como mínimo.
- En los componentes usá las clases de los tokens, no hex sueltos.

## Piezas de la Fase 2

- **"En gris":** todo lo que no se puede abrir todavía (entregas y capítulos no publicados, con su "Sale el…", "Próximamente" o "No disponible por ahora") va en `secundario` (#6B625A), también el número, y sin link. Nunca un gris más claro ni `opacity`.
- **Like:** un corazón de línea, sutil y centrado: contorno 1.5px en `acento` sin marcar, relleno `acento` marcado. Sin número, sin sombra, sin animación llamativa. Objetivo táctil de 44px. Detalle en `docs/estadisticas.md`.
- **Comentarios:** el texto en cursiva, el nombre en versalitas y los filetes del sitio para separar. Sin cajas, sin avatares, sin bordes redondeados. Detalle en `docs/comentarios.md`.
- **Campos de formulario:** borde 1px `filete`, fondo `fondo`, 18px, alto mínimo 44px, sin bordes redondeados; etiqueta visible arriba, en versalitas. Foco visible con un borde `acento`.
- **Panel:** la misma fuente, los mismos tokens y filetes, sin decoración (`docs/panel.md`).

## Diferencias con el boceto (ya resueltas: gana esto)

- Entregas no publicadas: el boceto pone el número romano en #B9AE9C, que da 2:1 de contraste y no pasa ni para texto grande. Va en `secundario` (#6B625A).
- El boceto parte la entrega en dos tableros y pone "Continúa en el capítulo 2 →". En el sitio pasa lo mismo: el primer capítulo va en la página de la entrega, debajo del índice, y **cada capítulo siguiente tiene su página**; al pie de cada uno, salvo el último, va ese link al siguiente (ver `docs/entrega.md`).
- El boceto escribe "Fin de la primera entrega". La spec dice "Fin de la entrega N": va "Fin de la entrega I".
