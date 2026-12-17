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

## Las decisiones de Abril del 17/12 (rama `feat/decisiones-abril`)

Los capítulos 1 y 3 siguen sin título (los pone Abril desde el panel), no se agregan entregas (las crea ella desde el panel) y "Dónde salió a la calle" lleva la línea de introducción del boceto. Mismo ciclo. Al final, `revisor`, merge a `dev` y la entrada en `docs/progreso.md`.

1. **La spec** (sesión principal): `docs/contenido.md`, `docs/portada.md`, `docs/panel.md`, `docs/backend.md` y `docs/boceto/LEEME.md`.
2. **La línea** (`frontend`). El texto en `src/data/textos.js`; `Lugares.jsx` la muestra entre el título y la lista, como el boceto.
   - Test: la línea aparece una sola vez, arriba de la lista, con *Acantilado* en cursiva; todo lo demás sigue igual.
3. **Esperando a Enzo** (sesión principal): marcar lo que quedó resuelto.

## Fase 2: backend, panel de Abril, comentarios y estadísticas

Spec: `docs/backend.md`, `docs/panel.md`, `docs/comentarios.md`, `docs/estadisticas.md`, más las secciones "Desde la Fase 2" de `docs/portada.md`, `docs/entrega.md` y `docs/contenido.md`. Mismo ciclo que la Fase 1: un paso por vez, una rama por paso que sale de `dev`, una parte por vez, `tester` después de cada parte, `revisor` al final del paso, merge a `dev` y la entrada en `docs/progreso.md`.

- El backend lo escribe el agente `backend`; el sitio y el panel, `frontend`; la migración del texto, `contenido`.
- **Los tests del backend corren sin conexión a Atlas**, con una base en memoria (`mongodb-memory-server`), en `tests/backend/`.
- Ningún paso se conecta a Atlas ni corre scripts contra una base real: eso lo hace Enzo (ver "Esperando a Enzo" en `docs/progreso.md`).
- Lo que se puede mirar en `dev--acantilado.netlify.app` lo mira Enzo; los pasos no dependen de eso para seguir.

### Paso 2.1 · Base del backend (rama `feat/backend-base`)

1. **Dependencias y configuración** (`backend`): `mongodb`, `bcryptjs` y, para tests, `mongodb-memory-server`. `netlify.toml` suma `[functions] directory = "netlify/functions"` (sin variables). Vitest corre `tests/backend/` con entorno `node`.
2. **El código común** (`backend`): `netlify/lib/db.js` (una conexión por instancia, `MONGODB_URI`), `respuestas.js` (JSON, errores en español, `Cache-Control: no-store`), `estados.js` (`estadoEfectivo`) y `fechas.js` (Argentina ↔ UTC, "el día" de Argentina).
3. **Una función de salud** (`backend`): `GET /api/salud` → `{ ok: true }` sin tocar la base, para comprobar en `dev--acantilado.netlify.app` que `/api/*` responde antes que la regla de la SPA.
- Test: la conexión se crea una sola vez aunque se llame muchas veces; `estadoEfectivo` da `publicado` para un `programado` con fecha pasada y `programado` con fecha futura, y nunca cambia los otros estados; las fechas de Argentina pasan bien a UTC y "el día" cambia a la medianoche de Argentina; `GET /api/salud` responde 200 con JSON; lint y build pasan; `public/_redirects` sin cambios.

### Paso 2.2 · Datos y migración (rama `feat/datos`)

1. **Índices** (`backend`): `scripts/crear-indices.mjs` (únicos, TTL de `sesiones` y `limites`, `{ destino, dia }` de `estadisticas`).
2. **Migración** (`contenido`): `scripts/migrar-a-base.mjs`, según `docs/backend.md`. Idempotente, con `--forzar`, y verifica contra los `.md`.
3. **Cuenta** (`backend`): `scripts/crear-cuenta.mjs`, que pide mail y contraseña por la terminal y guarda el hash bcrypt.
- Test: contra la base en memoria, la migración deja la Entrega I `publicado` con sus 3 capítulos y II y III en `borrador` con su mes; el texto de cada capítulo en la base es idéntico al `.md`; correrla dos veces no duplica nada; si un texto no coincide, falla sin dejar nada a medias; los lugares y los textos de la portada quedan iguales a los de `src/data/`; `crear-cuenta` guarda un hash que valida con bcrypt y nunca la contraseña.

### Paso 2.3 · API pública (rama `feat/api-publica`)

1. **`GET /api/portada`** (`backend`).
2. **`GET /api/entregas/:n`** (`backend`).
3. **`GET /api/entregas/:n/capitulos/:c`** (`backend`), con el borrador de cambios programado.
- Test: lo publicado sale; lo programado con fecha pasada sale como publicado y con fecha futura no; borrador y pausado no salen; **ningún texto ni título de un capítulo que no se puede leer aparece en ninguna respuesta**; un capítulo publicado de una entrega no publicada da 404; el índice trae el estado de cada capítulo, sin título si no está publicado; `cambiosEn` pasado sirve el borrador y futuro la versión publicada; `siguiente` y `esUltimo` son correctos; las respuestas llevan `Cache-Control: no-store`.

### Paso 2.4 · El sitio lee de la API (rama `feat/sitio-api`)

1. **La capa de contenido** (`frontend`): `src/contenido/` lee de la API (asíncrona), con estados de carga y de error. Proxy de Vite de `/api` a `dev--acantilado.netlify.app` para `npm run dev`. `validar-contenido.mjs` sale del `prebuild`.
2. **Portada y entrega con estados** (`frontend`): las entregas y capítulos no publicados en gris con su texto ("Sale el…", "Próximamente", "No disponible por ahora"), el pie cuando el siguiente no se puede leer, y el primer capítulo no publicado en la página de la entrega (`docs/portada.md`, `docs/entrega.md`).
- Test: con la API simulada, la portada y las páginas de entrega y capítulo muestran lo mismo que hoy con los datos de la Entrega I (los tests de la Fase 1 siguen pasando, adaptados a la carga asíncrona); cada estado se ve en gris, sin link y sin título, con su texto exacto; un 404 de la API redirige como hoy; un error muestra el mensaje; `/capitulo/3` sigue terminando en `/`; el build no incluye el texto de los capítulos.

### Paso 2.5 · Acceso de Abril (rama `feat/panel-acceso`)

1. **Sesión** (`backend`): `netlify/lib/sesion.js` (`exigirSesion`) y `POST`, `GET` y `DELETE /api/panel/sesion`, `PUT /api/panel/contrasena`, con bloqueo temporal y límite de intentos.
2. **Pantallas** (`frontend`): `/panel` (formulario), `/panel/cuenta` (cambiar la contraseña y salir), la barra y el menú del panel, `noindex` y carga aparte (`lazy`).
- Test: con la contraseña buena, 204 y una cookie `HttpOnly; Secure; SameSite=Strict` de 7 días; con una mala, 401 sin decir qué falló; al quinto fallo, 423 por 15 minutos; sin cookie o con una vencida, 401; salir borra la sesión actual y cambiar la contraseña borra todas las demás; la contraseña nunca queda en claro; las pantallas del panel sin sesión llevan al formulario; ningún link del sitio lleva a `/panel`.

### Paso 2.6 · Panel de entregas y capítulos (rama `feat/panel-entregas`)

1. **API de entregas** (`backend`): crear, editar, cambiar el estado o programarlo y borrar.
2. **API de capítulos** (`backend`): crear, autoguardado del borrador, estado, publicar cambios (en el momento o en una fecha), ordenar, borrar, versiones y restaurar.
3. **Pantallas de entregas** (`frontend`): `/panel/entregas` y `/panel/entregas/:id`.
4. **Editor** (`frontend`): `/panel/capitulos/:id`, con Cursiva, Separador de escena, autoguardado, historial y vista previa.
- Test: cada endpoint sin sesión da 401; las reglas de borrar (no con capítulos publicados; un capítulo publicado hay que pausarlo antes); ordenar renumera dentro del rango; el autoguardado no cambia lo que ve el lector en un capítulo publicado hasta "Publicar cambios"; las versiones se guardan como mucho cada 5 minutos y se conservan 50; restaurar va al borrador; los botones del editor escriben `*…*` y `***` con sus líneas en blanco; la vista previa usa los mismos componentes del sitio; las fechas se cargan en hora de Argentina.

### Paso 2.7 · Comentarios (rama `feat/comentarios`)

1. **API** (`backend`): `POST /api/comentarios`, con el filtro de malas palabras, el campo trampa, los largos y los límites; y la moderación en `/api/panel/comentarios`.
2. **En el capítulo** (`frontend`): los aprobados y el formulario, al final de cada capítulo.
3. **En el panel** (`frontend`): `/panel/comentarios`, con pendientes, aprobar, rechazar y destacar.
4. **En la portada** (`frontend`): "Lo que dicen los lectores".
- Test: un comentario nuevo queda pendiente y no se ve en ningún lado hasta aprobarlo; el aviso al mandarlo; el campo trampa lleno responde 202 y no guarda; las malas palabras, los largos y el límite de cantidad se rechazan con su mensaje; debajo de cada capítulo salen solo sus aprobados, y sin aprobados la sección no aparece pero el formulario sí; los destacados salen en la portada entre "Las entregas" y la caja, como mucho 6, y sin destacados la sección no aparece; los comentarios se muestran como texto plano; no se guarda ninguna IP.

### Paso 2.8 · Estadísticas (rama `feat/estadisticas`)

1. **API** (`backend`): `POST /api/estadisticas` y `PUT /api/likes/:capitulo`, y el resumen en `GET /api/panel/estadisticas`.
2. **En el navegador** (`frontend`): `src/estadisticas/` y el botón de like al final de cada capítulo.
3. **En el panel** (`frontend`): `/panel/estadisticas` y los números al lado de cada capítulo.
4. **Sin Google Analytics** (`frontend`): sacarlo de `index.html`; GoatCounter queda.
- Test: con temporizadores falsos, una visita cuenta a los 10 segundos y no antes; una lectura a los 30 segundos si además bajó al 25 %; con la página oculta el tiempo no corre; cada cosa cuenta una vez por navegador, capítulo y día, y otro día vuelve a contar; las marcas de 25, 50, 75 y 100 %; el like suma y desmarcarlo resta, nunca baja de cero, y no se muestra ningún número en el sitio; los avisos no mandan nada que identifique al lector; `localStorage` guarda solo qué contó y qué día; `index.html` no tiene Google Analytics y sí GoatCounter.

### Paso 2.9 · Portada y lugares (rama `feat/panel-portada`)

1. **API** (`backend`): `/api/panel/portada` y `/api/panel/lugares` (agregar, editar, borrar y ordenar).
2. **Pantalla** (`frontend`): `/panel/portada`.
- Test: sin sesión, 401; editar un texto de la portada cambia lo que devuelve `GET /api/portada`; agregar, editar, borrar y ordenar lugares; un lugar sin detalle muestra solo el lugar; los textos que no son de Abril siguen en `src/data/textos.js`.

### Paso 2.10 · Cierre y guía para Abril (rama `chore/cierre-fase-2`)

1. **Guía de uso para Abril** (`frontend`): `docs/guia-abril.md`, en palabras simples y sin jerga, pensada para leer en el celular: entrar, crear una entrega y un capítulo, escribir (cursiva y separador), programar y publicar, publicar cambios, volver a una versión, moderar y destacar comentarios, leer las estadísticas, editar la portada y los lugares, y qué hacer si algo no anda. `contenido/LEEME.md` pasa a mandar a esta guía.
2. **README y progreso** (sesión principal): los README con el backend y el panel, y `docs/progreso.md`.
- Test: la guía nombra cada pantalla y cada botón como se llaman en el panel (los busca en el código); lint, build y todos los tests pasan; `revisor` compara la Fase 2 completa con su spec.
