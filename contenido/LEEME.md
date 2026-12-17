# Cómo editar los capítulos de Acantilado

Esta carpeta guarda el texto de la novela. Cada capítulo es un archivo de texto suelto, y vos podés corregirlo sin tocar nada de código y sin poder romper el sitio.

## Dónde está cada capítulo

Los capítulos están en carpetas, una por entrega:

- `contenido/entrega-1/capitulo-1.md`
- `contenido/entrega-1/capitulo-2.md`
- `contenido/entrega-1/capitulo-3.md`

Las entregas siguientes van a tener su propia carpeta (`entrega-2`, `entrega-3`…).

## Cómo corregir un capítulo desde GitHub

1. Entrá a GitHub, abrí la carpeta `contenido` y después `entrega-1`.
2. Hacé clic en el capítulo que querés corregir.
3. Arriba a la derecha, tocá el ícono del lápiz (Edit this file).
4. Cambiá lo que necesites. Se escribe como en cualquier documento de texto.
5. Tocá "Commit changes…" (el botón verde de arriba a la derecha).
6. En la ventana que se abre, escribí una descripción corta de lo que cambiaste y elegí **"Create a new branch for this commit and start a pull request"**. No elijas guardar directo en la rama principal.
7. Tocá "Propose changes" y después "Create pull request".

Con eso Enzo recibe tu cambio, lo revisa y lo publica. Los cambios aparecen en el sitio recién cuando Enzo publica, no antes.

## Cómo se escribe

- Un **Enter** es un salto de línea dentro del mismo párrafo.
- Una **línea en blanco** es un párrafo nuevo.
- Tres asteriscos solos en una línea, con una línea en blanco antes y otra después, son un **separador de escena** (en el sitio se ve como ✧):

```text
Último párrafo de una escena.

***

Primer párrafo de la escena siguiente.
```

- `*así*` se ve en *cursiva*.
- `**así**` se ve en **negrita**.
- Los diálogos con raya (—) se escriben tal cual.

## Cuidado con estas líneas

Si una línea empieza con `- `, `+ `, `# `, `> ` o con un número, un punto y un espacio (por ejemplo `1945. `), el sitio la convierte en lista, título o cita. Si necesitás que se vea como texto común, poné una barra invertida antes: `1945\. ` En caso de duda, avisale a Enzo.

## Qué no tocar

- **No escribas el número ni el título del capítulo** dentro del archivo. Eso sale de otro lugar y el sitio lo agrega solo.
- **No cambies el nombre de los archivos** (`capitulo-1.md`, etc.) ni los muevas de carpeta.
- **No borres archivos.**
- **No edites nada fuera de la carpeta `contenido`**: ahí está el código del sitio.
- No pegues código ni HTML dentro de los capítulos: no se muestra.

Si algo no se ve como esperabas o no estás segura de un cambio, escribile a Enzo antes de publicarlo.
