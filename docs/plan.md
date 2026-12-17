# Plan

Una fase por vez. Dentro de la fase, un paso por vez y en orden; dentro de cada paso, una parte por vez. Nunca empieces una parte sin que la anterior haya pasado los tests.

## El ciclo de cada parte

1. El agente que indica el paso implementa **solo esa parte**.
2. `tester` escribe los tests de la parte (su línea "Test") y corre lint, build y tests.
3. **Si pasa:** commit de la parte y se sigue con la próxima.
4. **Si falla:** el agente que la implementó tiene **un solo intento** para arreglarla y `tester` vuelve a correr. Si sigue fallando, **se frena todo** (ver "Si algo falla" en `CLAUDE.md`).

Al terminar todas las partes de un paso: `revisor` revisa el paso completo contra la spec. Lo que marque se corrige (un intento) y vuelve a pasar por `tester`. Después, PR a `dev` y merge.

## Fase 1: el sitio por entregas

Tiene que estar lista para publicar antes del sábado 19 de diciembre.

### Paso 0 · Preparación (rama `chore/contexto-claude`)

- Lo hace: la sesión principal.
- Hacé:
  - Corré `git status`. Deberían aparecer solo los archivos de contexto (`CLAUDE.md`, `docs/`, `.claude/`). Si hay otra cosa sin commitear, no la toques ni la incluyas: anotalo.
  - Creá `dev` desde `main` y subila. Creá la rama del paso y commiteá los archivos de contexto.
  - Corré `gh auth status` y anotá si hay `gh` con sesión.
  - Completá "Mapa del sitio viejo" en `docs/progreso.md`: rutas de `src/App.jsx`, dónde está el texto, qué tienen `public/_redirects` e `index.html`.
- Test: no lleva (no se toca código).
- Terminado cuando: `dev` existe en GitHub y el PR del contexto está mergeado a `dev`.
- Título del PR: `chore: contexto de Claude Code para la versión por entregas`

### Paso 1 · El sitio viejo a `src/legacy/` (rama `chore/legacy`)

- Lo hace: `frontend`.
- Leé: `docs/arquitectura.md` (El sitio viejo).
- Hacé: mové el sitio viejo a `src/legacy/` con `git mv`, para que Git conserve el historial. Ajustá los imports de adentro de legacy para que sigan resolviendo. `App.jsx` queda con una página provisoria mínima en `/` y con la ruta `/capitulo/:numero` → `<Navigate to="/" replace />`. El `src/index.css` nuevo arranca solo con `@import "tailwindcss";`.
- Test: lint y build pasan (los tests automáticos arrancan en el paso 2), y ningún archivo de `src/` fuera de `legacy/` importa algo de `legacy/`.
- Título del PR: `chore: mover el sitio viejo a src/legacy`

### Paso 2 · Tests automáticos (rama `chore/tests`)

- Lo hace: `tester`.
- Hacé: configurá Vitest con React Testing Library y jsdom. Antes, pedile a `investigador` las versiones compatibles con Vite 8 y React 19. Sumá el script `"test": "vitest run"` en `package.json` y un primer test: la app renderiza, y `/capitulo/3` termina en `/`.
- Si Vitest no anda con estas versiones después de un intento, armá las verificaciones como scripts de Node en `tests/`, hacé que `npm test` los corra y anotalo en `docs/progreso.md`. Esto no cuenta como error que frena.
- Test: `npm test` corre y pasa.
- Título del PR: `chore: tests automáticos`

### Paso 3 · Contenido (rama `feat/contenido`)

- Lo hace: `contenido`.
- Leé: `docs/contenido.md` y `docs/arquitectura.md` (Capa de contenido).
- Partes:
  1. Migración: `scripts/migrar-capitulos.mjs` pasa los capítulos 1 a 3 del sitio viejo a `contenido/entrega-1/*.md` y verifica que el texto quede idéntico. Instalar `react-markdown` y `remark-breaks`.
     - Test: el texto de cada `.md` es idéntico al del sitio viejo.
  2. Metadatos y capa: `src/data/entregas.js` con todo el contenido inicial, y `src/contenido/` con `getEntregas` y `getEntrega`.
     - Test: `getEntregas()` devuelve I, II y III en orden y con sus estados; `getEntrega(1)` trae 3 capítulos con texto; `getEntrega(2)` y `getEntrega(99)` devuelven `null`.
  3. Validación y guía: `scripts/validar-contenido.mjs` con `"prebuild"` en `package.json`, y `contenido/LEEME.md` para Abril.
     - Test: si falta un `.md` que figura en `entregas.js`, el build falla con un mensaje claro (probalo con una copia temporal de los datos, sin borrar nada del repo).
- Título del PR: `feat: capa de contenido con capítulos en Markdown`

### Paso 4 · Base visual (rama `feat/base-visual`)

- Lo hace: `frontend`.
- Leé: `docs/diseno.md`.
- Partes:
  1. EB Garamond y metadatos en `index.html` (limpiar las clases viejas de `<html>`; título `Acantilado — novela por entregas`; descripción y Open Graph con `Una novela que se publica por entregas, mientras se escribe.`), tokens en `@theme` y estilos base (fondo, color de texto, fuente, foco visible).
     - Test: `index.html` carga EB Garamond y tiene el título y la descripción exactos.
  2. Piezas comunes (versalitas, filete, botón de Instagram) y `src/utils/romanos.js`.
     - Test: `romanos` convierte 1→I, 2→II, 3→III, 4→IV, 9→IX y 12→XII; el botón de Instagram apunta al link de `docs/contenido.md` y abre en una pestaña nueva.
- Título del PR: `feat: base visual con EB Garamond, paleta y piezas comunes`

### Paso 5 · Rutas y QR (rama `feat/rutas-qr`)

- Lo hace: `frontend`.
- Leé: `docs/arquitectura.md` (Rutas y Redirección de los QR viejos).
- Hacé: las rutas `/`, `/entrega/:n`, `/capitulo/:numero` y `*`, con las páginas todavía vacías, y `public/_redirects` con las dos reglas, en ese orden.
- Test: `/` muestra la portada; `/entrega/1`, la entrega; `/entrega/2`, `/entrega/99`, `/capitulo/3` y una ruta cualquiera terminan en `/`; `dist/_redirects` tiene la regla de los QR antes que la de la SPA.
- Título del PR: `feat: rutas nuevas y redirección de los QR viejos`

### Paso 6 · Portada (rama `feat/portada`)

- Lo hace: `frontend`.
- Leé: `docs/portada.md`, `docs/diseno.md` y `docs/contenido.md` (textos).
- Partes:
  1. Encabezado, frase y los dos párrafos del concepto.
     - Test: los textos exactos están; la frase "No está terminada" no aparece; hay un solo `<h1>`.
  2. El índice de entregas.
     - Test: la fila I es un link a `/entrega/1`; las filas II y III no son links y dicen "Todavía no publicada" con su mes.
  3. La caja de Instagram, "Dónde salió a la calle" y el pie.
     - Test: hay un solo botón de Instagram, con el link correcto; están los tres lugares, la línea de cierre y el pie.
- Título del PR: `feat: portada con índice de entregas`

### Paso 7 · Página de la entrega (rama `feat/entrega`)

- Lo hace: `frontend`.
- Leé: `docs/entrega.md`, `docs/diseno.md` y `docs/contenido.md` (formato).
- Partes:
  1. Barra superior, portadilla e índice de capítulos.
     - Test: "← Acantilado" lleva a `/`; están "Entrega I", el título, "Publicada el 19 de diciembre de 2026" y los links a `#cap1`, `#cap2` y `#cap3`.
  2. Los capítulos, desde Markdown, con el separador ✧.
     - Test: los tres capítulos se renderizan con su número; el 2 tiene su título; aparece un ✧ por cada `***` del `.md`; no se renderiza HTML crudo.
  3. Fin de la entrega y colofón.
     - Test: están "Fin de la entrega I", las dos líneas del cierre, el botón de Instagram, "Volver al índice de entregas", el colofón y "Ver todas las noches".
- Título del PR: `feat: página de entrega con lectura continua`

### Paso 8 · Cierre de la fase (rama `chore/cierre-fase-1`)

- Lo hace: `frontend` (la pasada de celular y accesibilidad, y los README) y la sesión principal (el resumen de `docs/progreso.md`).
- Hacé: una pasada de celular y accesibilidad por todo el sitio; actualizá `README.md` y `README.es.md` al sitio nuevo (el recorrido de QR pasa a ser "la versión anterior"); completá el "Resumen para la mañana".
- Test: toda la suite, una última vez.
- Título del PR: `chore: cierre de la fase 1`

**Acá termina lo que se hace sin Enzo.** Mergear `dev` a `main` y publicar lo hace él.

## Correcciones de la Fase 1 (rama `feat/correcciones`)

Antes de publicar. Una sola rama, parte por parte, con el mismo ciclo. Al final, `revisor`, merge a `dev` y la entrada en `docs/progreso.md`.

1. **La spec primero** (sesión principal). Pasar los cambios a `docs/entrega.md`, `docs/arquitectura.md` (rutas), `docs/contenido.md` (de dónde sale el texto y el texto del botón de Instagram), `docs/diseno.md` y `docs/boceto/LEEME.md`, y sumar esta sección.
   - Test: no lleva (solo docs).
2. **Un capítulo por página** (`frontend`). Leé `docs/entrega.md` y `docs/arquitectura.md` (Rutas).
   - Ruta nueva `/entrega/:n/capitulo/:c` (nunca con prefijo `/capitulo/`; la regla de `_redirects` no se toca). `/entrega/:n` queda como portada de la entrega (barra, portadilla e índice con links a cada capítulo, sin el texto). La página de capítulo: barra, apertura, texto y, al pie, "Continúa en el capítulo N →" o, en el último, el fin de la entrega y el colofón. La vista arranca arriba al cambiar de página. Pestaña `Capítulo N · Entrega I · Acantilado`. Capítulo ajeno → `/entrega/:n`; entrega inexistente o no publicada → `/`.
   - Test: el índice lleva a `/entrega/1/capitulo/1`, `2` y `3`; cada página muestra solo su capítulo; la 1 y la 2 terminan en "Continúa en el capítulo …" hacia la siguiente; la 3 tiene "Fin de la entrega I" y el colofón; `/entrega/1/capitulo/9` termina en `/entrega/1`; `/capitulo/3` sigue terminando en `/`.
3. **El texto final** (`contenido`). Leé `docs/contenido.md` (De dónde sale el texto). Un script extrae los capítulos 1 a 3 de la maqueta de Abril (`docs/boceto/Lectura.dc.html` y `Final.dc.html`) a `contenido/entrega-1/*.md`, reemplazando el texto del sitio viejo.
   - Test: en cada capítulo, el texto de los `.md` es idéntico al de los `<p>` de la maqueta: mismas palabras, mismo orden, misma cantidad de párrafos y de separadores.
4. **El botón de Instagram** (`frontend`). Texto `Seguime en Instagram`, en la portada y en el fin de la entrega. El link no cambia.
   - Test: los dos botones dicen "Seguime en Instagram" y llevan a `https://www.instagram.com/abby.escritora_acantilado/`.

Título del PR: `feat: correcciones de la Fase 1 (un capítulo por página, texto final y botón de Instagram)`

## El primer capítulo en la página de la entrega (rama `feat/capitulo-1-en-entrega`)

Reemplaza, para el primer capítulo, lo de las correcciones de arriba: `/entrega/:n` ya no es "sin el texto" y `/entrega/1/capitulo/1` redirige a `/entrega/1`.

Mismo ciclo. Al final, `revisor`, merge a `dev` y la entrada en `docs/progreso.md`.

1. **La spec primero** (sesión principal): `docs/entrega.md` y `docs/arquitectura.md` (rutas).
2. **El primer capítulo en `/entrega/:n`** (`frontend`). Barra, portadilla, índice y el primer capítulo completo (apertura, texto y "Continúa en el capítulo N →"), como `docs/boceto/Lectura.dc.html`. `/entrega/:n/capitulo/<primero>` redirige a `/entrega/:n`. En el índice, el primer capítulo es un ancla en la misma página; los demás siguen siendo links a sus páginas. Las páginas de los capítulos 2 y 3 no cambian.
   - Test: `/entrega/1` muestra la portadilla, el índice y el texto completo del capítulo 1, y "Continúa en el capítulo 2 →" lleva a `/entrega/1/capitulo/2`; `/entrega/1/capitulo/1` termina en `/entrega/1`; el link "Capítulo 1" del índice apunta al capítulo en la misma página; los capítulos 2 y 3 siguen igual; `/capitulo/3` sigue terminando en `/`.
3. **Netlify** (`frontend`). `netlify.toml` en la raíz (`[build]` `command = "npm run build"`, `publish = "dist"`; `[build.environment]` `NODE_VERSION = "24"`); la regla de los QR sigue en `public/_redirects`. Badge de Netlify arriba de todo en `README.md` y `README.es.md`. En `docs/arquitectura.md` y `docs/flujo-git.md`: cada push a `main` publica el sitio.
   - Test: el build sigue pasando y `dist/_redirects` no cambió.

## Fase 2: comentarios con moderación (todavía NO se implementa)

Al final de cada entrega, un formulario sin login: nombre o seudónimo y un comentario. Los comentarios quedan pendientes y solo se publican los que aprueba Abril. En la portada se muestran algunos que ella elige como destacados.

Incluye lo mínimo del panel: el acceso de Abril (`/panel`, una sola cuenta) y la pantalla para aprobar, ocultar o destacar comentarios. Sin ese acceso no hay quién apruebe.

Decisiones pendientes: dónde corre el backend, dónde se guardan los comentarios y dónde va exactamente el formulario.

## Fase 3: el panel completo (todavía NO se implementa)

En el mismo `/panel`: cargar y ordenar capítulos, y activar o desactivar entregas, sin depender de Enzo.

Decisión pendiente: si el texto pasa a vivir en una base de datos o sigue en los `.md` y el panel los guarda en GitHub.
