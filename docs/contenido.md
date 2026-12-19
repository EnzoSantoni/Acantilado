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

## De dónde sale el texto de la Entrega I

El texto de los capítulos 1 a 3 es **el de la maqueta de Abril**, que es la versión final:

- capítulo 1: `docs/boceto/Lectura.dc.html`, sección `id="cap1"`;
- capítulos 2 y 3: `docs/boceto/Final.dc.html`, secciones `id="cap2"` e `id="cap3"`.

Reemplaza al del sitio viejo (`src/legacy/data/chapters.js`), que fue el texto provisorio de la Fase 1.

- Se extrae con un script, **nunca retipeándolo a mano**. Cada `<p>` del texto es un párrafo del `.md`; un `<p>` que solo tiene el ornamento de la maqueta (`&#10039;`, que es ✷, U+2737) es un separador de escena (`***`). El sitio dibuja ese separador como ✧ (U+2727), según `docs/entrega.md`.
- Lo que no es texto de la novela no va: los números y títulos de capítulo, el link "Continúa en el capítulo 2 →", el fin de la entrega y el colofón.
- El script compara lo que escribió con la maqueta y falla si no coincide: mismas palabras, mismo orden, misma cantidad de párrafos y de separadores.
- Los títulos siguen siendo los de la spec: 1 y 3 sin título (`titulo: null`), 2 `La luz puede susurrarte historias`. Decisión de Abril (17/12/2026): los capítulos 1 y 3 siguen sin título; más adelante los pone ella desde el panel (`docs/panel.md`).

## `contenido/LEEME.md` (para Abril)

Una guía corta, en palabras simples, sin jerga: dónde están los capítulos, cómo se edita un archivo desde GitHub (abrir el archivo, el lápiz para editar, y al guardar elegir crear una rama nueva y un pull request, para que Enzo lo revise y lo publique), las reglas de formato de arriba y que los cambios aparecen en el sitio cuando Enzo publica.

## Textos fijos

- Autora: `Abril Novoa`
- Instagram: `https://www.instagram.com/abby.escritora_acantilado/`. Texto del botón: `Seguime en Instagram` (el mismo en la portada y en el fin de la entrega). Se abre en una pestaña nueva (`target="_blank"` con `rel="noopener noreferrer"`).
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

No se agregan entregas a esta tabla: decisión de Abril (17/12/2026). Las entregas nuevas las crea ella desde el panel (`docs/panel.md`), en la Fase 2.

Capítulos de la Entrega I: 1 (sin título), 2 `La luz puede susurrarte historias`, 3 (sin título). Los títulos de 1 y 3 los pone Abril desde el panel cuando quiera. Los "10 minutos de lectura" siguen valiendo con el texto de la maqueta: 2.286 palabras, unos 9,9 minutos a 230 palabras por minuto.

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

Línea de introducción, arriba de la lista (decisión de Abril, 17/12/2026, como en el boceto): `*Acantilado* se reparte en mano. Estos son los lugares donde estuvo.` ("Acantilado" en cursiva.)

Cierre de la sección: `Si tenés una de esas hojas numeradas en la mano, tu ejemplar salió de alguna de estas noches.`

## Desde la Fase 2

### De dónde sale el contenido

**Todo el contenido sale de la base de datos** (`docs/backend.md`): entregas, capítulos, textos de la portada y lugares. Abril lo escribe y lo edita desde el panel (`docs/panel.md`), no desde GitHub.

- `scripts/migrar-a-base.mjs` lleva lo de hoy (`contenido/entrega-1/*.md`, `src/data/entregas.js` y los textos de la portada de `src/data/textos.js`) a la base **sin cambiar una letra del texto de Abril**, y lo verifica contra los archivos.
- Después de la migración, `contenido/` queda como archivo de la Entrega I; no se vuelve a leer. `contenido/LEEME.md` pasa a decir eso y a mandar a la guía del panel.
- **El formato del texto no cambia:** Markdown, cursiva con `*…*`, separador `***` con una línea en blanco antes y otra después, párrafos separados por una línea en blanco. El editor del panel escribe exactamente eso.
- Los textos que **no** son de Abril (rótulos, botones, mensajes) siguen en `src/data/textos.js`.
- Las fechas las carga Abril en hora de Argentina y se muestran sin el año cuando es una fecha corta (`Sale el 15 de febrero`).

### Textos fijos nuevos

Propuesta para la Fase 2, ya en uso en el código. Los marcados "a confirmar" los eligió Claude: Enzo decidió el 17/12 usar la propuesta y que Abril la revise en el deploy de `dev` (ver "Esperando a Enzo" en `docs/progreso.md`).

- Estados en gris: `Sale el {día} de {mes}` · `Próximamente` · `No disponible por ahora` · `Todavía no publicada` (como hoy).
- Pie de un capítulo cuyo siguiente no se puede leer: `El capítulo {N} sale el {día} de {mes}` · `El capítulo {N} todavía no está publicado`.
- Portada, sección de destacados: `Lo que dicen los lectores`.
- Comentarios, rótulo de la sección: `Comentarios`.
- Formulario (a confirmar): título `Dejale un comentario a Abril`; campos `Nombre o seudónimo` y `Comentario`; botón `Enviar`.
- Aviso al mandarlo (a confirmar): `Gracias. Tu comentario va a aparecer acá cuando Abril lo apruebe.`
- Errores del formulario (a confirmar): `Revisá el nombre y el comentario: no pueden quedar vacíos ni ser tan largos.` · `Tu comentario tiene palabras que no se publican. Revisalo y probá de nuevo.` · `Mandaste varios comentarios seguidos. Probá de nuevo en unos minutos.` · `No se pudo mandar. Probá de nuevo en un rato.`
- Like, etiqueta accesible: `Me gustó este capítulo`.
- Si la API falla al cargar una página: `No se pudo cargar. Probá de nuevo en un rato.`, con un botón `Probar de nuevo` (elegido por Claude en el paso 2.4, a confirmar).
- Mientras carga: `Cargando…`, en `secundario` (elegido por Claude en el paso 2.4, a confirmar).
