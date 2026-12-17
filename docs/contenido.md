# Contenido: dónde vive el texto y cómo se escribe

## Dos capas separadas

Es lo más importante del pedido de Abril.

1. **El texto de los capítulos** va en archivos Markdown sueltos, uno por capítulo: `contenido/entrega-1/capitulo-1.md`, `capitulo-2.md`, `capitulo-3.md`… Abril los corrige desde GitHub como si fueran documentos de texto, sin tocar código y sin poder romper el sitio.
2. **Los metadatos** van en un archivo de datos JS: `src/data/entregas.js`.

Publicar una entrega nueva es agregar sus `.md` y agregar un objeto al array `entregas` (o cambiarle el `estado`). Nada más.

### Forma de los metadatos

```js
export const entregas = [
  {
    numero: 1,
    titulo: "La luz en el acantilado",
    estado: "publicada",              // "publicada" | "proxima" | "sin-escribir"
    fecha: "19 de diciembre de 2026", // portadilla de la entrega
    fechaCorta: "19 de diciembre",    // índice de la portada
    mesPrevisto: null,                // solo las no publicadas: "Febrero"
    rango: "Capítulos 1 a 3",
    lectura: "10 minutos de lectura",
    capitulos: [
      { numero: 1, titulo: null, archivo: "capitulo-1.md" },
      { numero: 2, titulo: "La luz puede susurrarte historias", archivo: "capitulo-2.md" },
      { numero: 3, titulo: null, archivo: "capitulo-3.md" },
    ],
    cierre: ["…", "…"],               // las dos líneas de "Fin de la entrega"
    colofon: "…",
  },
  // II y III todavía sin capítulos
];

export const lugares = [
  { lugar: "…", detalle: "…", fecha: "…" },
];
```

`fechaCorta`, `rango`, `lectura` y `cierre` se suman a la forma que pasó Abril, para no tener que armar textos con código. Un capítulo con `titulo: null` muestra solo su número. Los archivos de una entrega están en `contenido/entrega-N/`.

## Cómo se escribe un capítulo (`.md`)

- Un **Enter** es un salto de línea dentro del mismo párrafo.
- Una **línea en blanco** es un párrafo nuevo.
- `***` sola en una línea, con una línea en blanco antes y otra después, es un **separador de escena** (se ve como ✧).
- `*así*` es cursiva y `**así**` es negrita.
- Los diálogos con raya (—) se escriben tal cual.
- El archivo no lleva el número ni el título del capítulo: eso sale de los metadatos.

Técnico: se renderiza con `react-markdown` y `remark-breaks` (para que un Enter sea un salto de línea, como en el sitio viejo). `***` es un `<hr>` de Markdown, que se dibuja como el ✧. Nunca se renderiza HTML crudo de los `.md`.

Cuidado: una línea que empiece con `- `, `+ `, `# `, `> ` o un número con punto y espacio (`1945. `) se convierte en lista, título o cita. Si aparece, se escapa con una barra invertida (`1945\. `) y se anota en `docs/progreso.md`.

## De dónde sale el texto de la Entrega I (provisorio)

El texto de los capítulos 1 a 3 sale del sitio viejo (`chapters.js`, que en el paso 1 se mueve a `src/legacy/data/`). Es provisorio: Abril lo va a reemplazar con la versión que va el 19.

- Se migra con un script (`scripts/migrar-capitulos.mjs`), **nunca reescribiéndolo a mano**. `chapters.js` importa imágenes `.jpeg`, así que Node no lo puede importar directo: leelo como texto y extraé los `parrafos`.
- El script compara lo que escribió con el original y falla si no es idéntico (ignorando espacios al principio y al final).
- El formato del sitio viejo es compatible: un salto de línea es un salto de línea, una línea en blanco separa párrafos, `***` es el separador y `*…*` es cursiva.
- El boceto del chat de Abril trae otra versión del capítulo 1 (empieza con "A los 18 años aprendí…"). **No la uses.**
- En el sitio viejo los capítulos 1 y 3 tenían título; en la spec nueva no. Va la spec (`titulo: null`).

## `contenido/LEEME.md` (para Abril)

Una guía corta, en palabras simples, sin jerga: dónde están los capítulos, cómo se edita un archivo desde GitHub (abrir el archivo, el lápiz para editar, y al guardar elegir crear una rama nueva y un pull request, para que Enzo lo revise y lo publique), las reglas de formato de arriba y que los cambios aparecen en el sitio cuando Enzo publica.

## Textos fijos

- Autora: `Abril Novoa`
- Instagram: `https://www.instagram.com/abby.escritora_acantilado/`. Texto del botón: `@abby.escritora_acantilado en Instagram`. Se abre en una pestaña nueva (`target="_blank"` con `rel="noopener noreferrer"`).
- Pie de la portada: `Registrada en la Dirección Nacional del Derecho de Autor.`

### Portada: los dos párrafos del concepto

> En el siglo XIX las novelas no salían terminadas. Salían por entregas, un cuaderno por vez, y se leían mientras el autor todavía las estaba escribiendo. Así se publicaron casi todas las que hoy están en los estantes.

> *Acantilado* sale igual. Acá abajo está la primera entrega, completa. Las siguientes aparecen en esta misma página, y aviso por Instagram cuando hay una nueva.

("Acantilado" en cursiva.) El boceto todavía tiene la frase "No está terminada: la estoy escribiendo ahora." Abril la sacó: **no va**.

### Portada: caja de Instagram

- Título: `Cómo enterarte de la próxima`
- Párrafo: `Aviso cada entrega nueva por Instagram, y ahí voy contando cómo avanza lo que falta escribir.`

### Entregas

| | Título | Estado | Fecha o mes | Rango y lectura |
|---|---|---|---|---|
| I | La luz en el acantilado | `publicada` | 19 de diciembre de 2026 | Capítulos 1 a 3 · 10 minutos de lectura |
| II | (sin título) | `proxima` | Febrero | Capítulos 4 a 6 |
| III | (sin título) | `proxima` | Marzo | Capítulos 7 a 9 |

Capítulos de la Entrega I: 1 (sin título), 2 `La luz puede susurrarte historias`, 3 (sin título). Los tres caps. del sitio viejo suman unas 2.300 palabras: los 10 minutos de lectura cierran.

### Entrega I: fin de la entrega (`cierre`)

1. `Hasta acá llega lo que está escrito. La segunda entrega sale en febrero, en esta misma página.`
2. `Aviso cuando esté, y mientras tanto voy contando cómo avanza lo que falta.`

### Entrega I: colofón

> Para anunciar esta entrega se imprimieron doscientas hojas numeradas, cada una con un fragmento, repartidas en mano en la Noche de las Librerías, avenida Corrientes, el 19 de diciembre de 2026.

### Lugares ("Dónde salió a la calle")

| Lugar | Detalle | Fecha |
|---|---|---|
| Palermo y Belgrano | Códigos QR pegados en la calle | Nov 2026 |
| Noche de las Librerías, avenida Corrientes | Entrega I · hojas numeradas 1 a 200 | 19 dic 2026 |
| Encuentros de lectura, CABA | (sin detalle) | Próximamente |

Cierre de la sección: `Si tenés una de esas hojas numeradas en la mano, tu ejemplar salió de alguna de estas noches.`
