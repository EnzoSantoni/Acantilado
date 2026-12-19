# Progreso

Claude: leé este archivo al empezar cada sesión y actualizalo al terminar cada paso.

## Esperando a Enzo

Cosas que necesitan una decisión de Enzo o de Abril. Claude no las decide: las anota acá y sigue.

- [x] **Texto final de los capítulos 1 a 3 (Abril).** Resuelto en las correcciones de la Fase 1: el texto sale de la maqueta de Abril (`docs/boceto/`), extraído con script.
- [x] **Títulos de los capítulos 1 y 3 (Abril).** Resuelto el 17/12: siguen sin título; más adelante los pone ella desde el panel (`docs/panel.md`, editor de un capítulo).
- [x] **¿Entregas "todavía no escritas" en el índice? (Abril).** Resuelto el 17/12: no se agregan entregas ahora; las crea ella desde el panel.
- [x] **Línea de introducción en "Dónde salió a la calle" (Abril).** Resuelto el 17/12: va, como en el boceto ("*Acantilado* se reparte en mano. Estos son los lugares donde estuvo."), arriba de la lista (rama `feat/decisiones-abril`).
- [x] **Métricas y la promesa de privacidad (Enzo).** Resuelto: lo decide la spec de la Fase 2 (`docs/estadisticas.md`: Google Analytics sale, queda GoatCounter y las estadísticas propias, sin cookies). Desde el paso 2.8 (en `dev`), `index.html` ya no tiene Google Analytics; GoatCounter queda.
- [ ] **Qué QR se escanea (Enzo).** Con la redirección a `/`, las métricas del sitio ya no distinguen qué QR se escaneó. Si los QR son dinámicos (Hovercode), las estadísticas siguen estando ahí, y el destino de cada QR se puede cambiar a la raíz desde hovercode.com.
- [x] **Cómo se publica (Enzo).** Resuelto: cada push a `main` publica el sitio en Netlify, con `netlify.toml` (rama `feat/capitulo-1-en-entrega`).
- [x] **Node 24 en Netlify (Enzo).** Resuelto: el deploy con `netlify.toml` (`NODE_VERSION = "24"`) funcionó.
- [ ] **Abril como colaboradora del repo (Enzo)**, para que pueda editar los `.md` desde GitHub.
- [x] **Probar en Netlify, después de publicar (Enzo):** que `acantilado.netlify.app/capitulo/3` lleve a la portada. Resuelto el 17/12: Enzo confirmó que lleva a la portada.
- [x] **Mergear `dev` a `main` y publicar (Enzo).** Resuelto el 17/12: Enzo mergeó `dev` en `main` con el PR #1 desde GitHub; `main` quedó en `15c9d9e` y el sitio ya muestra el capítulo 1 en `/entrega/1`. Ver la Bitácora.
- [ ] **Reglas de push a `main` en `.claude/settings.json` (Enzo).** Pasar las seis reglas `git push … main` de `deny` a `ask`, como pide la rama `chore/publicar` (sin mergear). Claude no cambia sus propios permisos: lo hace Enzo. Después se commitea en esa rama, junto con las reglas nuevas de `CLAUDE.md` y `docs/flujo-git.md` (`79f0fb3`), y se mergea a `dev`.

- [x] **Permisos de los comandos en Windows (Enzo).** Resuelto el 17/12: `.claude/settings.json` tiene reglas para Bash y para PowerShell, y `CLAUDE_CODE_USE_POWERSHELL_TOOL=0`. Ver la Bitácora.
- [ ] **`gh` no está instalado (Enzo).** `gh auth status` da `gh: command not found` (tampoco está en `C:\Program Files\GitHub CLI`). Según `docs/flujo-git.md` no se instala: cada paso se mergea en local a `dev` con `--no-ff` y se suben las ramas. **Los pull requests quedan para abrir a mano** (o para ignorar, porque ya van a estar mergeados en `dev`).

- [ ] **Si Abril reemplaza el texto de un capítulo (Abril).** Cada `***` necesita una línea en blanco antes y otra después. En el capítulo 2 del sitio viejo había uno pegado al texto y la migración le agregó la línea en blanco (fue el único cambio).
- [ ] **Botones de GitHub en `contenido/LEEME.md` (Enzo).** La guía nombra los botones en inglés ("Edit this file", "Propose changes"). Confirmar que coinciden con lo que ve Abril.
- [ ] **Vulnerabilidades de `npm audit` (Enzo).** Después del paso 2, `npm audit` informa 11 (4 moderate, 5 high, 2 critical); ya había avisos con las dependencias del sitio viejo, antes de instalar Vitest. No se corrió `npm audit fix` porque puede cambiar versiones de dependencias. Conviene mirarlo con calma, sin apuro antes del 19 (lo que viaja al navegador es solo el bundle).

- [x] **Mirar el sitio en un navegador, sobre todo a 360px (Enzo).** Resuelto: Enzo lo miró en el celular.
- [ ] **Crédito "Fotografías: Pexels" (Enzo).** Se sacó de los README porque el sitio nuevo no usa fotos (solo aparecen en `src/legacy/`, `referencia/` y `_anterior/`). Confirmar que no hace falta.

**Fase 2** (spec en `docs/backend.md` y los docs de cada tema; pasos en `docs/plan.md`):

- [x] **Crear la base en MongoDB Atlas (Enzo).** Resuelto el 17/12: cluster gratis en un proyecto solo de Acantilado, con acceso desde cualquier IP; bases `acantilado` (producción) y `acantilado-prueba` (prueba), tomadas del nombre al final de `MONGODB_URI`. Lo que sigue (índices, migración y cuenta) está en "Correr los scripts de la base".
- [x] **Cargar `MONGODB_URI` en Netlify (Enzo).** Resuelto el 17/12: Production → `acantilado`; Deploy Previews y Branch deploys → `acantilado-prueba`.
- [ ] **Cargar `SAL_LIMITES` en Netlify (Enzo).** Claude generó dos valores (`crypto.randomBytes(32).toString("hex")`) y los pasó por el chat, sin guardarlos en ningún archivo: uno para Production y otro para Deploy Previews y Branch deploys.
- [ ] **Activar el deploy de la rama `dev` (Enzo).** En Netlify, "Branch deploys" para `dev`, para que se publique en `dev--acantilado.netlify.app` con su backend y la base de prueba.
- [x] **Comprobar `/api/salud` (Enzo).** Resuelto el 17/12: responde `{"ok":true}` en producción y en el deploy preview del PR #2 (la regla de la SPA no le gana a las funciones); el deploy de `dev` usa la misma configuración. `/api/portada` también responde en los dos, con la estructura vacía y sin error: `MONGODB_URI` conecta.
- [x] **Bajar el binario de MongoDB para los tests (Enzo).** Resuelto el 17/12: Enzo pidió los tests del paso 2.2 contra la base en memoria, así que `mongodb-memory-server` baja el binario de MongoDB en el primer test que lo usa.
- [ ] **Correr los scripts de la base y crear la cuenta de Abril (Enzo).** Los scripts del paso 2.2 ya están en `dev`. Claude no los corre contra Atlas ni escribe contraseñas. Desde Git Bash, en esta misma carpeta del repo (en otra terminal y sin cambiar de rama: los scripts están en todas las ramas de trabajo) y en este orden:
  1. Cargar la conexión de **prueba** sin que quede en el historial ni en pantalla (pegá el `MONGODB_URI` que termina en `/acantilado-prueba` y Enter):
     ```bash
     read -rsp "MONGODB_URI de prueba: " MONGODB_URI && export MONGODB_URI && echo
     ```
  2. Índices, migración y cuenta en prueba (cada script dice en qué base está: tiene que decir `acantilado-prueba`):
     ```bash
     node scripts/crear-indices.mjs
     node scripts/migrar-a-base.mjs
     winpty node scripts/crear-cuenta.mjs
     ```
     `crear-cuenta` pide el mail y la contraseña de Abril (dos veces, mínimo 10 caracteres). Con `winpty` la contraseña no se ve al escribirla; si `winpty` no está, corrélo desde PowerShell con la misma variable cargada.
  3. Lo mismo en **producción** (el URI que termina en `/acantilado`; tiene que decir `acantilado`):
     ```bash
     read -rsp "MONGODB_URI de producción: " MONGODB_URI && export MONGODB_URI && echo
     node scripts/crear-indices.mjs
     node scripts/migrar-a-base.mjs
     winpty node scripts/crear-cuenta.mjs
     ```
  4. Borrar la variable de la terminal:
     ```bash
     unset MONGODB_URI
     ```
  - Correrlos de nuevo no duplica nada. **No uses `--forzar` en `migrar-a-base` una vez que Abril empiece a editar desde el panel:** reemplaza entregas, capítulos, lugares y portada completos con lo de los archivos y pisa sus cambios.
  - `crear-cuenta` sobre una cuenta que ya existe pide confirmación, la reemplaza y cierra todas las sesiones abiertas de Abril.
  - Producción tiene que estar migrada y con la cuenta creada **antes de publicar `dev`**: el paso 2.4 ya entró (ver `docs/flujo-git.md`).
  - Si un paso cambia `crear-indices.mjs` o `migrar-a-base.mjs`, Claude lo anota acá abajo para que los vuelvas a correr.
- [ ] **Probar el panel en el deploy de `dev` (Enzo y Abril).** Con la base de prueba migrada y la cuenta creada: entrar en `dev--acantilado.netlify.app/panel`, ver que la cookie `sesion` quede guardada (la manda el encabezado `Set-Cookie`, estándar; la documentación de Netlify muestra `context.cookies`, que no se usa), cambiar la contraseña y salir. Los textos del panel los eligió Claude (`src/panel/textos.js`): revisarlos. Desde el paso 2.6 también: crear una entrega y un capítulo, escribir (Cursiva, Separador de escena), ver que se autoguarde, programar y publicar. Desde el 2.9: en `/panel/portada`, cambiar un texto y ver que se actualice la portada, y agregar, ordenar y borrar un lugar; comprobar también que ordenar lugares funcione en el deploy (`PUT /api/panel/lugares/orden` tiene su propia función y la de `/:id` lo excluye con `excludedPath`). Antes de que Abril use esa pantalla hay que haber corrido `migrar-a-base.mjs`: si la base no tiene la portada, el formulario sale vacío y pide completar todo. Desde el 2.8: ver que `/panel/estadisticas` sume visitas y lecturas después de leer un rato un capítulo (la visita cuenta a los 10 segundos y la lectura a los 30 si bajaste un cuarto del texto), y el botón de like. Desde el 2.7: dejar un comentario en un capítulo, aprobarlo y destacarlo en `/panel/comentarios`, y verlo debajo del capítulo y en la portada. Revisar también los textos del formulario, el aviso y los errores (`docs/contenido.md`, "Textos fijos nuevos"). La lista de malas palabras (`netlify/lib/malas-palabras.js`) deja afuera a propósito palabras que frenarían texto normal ("mierda", "boludo", "carajo", "pendejo", "concha", "culo"…): decidan si suman alguna.
- [ ] **`noindex` del panel también por encabezado (Enzo, opcional).** Hoy el panel pone `<meta name="robots" content="noindex">` desde React, como pide `docs/panel.md`; un buscador que no ejecuta JavaScript no lo ve. Se puede sumar a `netlify.toml` un `[[headers]]` para `/panel/*` con `X-Robots-Tag = "noindex"`. No se hizo porque no estaba pedido.
- [ ] **Textos de carga y error (Enzo o Abril).** En el paso 2.4 (rama `feat/sitio-api`) Claude eligió `Cargando…` y el botón `Probar de nuevo`; el mensaje de error es el de la spec. Están en `docs/contenido.md` y en `textos.carga` de `src/data/textos.js`.
- [x] **Textos de los comentarios (Abril).** Decidido el 17/12 por Enzo: se usan las propuestas de `docs/contenido.md` ("Textos fijos nuevos"); Abril los revisa en el deploy de `dev` y después se cambia lo que haga falta.
- [x] **Lista de malas palabras (Enzo y Abril).** Decidido el 17/12 por Enzo: va la primera versión que arma Claude en el paso 2.7 (`netlify/lib/malas-palabras.js`); la revisan en el deploy de `dev`.
- [x] **Lo que eligió Claude en la spec de la Fase 2 (Enzo).** Decidido el 17/12 por Enzo: se usan estos valores; Abril los prueba en el deploy de `dev` y se cambia lo que haga falta. Valores que la tarea no fijaba, elegidos por simples y reversibles, cada uno anotado en su doc:
  - Acceso (`docs/backend.md`, `docs/panel.md`): bloqueo de 15 minutos después de 5 intentos fallidos; además, 5 intentos de entrar cada 10 minutos por hash; bcrypt con costo 12 (paquete `bcryptjs`); contraseña nueva de 10 caracteres como mínimo; cambiar la contraseña cierra las demás sesiones y deja la actual.
  - Privacidad y abuso (`docs/backend.md`): el hash de los límites se borra a los 10 minutos ("a los pocos minutos" del pedido); cuerpos de más de 200 KB se rechazan.
  - Comentarios (`docs/comentarios.md`): nombre de 1 a 60 caracteres y texto de 1 a 2.000; 3 cada 10 minutos por hash; 50 pendientes como mucho por capítulo; en el capítulo, del más viejo al más nuevo; como mucho 6 destacados en la portada, los más recientes primero.
  - Estadísticas (`docs/estadisticas.md`): "bajó por el texto" = llegó al 25 % del capítulo; el capítulo 1 cuenta sus visitas cuando su texto entra en la pantalla; 120 avisos cada 10 minutos por hash.
  - Panel (`docs/panel.md`, `docs/backend.md`): autoguardado a los 2 segundos; una versión del historial cada 5 minutos como mucho, las últimas 50; ordenar con botones de subir y bajar; el panel sugiere la lectura a 230 palabras por minuto (la cuenta de la Fase 1).
  - Desarrollo (`docs/backend.md`): en `npm run dev`, `/api` va por un proxy de Vite a `dev--acantilado.netlify.app`, porque el CLI de Netlify no se usa.
- [x] **El pie cuando el capítulo siguiente no está publicado (Enzo y Abril).** Decidido el 17/12 por Enzo: va la propuesta (hecha en el paso 2.4); Abril la revisa en el deploy de `dev`. La tarea no lo decía. Propuesta en `docs/entrega.md`: en lugar de "Continúa…", una línea en gris sin link (`El capítulo N sale el 15 de febrero` o `El capítulo N todavía no está publicado`), y el fin de la entrega solo en el último capítulo de la entrega. También: el like, los comentarios y el formulario van después del texto y antes de ese pie.

(Claude: sumá acá lo que vayas encontrando, con el mismo formato.)

## Frenado

(Solo si algo falló y no se pudo arreglar en un intento: el error exacto, qué se intentó, en qué rama y en qué parte quedó. Ver "Si algo falla" en `CLAUDE.md`.)

(Nada frenado por ahora.)

## Mapa del sitio viejo

Relevado el 17/12/2026 en `main` (commit `c830853`).

- **Rutas (`src/App.jsx`).** Todas dentro de `MainLayout` y todas muestran `NovelPage`: `/` (index), `/capitulo/:numero` y `*`. `NovelPage` pasa `numero` por `validarCapitulo` (`src/utils/validarCapitulo.jsx`): si no es un número entre 1 y la cantidad de capítulos, usa 1. El progreso desbloqueado se guarda con `src/utils/progreso.jsx`. `src/main.jsx` envuelve `App` en `BrowserRouter` (paquete `react-router`).
- **Dónde está el texto.** En `src/data/chapters.js`, un array `chapters` con seis capítulos (`numero`, `slug`, `img`, `titulo`, `nota`, `parrafos` como template string):
  1. "El efecto del observador" (línea 9)
  2. "La luz puede susurrarte historias" (línea 66)
  3. "Tal vez volvamos a vernos" (línea 130)
  4. "El chirrido que hacen las ruedas de un avión huele a lavanda" (línea 177)
  5. "El tejo" (línea 192)
  6. "Puentes entre la vida y la muerte" (línea 259)

  Las imágenes de cada capítulo están en `src/assets/img/img-acantilado-cap1..6.jpeg`, más `img-sobre-nosotros.jpg` y `favicon.png`. Componentes: `Hero`, `ChapterIndex`, `Reader`, `NextQrNotice`, `ContactLetter`, `About`; layout: `Header`, `Footer`, `MainLayout`; `src/data/navLinks.js`.
- **`public/_redirects`.** Una sola regla, la de la SPA: `/* /index.html 200`.
- **`index.html`.** `<html lang="es" class="scroll-smooth scroll-pt-header">`; Google Analytics (`gtag.js`, `G-87SXZX9H1M`); favicon `/src/assets/img/favicon.png`; viewport; `<title>Acantilado</title>`; GoatCounter (`acantilado.goatcounter.com`). En el `<body>`, un formulario oculto de Netlify Forms (`name="carta"`, honeypot `bot-field`, campos `reader-name`, `reader-message` y `chapter-feedback`) para que Netlify detecte el formulario de `ContactLetter`; después `#root` y `/src/main.jsx`.
- **Dependencias del sitio viejo** que el nuevo no usa: Font Awesome, `lucide-react`, `axios` y `sweetalert2`. Se dejan instaladas mientras exista `src/legacy/`.

## Bitácora

(Una entrada por paso: rama, qué se hizo, decisiones técnicas, cómo se verificó y el PR.)

### 17/12/2026 · Frenado del paso 0 por permisos (resuelto)

- **Qué pasó.** La primera sesión frenó en el paso 0, en el primer comando que no era de lectura (`git switch -c dev`), con `Permission to use PowerShell has been denied because Claude Code is running in don't ask mode.` `gh auth status` dio el mismo error. No quedaron ramas ni commits, y `main` no se tocó.
- **La causa.** En esta máquina Claude Code ejecutaba los comandos con la herramienta PowerShell, y las reglas de `.claude/settings.json` estaban escritas solo como `Bash(...)`.
- **Cómo se resolvió (Enzo).** `.claude/settings.json` ahora tiene cada regla de `allow` y `deny` también como `PowerShell(...)`, y `env` trae `CLAUDE_CODE_USE_POWERSHELL_TOOL=0`, así que la sesión corre los comandos con Bash. La sesión del 17/12 (la segunda) arrancó de nuevo desde el paso 0.

### Paso 0 · Preparación (rama `chore/contexto-claude`)

- **Qué se hizo.** `git status` mostró solo los archivos de contexto (`CLAUDE.md` modificado, `.claude/` y `docs/` sin seguimiento); `_anterior/` y `_config-claude/` están excluidos en `.git/info/exclude` y no se tocaron. Se creó `dev` desde `main` y se subió a GitHub. Se commitearon los archivos de contexto en `chore/contexto-claude` y se completó el "Mapa del sitio viejo".
- **`gh`.** No está instalado (`gh: command not found`). Se siguió `docs/flujo-git.md`: merge local a `dev` con `--no-ff` y push de las dos ramas. El PR (`chore: contexto de Claude Code para la versión por entregas`) queda para abrir a mano.
- **Verificación.** No lleva tests (no se toca código).

### Paso 1 · El sitio viejo a `src/legacy/` (rama `chore/legacy`)

- **Qué se hizo (`frontend`).** Con `git mv` pasaron a `src/legacy/` los componentes, layout, páginas, datos (`chapters.js` sin editar), utils, el `index.css` y el `App.jsx` viejos, y las imágenes de capítulos (`src/legacy/assets/img/`). `src/App.jsx` nuevo: página provisoria en `/`, `/capitulo/:numero` y `*` → `<Navigate to="/" replace />`. `src/index.css` nuevo: solo `@import "tailwindcss";`. `index.html` no se tocó (el favicon se queda en `src/assets/img/`).
- **Decisiones técnicas.** Se mantuvo la estructura relativa dentro de `legacy/`, así que ningún import interno cambió. Se agregó ya la ruta `*` → `/`, que define `docs/arquitectura.md`. `src/legacy/App.jsx` y `src/legacy/index.css` figuran en Git como archivos nuevos y no como rename, porque los originales se reescribieron en el mismo commit; el resto conserva el historial.
- **Verificación.** `tester`: PASA (lint y build; ningún archivo fuera de `legacy/` importa de `legacy/`). `revisor`: sin diferencias.
- **PR.** `chore: mover el sitio viejo a src/legacy`, para abrir a mano (sin `gh`); mergeado en local a `dev` con `--no-ff`.

### Paso 2 · Tests automáticos (rama `chore/tests`)

- **Qué se hizo (`tester`).** `investigador` buscó en el registry de npm y en vitest.dev las versiones compatibles con Vite 8 y React 19. Se instalaron como devDependencies `vitest` 5.1.2 (peer `vite ^8.0.0`), `jsdom` 31.3.0, `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2 y `@testing-library/jest-dom` 8.0.0. Script `"test": "vitest run"`.
- **Decisiones técnicas.** Se usó **Vitest** (no hizo falta el plan B de scripts de Node). La config va en el bloque `test` de `vite.config.js` (importa `defineConfig` de `vitest/config`), con `environment: 'jsdom'`, `setupFiles: ['./tests/setup.js']` e `include: ['tests/**/*.test.{js,jsx}']`. Sin `globals`: el setup registra `afterEach(cleanup)` e importa `@testing-library/jest-dom/vitest`.
- **Tests.** `tests/app.test.jsx`: `/` renderiza el `<h1>`; `/capitulo/1`, `/capitulo/3` y una ruta inexistente terminan en `/` (con `MemoryRouter`).
- **Verificación.** `npm test` 4/4, lint y build pasan. `revisor`: sin diferencias.
- **PR.** `chore: tests automáticos`, para abrir a mano; mergeado en local a `dev`.

### Paso 3 · Contenido (rama `feat/contenido`)

- **Parte 1, migración (`contenido`).** `scripts/migrar-capitulos.mjs` lee `src/legacy/data/chapters.js` como texto, extrae `parrafos` de los capítulos 1 a 3, pasa CRLF a LF, recorta solo el principio y el final, escribe `contenido/entrega-1/capitulo-{1,2,3}.md` y verifica la igualdad. **Única transformación:** en el capítulo 2 se agregó una línea en blanco después de un `***` que estaba pegado al texto siguiente (`docs/contenido.md` pide línea en blanco antes y después). Los espacios al final de línea, comillas, rayas y cursivas quedaron tal cual. No hubo que escapar ninguna línea. Se instalaron `react-markdown` ^10.1.0 y `remark-breaks` ^4.0.0.
- **Parte 2, metadatos y capa (`contenido`).** `src/data/entregas.js` (`entregas` y `lugares`), `src/data/textos.js` (textos fijos) y `src/contenido/index.js` con `getEntregas()` y `getEntrega(n)`. Lee los `.md` con `import.meta.glob('/contenido/entrega-*/*.md', { query: '?raw', import: 'default', eager: true })` y devuelve el texto con LF (el repo tiene `core.autocrlf`). `getEntrega` acepta el número como string.
- **Parte 3, validación y guía (`contenido`).** `scripts/validar-contenido.mjs` en `"prebuild"`: frena el build si falta o está vacío un `.md`, si se repite un número de entrega o de capítulo, si un estado no es `publicada`/`proxima`/`sin-escribir` o si una entrega publicada no tiene capítulos. Acepta un archivo de datos alternativo (primer argumento o `VALIDAR_ENTREGAS`) para probarlo sin tocar el repo. `contenido/LEEME.md`: guía para Abril.
- **Decisiones técnicas.** Los textos fijos van en un archivo aparte, `src/data/textos.js` (la arquitectura permite elegir). El párrafo del concepto guarda `*Acantilado*` como Markdown: la portada lo tiene que renderizar con `react-markdown`.
- **Verificación.** `tester` PASA en las tres partes; el test de migración compara de forma independiente contra el sitio viejo (incluidos los espacios al final de línea). `npm test` 25/25, lint y build pasan. `revisor`: sin diferencias.
- **PR.** `feat: capa de contenido con capítulos en Markdown`, para abrir a mano; mergeado en local a `dev`.

### Paso 4 · Base visual (rama `feat/base-visual`)

- **Parte 1 (`frontend`).** `index.html`: `<html lang="es">` sin las clases viejas; título, `description` y Open Graph exactos (más `og:type`, `og:locale` es_AR, `og:site_name` y `og:url`); EB Garamond desde Google Fonts (`ital,wght@0,400;0,500;0,600;1,400`, `display=swap`, con `preconnect`). El formulario `carta`, Google Analytics, GoatCounter y el favicon quedaron igual. `src/index.css`: los nueve colores de `docs/diseno.md` en `@theme` más `acento-hover` (#5E350C, el hover de los links que pide la spec), `--font-serif` y `--font-sans` como `"EB Garamond", Georgia, serif`, estilos base y `:focus-visible` con outline de 2px en `acento`.
- **Parte 2 (`frontend`).** `src/utils/romanos.js` (`aRomano`, 1 a 3999) y en `src/components/`: `Versalitas` (props `as`, `espaciado` = `normal` 0.22em / `medio` 0.2em / `corto` 0.14em), `Filete` y `BotonInstagram` (link y texto desde `src/data/textos.js`, pestaña nueva, `min-h-11`).
- **Decisiones técnicas.** Fuente por Google Fonts con `<link>` (lo que pide la spec, sin dependencias nuevas). Las variantes de espaciado van en un mapa de clases completas porque Tailwind 4 no detecta clases armadas dinámicamente. `Filete` es un `div` decorativo (`role="presentation"`) y no un `<hr>`.
- **Verificación.** `tester` PASA en las dos partes (`tests/base-visual.test.js`, `tests/piezas-comunes.test.jsx`). `npm test` 60/60, lint y build pasan. `revisor`: sin diferencias.
- **PR.** `feat: base visual con EB Garamond, paleta y piezas comunes`, para abrir a mano; mergeado en local a `dev`.

### Paso 5 · Rutas y QR (rama `feat/rutas-qr`)

- **Qué se hizo (`frontend`).** `src/App.jsx`: `/` → `Portada`, `/entrega/:n` → `Entrega`, `/capitulo/:numero` y `*` → `<Navigate to="/" replace />`. `src/pages/Portada.jsx` y `src/pages/Entrega.jsx`, todavía mínimas. `Entrega` llama a `getEntrega(n)` (capa de contenido) y, si da `null` (no existe, no está publicada o no es un número), redirige a `/`. `public/_redirects`: `/capitulo/*  /  302` y después `/*  /index.html  200`.
- **Verificación.** `tester` PASA: `tests/app.test.jsx` (rutas y redirecciones, incluida `/entrega/abc`) y `tests/redirects.test.js` (`public/_redirects` exacto; en `dist/_redirects` la regla de los QR va antes que la de la SPA; este último se saltea si no hay `dist/`, así que conviene correr `npm run build` antes de `npm test`). `npm test` 66/66, lint y build pasan. `revisor`: sin diferencias.
- **PR.** `feat: rutas nuevas y redirección de los QR viejos`, para abrir a mano; mergeado en local a `dev`.

### Paso 6 · Portada (rama `feat/portada`)

- **Parte 1 (`frontend`).** `Encabezado.jsx` (línea superior, único `<h1>`, autora, filete y frase) y `Concepto.jsx` (los dos párrafos; el segundo con `react-markdown`, sin HTML crudo, para la cursiva de *Acantilado*). `Portada.jsx` es un `<main>` de 720px, padding `72px 24px 96px` y 56px entre secciones. Se sumaron `lineaSuperior` y `frase` a `textos.js`.
- **Parte 2 (`frontend`).** `IndiceEntregas.jsx`: `<ol>` desde `getEntregas()`; la publicada es un `Link` a `/entrega/n` (`min-h-11`); las próximas y `sin-escribir` no son links, van en `secundario` con su estado y su mes.
- **Parte 3 (`frontend`).** `CajaInstagram.jsx` (el único botón de Instagram), `Lugares.jsx` (`id="calle"`, `<ul>`, lugares desde `getLugares()`, nueva en `src/contenido/`), `Pie.jsx`. Sin la línea de introducción del boceto (sigue en "Esperando a Enzo").
- **Revisión y corrección.** `revisor` no encontró diferencias con la spec, pero marcó separaciones que `docs/portada.md` no fija y el boceto sí. Se siguió el boceto (una pasada de `frontend`): encabezado centrado, con la frase adentro; 20px entre línea superior, título y autora; filete con 32px arriba y abajo; 16px entre título, párrafo y botón de la caja; título de lugares con 12px abajo y cierre a 20px.
- **Decisiones técnicas.** `Lugares` usa `<ul>`/`<li>` (lista semántica, "mismas filas que el índice"); el primer intento usaba `div` para no romper un test, y se corrigió el test en lugar del código. Las filas del índice y de lugares quedan con 12px entre columnas (el boceto dice 24px, pero a 360px el título queda muy apretado al lado de "19 de diciembre").
- **Verificación.** `tester` PASA en las tres partes y después de la corrección (`tests/portada-*.test.jsx`). `npm test` 97/97, lint y build pasan. No se miró en un navegador.
- **PR.** `feat: portada con índice de entregas`, para abrir a mano; mergeado en local a `dev`.

### Paso 7 · Página de la entrega (rama `feat/entrega`)

- **Parte 1 (`frontend`).** `BarraSuperior` ("← Acantilado" como `Link` a `/`, "Entrega I"), `Portadilla` (romano, único `<h1>`, "Publicada el 19 de diciembre de 2026") e `IndiceCapitulos` (`<a href="#capN">`). Título de pestaña: `Entrega I · Acantilado`; la portada pone el suyo y la entrega restaura el anterior al desmontar, así no queda el de la entrega al volver por la SPA. Los tres componentes, en archivos propios.
- **Parte 2 (`frontend`).** `Capitulo` (sección `#capN`, número en `<h2>`, título si tiene) con `react-markdown` + `remark-breaks`, sin HTML crudo; el `hr` de cada `***` se reemplaza por `SeparadorEscena` (✧). Filete al principio de cada capítulo salvo el primero.
- **Parte 3 (`frontend`).** `FinEntrega` (rótulo, las dos líneas del cierre, botón de Instagram y "Volver al índice de entregas") y `Colofon` (con "Ver todas las noches" → `/#calle`). La portada hace `scrollIntoView` al `hash` al llegar, para que `/#calle` funcione desde otra página con React Router.
- **Decisiones técnicas.** Donde la spec no fija un valor se siguió el boceto (`Lectura.dc.html`, `Final.dc.html`): 16px entre columnas del índice, 14px entre número y título del capítulo, 44/20/56px en el fin de la entrega, 40/10px en el colofón, links de 17 y 16px. La primera línea del fin de la entrega va en `texto` y la segunda en `parrafo` (la spec da #2B2520 solo a la segunda y el boceto hace lo mismo). El ✧ usa los 22px entre párrafos.
- **Un dato corregido.** El informe de la migración (paso 3) decía que había cinco `***` en los capítulos 1 a 3; en realidad hay uno solo (capítulo 2). Los otros cuatro del sitio viejo son de los capítulos 5 y 6. El texto migrado está bien: el test lo compara con el original.
- **Verificación.** `tester` PASA en las tres partes (`tests/entrega-*.test.jsx`, incluido un capítulo simulado con `<script>` y `<b>` que no se renderizan). `npm test` 125/125, lint y build pasan. `revisor`: sin diferencias. No se miró en un navegador.
- **PR.** `feat: página de entrega con lectura continua`, para abrir a mano; mergeado en local a `dev`.

### Paso 8 · Cierre de la fase (rama `chore/cierre-fase-1`)

- **Pasada de celular y accesibilidad (`frontend`).** Revisó el código y las clases de la portada, la entrega y todos los componentes (sin navegador). No encontró problemas reales: nada desborda a 360px por las medidas, todos los links y botones tienen 44px, foco visible global, un solo `<h1>` por página y `<h2>` sin saltos, links reales, `lang="es"`, sin grises más claros que `secundario` ni `opacity`. No se cambió código.
- **Observaciones que quedaron como están** (`revisor`: ninguna contradice la spec): el `<h2>` de cada capítulo es solo el número (la sección tiene `aria-label="Capítulo N"`); el botón de Instagram abre una pestaña nueva sin avisarlo (el texto del botón lo fija la spec); las filas publicadas del índice no cambian de color en hover (la spec da hover a "los links" y no a las filas).
- **README (`frontend`).** `README.md` y `README.es.md` reescritos para el sitio nuevo: qué es, cómo se edita el texto (`contenido/LEEME.md`), comandos, build en `dist/` con `_redirects` (sin decir cómo se publica), la redirección de los QR viejos y "La versión anterior" (el recorrido de QR, código en `src/legacy/`). Se sacaron las secciones del sitio viejo, incluido el crédito "Fotografías: Pexels".
- **Verificación.** `tester`: suite completa PASA, lint y build, `npm test` 133/133 en 15 archivos, sin tests salteados (incluido `dist/_redirects`); nuevo `tests/readme.test.js`. `revisor`: sin diferencias en el paso 8 ni en los pasos 0 a 7.
- **PR.** `chore: cierre de la fase 1`, para abrir a mano; mergeado en local a `dev`.

### Correcciones de la Fase 1 (rama `feat/correcciones`)

- **Parte 1, la spec (sesión principal).** `docs/entrega.md` reescrito (portada de la entrega y una página por capítulo), rutas en `docs/arquitectura.md`, `docs/contenido.md` (el texto sale de la maqueta de Abril; botón `Seguime en Instagram`; los 10 minutos de lectura se confirman), `docs/diseno.md` y `docs/boceto/LEEME.md` sin lo del scroll único, y la tarea en `docs/plan.md`.
- **Parte 2, un capítulo por página (`frontend`).** Ruta `/entrega/:n/capitulo/:c` (sin prefijo `/capitulo/`; `_redirects` sin cambios). `/entrega/:n` muestra barra, portadilla e índice con `Link` a cada capítulo. `src/pages/PaginaCapitulo.jsx`: barra, apertura (el número es el único `<h1>`), texto y al pie "Continúa en el capítulo N →" o, en el último, el fin de la entrega y el colofón. `getCapitulo(n, c)` en la capa de contenido. `ScrollArriba` lleva la vista arriba en cada cambio de ruta, salvo con hash (no rompe `/#calle`). Pestaña `Capítulo N · Entrega I · Acantilado`. README actualizados.
- **Parte 3, el texto final (`contenido`).** `scripts/extraer-maqueta.mjs` toma los `<p>` de la prosa de `#cap1` (`Lectura.dc.html`) y `#cap2`/`#cap3` (`Final.dc.html`), pasa el ornamento a `***` y verifica contra la maqueta. Resultado: 22 párrafos en el 1, 33 y un separador en el 2, 25 en el 3; 2.286 palabras. Sin etiquetas internas ni líneas para escapar. `scripts/migrar-capitulos.mjs` quedó protegido: sin `--sitio-viejo` no escribe nada.
- **Parte 4, Instagram (`frontend`).** `textos.instagramBoton` = `Seguime en Instagram`; mismo link.
- **Una FALLA y su arreglo.** En la parte 2, `tester` dio FALLA porque el link "Continúa" no llegaba a 44px de objetivo táctil; `frontend` lo arregló en su intento (`inline-flex min-h-11`) y volvió a pasar.
- **Revisión.** `revisor`: sin diferencias bloqueantes. Marcó que el pie del capítulo dejaba 72px tras el texto y el boceto deja 96px: se pasó a la spec (`docs/entrega.md`) y al código (`mt-24`), y volvió a pasar por `tester`. También se aclaró en `docs/contenido.md` que el ornamento de la maqueta es ✷ (U+2737) y el sitio dibuja ✧.
- **Decisiones técnicas.** El link "Continúa" va en `acento` (regla general de links). Al proceso de `contenido` se le colgó un comando en segundo plano; se cortó y se comprobó que el script quedó bien.
- **Verificación.** `npm test` 155/155 en 16 archivos, lint y build pasan. No se miró en un navegador.
- **PR.** `feat: correcciones de la Fase 1 (un capítulo por página, texto final y botón de Instagram)`, para abrir a mano; mergeado en local a `dev`.

### El primer capítulo en la página de la entrega (rama `feat/capitulo-1-en-entrega`)

- **Parte 1, la spec (sesión principal).** `docs/entrega.md`: `/entrega/:n` muestra portadilla, índice y el primer capítulo completo; `/entrega/:n/capitulo/<primero>` redirige ahí; en el índice el primero es el ancla `#cap1`. Rutas en `docs/arquitectura.md`; `docs/diseno.md`, `docs/boceto/LEEME.md` y `docs/plan.md` al día.
- **Parte 2, el capítulo 1 en `/entrega/:n` (`frontend`).** `src/components/PieCapitulo.jsx` (nuevo): el pie compartido ("Continúa…" o fin y colofón), para no duplicarlo. `Capitulo` recibe `nivel` e `id`: en la página de la entrega el número es `<h2>` (el `<h1>` sigue siendo el título de la entrega) y el `article` tiene `id="cap1"` con `scroll-mt-24`. `PaginaCapitulo` redirige el primer capítulo a `/entrega/n`. `ScrollArriba` no necesitó cambios: con hash no sube. Los capítulos 2 y 3 no cambiaron. `tester` actualizó 6 tests que asumían la estructura anterior.
- **Parte 3, Netlify (`frontend`).** `netlify.toml` (`npm run build`, `dist`, `NODE_VERSION = "24"`, sin redirecciones; la de los QR sigue en `public/_redirects`, sin cambios). Badge en los dos README. Sección "Publicación" en `docs/arquitectura.md` y la nota en `docs/flujo-git.md`. La sintaxis se chequeó en la documentación de Netlify; que acepte Node 24 queda para el primer deploy (ver "Esperando a Enzo").
- **Revisión.** `revisor`: sin diferencias de spec. Marcó 96px entre el índice y el capítulo 1; la spec y el boceto piden 72px. Se corrigió (`mt-[72px]`) y volvió a pasar por `tester`. Se aclaró en `docs/plan.md` que este paso reemplaza, para el capítulo 1, lo de las correcciones.
- **Un cambio externo en el medio.** Mientras se corregía lo de los 72px, desde fuera de la sesión se commiteó ese cambio sin terminar en la rama (`0366edf`, "Commitie para poder ir a main…"), se pasó a `main`, se la adelantó hasta `dev` (`b6cfce4`) y se subió. La sesión no tocó `main`: volvió a la rama y siguió desde ese commit, que trae exactamente el `mt-[72px]` y la nota del plan.
- **Verificación.** `npm test` 168/168 en 18 archivos, lint y build pasan; `dist/_redirects` igual. No se miró en un navegador.
- **PR.** `feat: el primer capítulo en la página de la entrega y configuración de Netlify`, para abrir a mano; mergeado en local a `dev`.

### Publicación del 17/12/2026

- **Qué se publicó.** Enzo mergeó `dev` en `main` con el pull request #1 desde GitHub. `main` quedó en `15c9d9e` ("Merge pull request #1 from EnzoSantoni/dev"), que trae todo lo de `dev` hasta `d29ce9b`: la Fase 1, las correcciones y el primer capítulo en la página de la entrega con `netlify.toml`. Netlify publicó con ese push; Enzo confirmó que el sitio ya muestra el capítulo 1 en `/entrega/1`.
- **`dev` al día.** `git fetch origin` y `git merge --ff-only origin/main` en `dev`: avance rápido de `d29ce9b` a `15c9d9e`, para que el próximo `git push origin dev:main` no lo rechace.
- **Las reglas para publicar.** En `chore/publicar` (`79f0fb3`, sin mergear) están las reglas nuevas de `CLAUDE.md` y `docs/flujo-git.md`: `main` solo se toca para publicar, cuando la tarea lo pide, con `git push origin dev:main`. Falta que Enzo pase las seis reglas de push a `main` de `deny` a `ask` en `.claude/settings.json` (Claude no cambia sus propios permisos). Hasta que se mergee esa rama, en `dev` siguen valiendo las reglas viejas.
- **Comprobado.** Enzo confirmó que `acantilado.netlify.app/capitulo/3` lleva a la portada. Falta mirar que Netlify haya buildeado con Node 24.

### Spec de la Fase 2 (rama `docs/fase-2`)

- **Solo documentación:** no se tocó código ni dependencias.
- **Docs nuevos:** `docs/backend.md` (dónde corre, las dos bases, la conexión reutilizada, fechas, estados, borrador de cambios, modelo de datos, migración, cada endpoint con lo que recibe y devuelve, seguridad y tests), `docs/panel.md` (pantallas, pensadas para el celular), `docs/comentarios.md` y `docs/estadisticas.md`.
- **Docs actualizados:** `docs/arquitectura.md` (backend, branch deploy de `dev`, carpetas, rutas `/panel` y `/api`, la capa de contenido que pasa a leer de la API, Google Analytics afuera), `docs/diseno.md` (gris, like, comentarios, campos, panel), `docs/contenido.md` (el contenido sale de la base; textos fijos nuevos), y una sección "Desde la Fase 2" en `docs/portada.md` y `docs/entrega.md`.
- **Agente `backend`** (Sonnet) y la regla `.claude/rules/backend.md` para `netlify/**` y `tests/backend/**`. `CLAUDE.md` suma los cuatro docs al mapa, el agente a la tabla y el stack de la Fase 2.
- **`docs/plan.md`:** la Fase 2 en 10 pasos (2.1 a 2.10), en el orden pedido, cada uno con su línea "Test:". Reemplaza las viejas Fase 2 y Fase 3, que ahora entran en esta.
- **Decisiones técnicas** que la tarea no fijaba: driver oficial `mongodb` sin Mongoose; `bcryptjs` (bcrypt sin compilación nativa); sesión con token al azar guardado como hash en la base, con borrado automático al vencer; `SAL_LIMITES` como segunda variable de entorno, para el hash de los límites; `mongodb-memory-server` para los tests; `GET /api/salud` en el primer paso, para comprobar en `dev--acantilado.netlify.app` que `/api/*` responde antes que la regla de la SPA. Los valores elegidos están en "Esperando a Enzo".
- **Propuestas para confirmar** (en "Esperando a Enzo"): los textos del formulario de comentarios, la lista de malas palabras y el pie cuando el capítulo siguiente no está publicado.
- **Revisión.** `revisor` comparó la spec con el pedido: todas las decisiones están, con el mismo sentido. Marcó tres inconsistencias menores (si cambiar la contraseña cierra la sesión actual, el 202 que faltaba en la tabla de códigos y una frase vieja en `docs/arquitectura.md`) y valores elegidos que faltaban en "Esperando a Enzo". Se corrigieron, y se resolvieron sus dudas: el destacado del capítulo 1 enlaza a `/entrega/:n#cap1`, `entrega` es el número y la ruta `orden` de los lugares va antes que `:id`.
- **PR.** `docs: spec de la Fase 2 (backend, panel, comentarios y estadísticas)`, para abrir a mano; mergeado en local a `dev`. No se publicó nada.

### Las decisiones de Abril del 17/12 (rama `feat/decisiones-abril`)

- **Las decisiones.** Los capítulos 1 y 3 siguen sin título (los pone Abril desde el panel); no se agregan entregas (las crea ella desde el panel); "Dónde salió a la calle" lleva la línea de introducción del boceto.
- **Parte 1, la spec (sesión principal).** `docs/contenido.md` (las tres decisiones y el texto de la línea), `docs/portada.md` (la línea entre el título y la lista: 19px, 1.7, #2B2520, 20px abajo, como el boceto), `docs/boceto/LEEME.md` (ya no figura como diferencia), `docs/panel.md` (Abril pone, cambia o saca el título de cualquier capítulo, también de uno publicado, y las entregas nuevas nacen desde el panel; la línea suma a los textos de la portada) y `docs/backend.md` (`calleIntro` en el documento `portada` y en `GET /api/portada`). La tarea en `docs/plan.md`.
- **Parte 2, la línea (`frontend`).** `lugaresIntro` en `src/data/textos.js`, en Markdown como el concepto; `Lugares.jsx` la muestra con `react-markdown` (sin HTML crudo) entre el título y la lista. `tester` PASA: 171 tests en 18 archivos (4 nuevos; se sacó el que exigía que la línea no estuviera), lint y build; `dist/_redirects` igual.
- **Parte 3 (sesión principal).** En "Esperando a Enzo", resueltos: las tres decisiones de Abril, "Node 24 en Netlify", "Mirar el sitio en un navegador" y "Métricas y la promesa de privacidad".
- **Revisión.** `revisor`: el código sin diferencias; marcó un span de código roto en `docs/backend.md` y texto viejo que contradecía lo resuelto en "Esperando a Enzo". Se corrigieron los dos.
- **PR.** `feat: decisiones de Abril del 17/12`, para abrir a mano; mergeado en local a `dev`. No se publicó nada.

### Paso 2.1 · Base del backend (rama `feat/backend-base`)

- **Parte 1, dependencias y configuración (`backend`).** `mongodb` 7.10.1 y `bcryptjs` 3.0.3; `mongodb-memory-server` 12.0.0 para tests (su postinstall no corrió: el binario de MongoDB todavía no se bajó, ver "Esperando a Enzo"). `netlify.toml` suma `[functions] directory = "netlify/functions"`. Vitest pasa a `test.projects`: `sitio` (jsdom, como antes) y `backend` (Node, `tests/backend/`). ESLint con globals de Node para `netlify/` y `tests/backend/`.
- **Parte 2, el código común (`backend`).** `netlify/lib/db.js` (un cliente por instancia, también con llamadas simultáneas; si falla la conexión, la siguiente reintenta; error claro sin `MONGODB_URI`; fábrica inyectable para los tests), `respuestas.js` (JSON con `Cache-Control: no-store`, errores `{ error }` en español), `estados.js` (`estadoEfectivo`) y `fechas.js` (UTC−3 fijo, sin `Intl`, porque Argentina no tiene horario de verano; "el día" de Argentina; `textoSale`).
- **Parte 3, la función de salud (`backend`).** `netlify/functions/salud.js`: `GET /api/salud` → `{ ok: true }` sin tocar la base. Otros métodos: 405 con `Allow` (no se usó `config.method`, porque un POST caería en la regla de la SPA y devolvería HTML con 200).
- **Verificación.** `tester` PASA en las tres partes: 214 tests en 24 archivos (los del backend mockean el driver, sin base real), lint y build; `_redirects` igual. `revisor`: sin diferencias; sugirió sumar 405 y 500 a la tabla de códigos de `docs/backend.md`, y se sumaron. Sin conexiones ni secretos en el repo.
- **Falta comprobarlo en Netlify:** `/api/salud` en `dev--acantilado.netlify.app`, cuando esté el deploy de `dev` (en "Esperando a Enzo").
- **PR.** `feat: base del backend (paso 2.1)`, para abrir a mano; mergeado en local a `dev`. No se publicó nada.

### Paso 2.2 · Datos y migración (rama `feat/datos`)

- **Antes del paso (sesión principal).** Enzo creó la base en Atlas y cargó `MONGODB_URI` en Netlify: se marcaron resueltos. `docs/backend.md`: la base sale del nombre al final de `MONGODB_URI` (`acantilado` y `acantilado-prueba`); el código usa `client.db()` sin nombre. `docs/flujo-git.md`: desde que el paso 2.4 entra a `dev`, `dev` no se publica hasta que producción esté migrada y la cuenta de Abril creada. Los dos valores de `SAL_LIMITES` se generaron con `crypto.randomBytes(32)` y se pasaron por el chat, sin guardarlos en ningún archivo.
- **Parte 1, índices (`backend`).** `scripts/crear-indices.mjs`: únicos (`entregas.numero`, `capitulos.numero`, `estadisticas {destino, dia}`), TTL (`sesiones.venceEl` a 0 s, `limites.creado` a 600 s) y de consulta (capítulos por entrega, comentarios, versiones, lugares), con nombres fijos para que se pueda correr dos veces. Helper de tests `tests/backend/ayuda/base-memoria.js`.
- **Frenazo resuelto en la parte 1.** La base en memoria no arrancaba: MongoDB 8.3 (el que trae `mongodb-memory-server`) sale con el código 3221225785 en este Windows 10, con el Visual C++ Redistributable al día (14.52). Se fijó la versión en 7.0.14 (`config.mongodbMemoryServer.version` en `package.json`, anotado en `docs/backend.md`) y arranca. El primer test con base mostró además que el script imprimía la traza completa con un URI mal formado: `backend` lo corrigió (un intento) y `tester` volvió a dar PASA.
- **Parte 2, migración (`contenido`).** `scripts/migrar-a-base.mjs`: valida todo antes de escribir, guarda el texto de cada `.md` en `publicado` y `borrador`, lo relee y lo compara byte a byte (CRLF→LF); si algo no coincide deshace lo de esa corrida. Idempotente; `--forzar` reemplaza conservando los `_id`. Entrega I y sus capítulos `publicado` (19/12/2026 en hora de Argentina), II y III `borrador` con su mes; lugares con `orden`; portada con `calleIntro`.
- **Parte 3, cuenta (`backend`).** `scripts/crear-cuenta.mjs`: mail y contraseña por la terminal (sin eco, dos veces), bcrypt costo 12, mail en minúsculas, de 10 caracteres a 72 bytes; al reemplazar la cuenta pide confirmación y borra las sesiones.
- **Verificación.** `tester` PASA en las tres partes: 249 tests en 27 archivos, contra la base en memoria; lint y build; `_redirects` igual. Ningún script se corrió contra Atlas. `revisor`: sin diferencias; pidió anotar que `--forzar` pisa lo editado desde el panel y que reemplazar la cuenta cierra las sesiones, y dejar los comandos exactos en "Esperando a Enzo". Hecho.
- **PR.** `feat: datos y migración (paso 2.2)`, para abrir a mano; mergeado en local a `dev`. No se publicó nada.

### Paso 2.3 · API pública (rama `feat/api-publica`)

- **Parte 1, `GET /api/portada` (`backend`).** `netlify/functions/portada.js` y `netlify/lib/lectura.js` (número de ruta, si una entrega o un capítulo se puede leer, buscar una entrega por número). Cada entrega lleva solo los campos de su estado efectivo; borrador y pausado salen como `no-publicado`. Destacados: aprobados y destacados, solo de capítulos que se pueden leer, como mucho 6, los más recientes primero (por `creado`).
- **Parte 2, `GET /api/entregas/:n` (`backend`).** `netlify/functions/entrega.js`: 404 si la entrega no se puede leer; el índice nunca lleva texto, y el título solo si el capítulo está publicado. `versionVisible` en `lectura.js`: con `cambiosEn` pasado sirve el borrador.
- **Parte 3, `GET /api/entregas/:n/capitulos/:c` (`backend`).** `netlify/functions/capitulo.js`: texto, `id`, `esUltimo`, `siguiente` (solo número, estado y `publicarEn`) y los comentarios aprobados, del más viejo al más nuevo. 404 si el capítulo o su entrega no se pueden leer, o si el capítulo es de otra entrega.
- **Decisiones técnicas.** Las tres funciones aceptan GET y HEAD; otro método da 405. Las rutas usan la sintaxis de `URLPattern` de Netlify: `:n` es un solo segmento, así que `/api/entregas/:n` y `/api/entregas/:n/capitulos/:c` no chocan. Si una entrega publicada no tiene `fecha`, se usa `publicarEn`.
- **Verificación.** `tester` PASA en las tres partes: 348 tests en 31 archivos, contra la base en memoria, con cadenas marcadoras para comprobar que ningún texto ni título de un capítulo que no se puede leer aparece en ninguna respuesta; lint y build; `_redirects` igual. `revisor`: sin diferencias.
- **Falta comprobarlo en Netlify:** que `/api/portada` responda en `dev--acantilado.netlify.app` cuando la base de prueba esté migrada.
- **PR.** `feat: API pública (paso 2.3)`, para abrir a mano; mergeado en local a `dev`. No se publicó nada.

### El build de Netlify no baja el binario de MongoDB (rama `chore/mongoms-postinstall`)

- **Qué.** `netlify.toml` suma `MONGOMS_DISABLE_POSTINSTALL = "1"` en `[build.environment]`, para que el `npm install` del build no descargue el binario de MongoDB de `mongodb-memory-server`, que solo usan los tests (pedido de Enzo). Nota en `docs/backend.md` (sección "Tests"). En una máquina nueva el binario se baja la primera vez que corre `npm test`.
- **Verificación.** `tester` PASA (un test nuevo en `tests/netlify.test.js`; 349 tests), lint y build; `_redirects` igual. `revisor`: sin diferencias.
- **PR.** `chore: el build de Netlify no baja el binario de MongoDB`, para abrir a mano; mergeado en local a `dev`. No se publicó nada.

### Paso 2.4 · El sitio lee de la API (rama `feat/sitio-api`, mergeado después de la publicación del PR #2)

- **No se mergea a `dev` hasta que Enzo avise:** desde este paso el sitio lee el contenido de la API, así que `dev` no se puede publicar hasta que la base de producción esté migrada y la cuenta de Abril creada (`docs/flujo-git.md`). Enzo primero publica lo que hay en `dev` (la línea de Abril para el sábado).
- **Parte 1, la capa de contenido (`frontend`).** `src/contenido/api.js` (un solo `fetch`, `ErrorNoEncontrado` en 404), `index.js` asíncrono (`getPortada`, `getEntrega`, `getCapitulo`; fechas ISO a texto de Argentina, texto a LF), `src/hooks/useCarga.js` (cargando, listo, error y reintentar; sin loaders de React Router, porque la app usa `<Routes>` declarativo) y `EstadoCarga` ("Cargando…" y el error con "Probar de nuevo"). Los componentes de la portada reciben los datos por props. Proxy de Vite `/api` → `dev--acantilado.netlify.app`. Sale el `prebuild`. El build ya no incluye el texto de los capítulos.
- **Corrección en la parte 1.** `tester` encontró una contradicción de la spec: `docs/portada.md` usa el rango como título de las entregas sin título, y `docs/backend.md` no lo mandaba en las no publicadas. Ganó la spec visual: `/api/portada` ahora manda `rango` también en las programadas y no publicadas (`backend`, un intento), y `docs/backend.md` lo dice.
- **Parte 2, los estados (`frontend`).** Portada: entrega programada en gris, sin link, "Sale el …" y el mes. Índice de la entrega: capítulos no publicados en gris, sin link y sin título ("Sale el …", "Próximamente", "No disponible por ahora"). Pie: si el siguiente no se puede leer, "El capítulo N sale el …" o "El capítulo N todavía no está publicado", en gris y sin link; el fin de la entrega y el colofón solo en el último capítulo. Sale el estado `sin-escribir` (la spec lo da por eliminado).
- **Tests.** Los de la Fase 1, adaptados a la carga asíncrona con una API simulada (`tests/ayuda/api-simulada.js`), comprueban lo mismo que antes. Nuevos: carga, error y redirecciones (`tests/carga-api.test.jsx`), estados (`tests/estados-grises.test.jsx`), build sin texto (`tests/build-sin-texto.test.js`) y una integración con la base en memoria (`tests/integracion-api-real.test.jsx`, con un `globalSetup` que migra la base y arma las respuestas con los handlers reales): con la Entrega I, la portada, la entrega y los capítulos renderizan el mismo HTML que con los `.md`.
- **Verificación.** `tester` PASA en las dos partes: 399 tests en 34 archivos, lint y build; `_redirects` igual. `revisor`: sin diferencias; sus dudas (textos de carga, `docs/arquitectura.md` desactualizado) se resolvieron en los docs, y los textos de carga quedaron en "Esperando a Enzo".
- **Sin mirar en un navegador.** Con `npm run dev` el proxy lee de `dev--acantilado.netlify.app`, que necesita la base de prueba migrada.

### Publicación del PR #2 (17/12/2026, 21:22)

- **Qué se publicó.** Enzo mergeó `dev` en `main` con el pull request #2 desde GitHub: `main` quedó en `2ec6605`, con todo lo de `dev` hasta `0b91f2d` (la línea de Abril en "Dónde salió a la calle", la spec de la Fase 2, los pasos 2.1 a 2.3 y `MONGOMS_DISABLE_POSTINSTALL`).
- **Comprobado por Enzo en Netlify.** El deploy preview del PR salió bien con `MONGOMS_DISABLE_POSTINSTALL`. En producción la portada muestra la línea de "Dónde salió a la calle", `/capitulo/1` lleva a `/` y `/entrega/1` muestra el capítulo 1. `/api/salud` responde `{"ok":true}` en producción y en el preview (la regla de la SPA no le gana a las funciones). `/api/portada` responde en los dos con la estructura vacía y sin error: `MONGODB_URI` conecta; las bases están vacías porque los scripts todavía no se corrieron.
- **`dev` al día.** `git fetch` y `git merge --ff-only origin/main` en `dev`: avance rápido de `0b91f2d` a `2ec6605`.
- **Después de la publicación** entró a `dev` el paso 2.4 (`feat/sitio-api`): **desde ahora `dev` no se publica** hasta que Enzo corra los scripts en producción y Abril lo pruebe.
- **Decisiones de Enzo.** Para lo que estaba por confirmar (textos de los comentarios, malas palabras, el pie cuando el siguiente no está publicado y los valores elegidos) se usan las propuestas de Claude; Abril las revisa en el deploy de `dev`.

### Paso 2.5 · Acceso de Abril (rama `feat/panel-acceso`)

- **Parte 1, sesión (`backend`).** `netlify/lib/sesion.js` (`exigirSesion`, crear y borrar sesión; token de 32 bytes, en la base solo su SHA-256; cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/panel; Max-Age=604800`), `limites.js` (5 intentos cada 10 minutos por hash de IP + `SAL_LIMITES` + día; nunca se guarda la IP), `validar.js` (`Content-Type` JSON, `Origin` del sitio, 200 KB), `panel-sesion.js` (`POST`, `GET` y `DELETE /api/panel/sesion`) y `panel-contrasena.js` (`PUT /api/panel/contrasena`). Al quinto fallo seguido, 423 y bloqueo de 15 minutos; un acierto pone el contador en cero; el 401 no dice qué falló.
- **Parte 2, pantallas (`frontend`).** `src/panel/`, cargado aparte con `lazy` (un chunk propio que el sitio no carga): `/panel` (formulario), `/panel/cuenta` (cambiar la contraseña y salir), barra y menú plegable en el celular, `noindex` y título propio. Sin sesión, cualquier `/panel/*` va al formulario y vuelve después. Las secciones que todavía no existen dicen "Próximamente en el panel.". Ningún link del sitio lleva a `/panel`.
- **Decisiones técnicas.** 403 cuando el `Origin` no es el del sitio (sumado a la tabla de `docs/backend.md`). La cookie va por el encabezado `Set-Cookie` del `Response`, no por `context.cookies` (`investigador` confirmó en la documentación de Netlify que `context.ip` existe; para las cookies documenta `context.cookies`): a comprobar en el deploy de `dev`. Contraseña actual mala al cambiarla: 401 con su propio mensaje, sin cerrar la sesión. Textos del panel elegidos por Claude.
- **Verificación.** `tester` PASA en las dos partes: 466 tests en 37 archivos (incluye un build que comprueba que el panel sale en un chunk aparte), lint y build; `_redirects` igual. `revisor`: sin diferencias; sus sugerencias quedaron en `docs/backend.md` y en "Esperando a Enzo".
- **No cambia los scripts de la base.**
- **PR.** `feat: acceso de Abril (paso 2.5)`, para abrir a mano; mergeado en local a `dev`. No se publicó nada.

### Paso 2.6 · Panel de entregas y capítulos (rama `feat/panel-entregas`)

- **Parte 1, API de entregas (`backend`).** Listar, crear, ver, editar, cambiar el estado o programarlo y borrar (`netlify/lib/entregas.js`, `panel-entregas.js`, `panel-entrega.js`, `panel-entrega-estado.js`).
- **Parte 2, API de capítulos (`backend`).** Crear, ordenar (los mismos números en otro orden), ver, autoguardado, estado, "Publicar cambios" en el momento o en una fecha, borrar, versiones (una cada 5 minutos como mucho, siempre al publicar o restaurar, las últimas 50), ver una versión y restaurarla al borrador. El autoguardado nunca cambia lo que ve el lector.
- **Parte 3, pantallas (`frontend`).** `/panel/entregas` y `/panel/entregas/:id`: datos (con la sugerencia de lectura a 230 palabras por minuto), estado, capítulos con Subir y Bajar (avisa si cambia el número de uno publicado, porque cambia su dirección) y borrar.
- **Parte 4, editor (`frontend`).** `/panel/capitulos/:id`: Cursiva, Separador de escena, autoguardado a los 2 segundos (reintenta si no hay conexión), estado, "Publicar cambios", historial con "Ver" y "Volver a esta versión", vista previa con el mismo componente del sitio, y borrar.
- **Decisiones técnicas** (anotadas en `docs/backend.md` y `docs/panel.md`):
  - Las fechas del panel van como `AAAA-MM-DDTHH:mm`, en hora de Argentina.
  - Publicar una entrega sin fecha le pone la de ese momento.
  - Un capítulo programado que nunca salió guarda una copia marcada en `publicado`, que la API pública nunca muestra.
  - Una entrega no se borra si tiene capítulos publicados, programados, pausados o que alguna vez salieron.
  - Un capítulo que ya salió y tiene comentarios no se borra.
  - Los textos del panel que faltaban en la spec los eligió Claude (`src/panel/textos.js`).
- **Tests intermitentes.** Con la suite completa en paralelo, un `findBy` podía pasar su segundo de espera. Se subió el tiempo de espera de los tests del sitio (`asyncUtilTimeout` 8 s, `testTimeout` 20 s).
- **Verificación.**
  - `tester` PASA en las cuatro partes y en las correcciones: 638 tests en 42 archivos, la suite completa tres veces seguidas, más lint y build.
  - `revisor` marcó dos diferencias con `docs/panel.md`: ver cada versión y la sugerencia de lectura. Se corrigieron, junto con el texto "Sin conexión: no se guardó" exacto y el aviso de cambios sin publicar, que ahora sale solo cuando hay diferencias.
- **No cambia los scripts de la base.**
- **PR.** `feat: panel de entregas y capítulos (paso 2.6)`, para abrir a mano. Mergeado en local a `dev`. No se publicó nada.

### Paso 2.7 · Comentarios (rama `feat/comentarios`)

- **Parte 1, API (`backend`).** `POST /api/comentarios`:
  - si el campo trampa viene lleno, responde 202 y no guarda nada;
  - el nombre va de 1 a 60 caracteres y el comentario de 1 a 2000;
  - filtra malas palabras (lista propia en `netlify/lib/malas-palabras.js`, sin mayúsculas ni tildes y por palabra entera);
  - acepta como mucho 50 pendientes por capítulo y 3 cada 10 minutos por hash de IP (nunca se guarda la IP);
  - nace pendiente.

  La moderación está en `GET` y `PUT /api/panel/comentarios`. Solo se destacan comentarios aprobados, y al rechazarlo se saca el destacado. La lectura pública (aprobados del capítulo y destacados de la portada) ya existía desde el 2.3.
- **Parte 2, en el capítulo (`frontend`).** Los aprobados (texto plano) y el formulario, al final de cada capítulo, incluido el 1 en la página de la entrega. Si falla, no se pierde lo escrito.
- **Parte 3, en el panel (`frontend`).** `/panel/comentarios` con Pendientes, Aprobados y Rechazados, y los botones Aprobar, Rechazar y Destacar. En el menú, "Comentarios (N)".
- **Parte 4, en la portada (`frontend` y `backend`).** "Lo que dicen los lectores", entre "Las entregas" y la caja, como mucho 6. El link va a `#cap1` cuando es el primer capítulo de la entrega. Para eso la API manda `capitulo.primero`, calculado igual que el sitio (`tester` encontró un caso borde y `backend` lo corrigió en un intento).
- **Decisiones técnicas:**
  - La cantidad de pendientes va en el encabezado `X-Pendientes`.
  - Aprobados y rechazados se muestran del más nuevo al más viejo.
  - En la lista del panel, el capítulo aparece sin link porque la API no trae su id.
  - La lista de malas palabras es conservadora y queda para que la revisen Enzo y Abril.
  - Los textos del panel que faltaban los eligió Claude.
- **Verificación.** `tester` dio PASA en las cuatro partes: 733 tests en 46 archivos, más lint y build. `revisor` no encontró diferencias.
- **No cambia los scripts de la base:** los índices de `comentarios` ya estaban.
- **PR.** `feat: comentarios (paso 2.7)`, para abrir a mano. Mergeado en local a `dev`. No se publicó nada.

### Paso 2.8 · Estadísticas (rama `feat/estadisticas`)

- **Parte 1, API (`backend`).**
  - `POST /api/estadisticas` cuenta visitas (portada o capítulo), lecturas y avance de 25, 50, 75 y 100 %, sumados por destino y día de Argentina.
  - `PUT /api/likes/:capitulo` suma o resta, y nunca baja de cero.
  - `GET /api/panel/estadisticas` arma el resumen.
  - Avisos y likes comparten un límite de 120 cada 10 minutos por hash de IP. Pasado el límite, responden 204 sin sumar. No se guarda ninguna IP ni nada que identifique al lector.
  - `GET /api/panel/entregas/:id` trae los números de cada capítulo.
  - Borrar un capítulo o una entrega borra también sus estadísticas y likes.
- **Parte 2, navegador (`frontend`).**
  - `src/estadisticas/` cuenta la visita a los 10 segundos y la lectura a los 30, si además el lector bajó al 25 %. Con la página oculta el tiempo no corre.
  - Cada cosa cuenta una vez por navegador, destino y día. `localStorage` guarda solo qué contó y qué día. Los avisos no llevan cookies ni referrer.
  - El botón de like (un corazón, sin número) va al final de cada capítulo, antes de los comentarios.
- **Parte 3, panel (`frontend`).** `/panel/estadisticas` (resumen y lista por capítulo con el avance) y 👁 📖 ♥ al lado de cada capítulo en la pantalla de la entrega.
- **Parte 4.** `index.html` sin Google Analytics. GoatCounter queda.
- **Verificación.**
  - `tester` dio PASA en las cuatro partes y en la corrección: 828 tests en 51 archivos.
  - `revisor` marcó una diferencia: `PUT /api/likes` respondía 404 si el capítulo no se podía leer, y la spec dice 204. Se corrigió y volvió a pasar por `tester`.
- **No cambia los scripts de la base:** el índice de `estadisticas` ya estaba.
- **PR.** `feat: estadísticas (paso 2.8)`, para abrir a mano. Mergeado en local a `dev`. No se publicó nada.

### Paso 2.9 · Portada y lugares (rama `feat/panel-portada`)

- **Parte 1, API (`backend`).**
  - `GET` y `PUT /api/panel/portada`: los textos de Abril, con todos obligatorios, el concepto en dos párrafos y solo recorte de bordes. Cambia lo que devuelve `GET /api/portada` enseguida.
  - `/api/panel/lugares`: listar, agregar, editar, borrar y ordenar. El detalle es opcional y la fecha es texto libre. Hay un tope de 100 lugares.
  - `/api/panel/lugares/orden` tiene función propia, y la de `/:id` la excluye con `excludedPath`. La documentación de Netlify no define cuál gana cuando dos paths se pisan, así que no dependemos de eso.
- **Parte 2, pantalla (`frontend`).** `/panel/portada`, con el formulario de los textos y la lista de lugares (Agregar, Editar, Borrar, Subir y Bajar). Los textos que no son de Abril siguen en `src/data/textos.js`.
- **Decisiones técnicas.**
  - Largos máximos: 300 y 2000 para los textos; 200, 300 y 50 para lugar, detalle y fecha.
  - Con la base sin portada, el formulario sale vacío. La migración la carga.
  - `src/panel/Proximamente.jsx` quedó sin uso; se puede borrar en el cierre.
- **Verificación.** `tester` PASA en las dos partes: 873 tests en 54 archivos. `revisor`, sin diferencias. Sugirió una ayuda sobre la cursiva (`*texto*`) en el concepto y en la introducción de los lugares; va a la guía del 2.10.
- **No cambia los scripts de la base.**
- **PR.** `feat: portada y lugares en el panel (paso 2.9)`, para abrir a mano. Mergeado en local a `dev`. No se publicó nada.

### Paso 2.10 · Cierre y guía para Abril (rama `chore/cierre-fase-2`)

- **Guía para Abril.** `docs/guia-abril.md` explica el panel en lenguaje simple: entrar, entregas y capítulos, la cursiva (`*texto*`) y el separador de escena, programar y publicar, versiones, comentarios, estadísticas, portada y lugares, y la cuenta. `contenido/LEEME.md` ahora la nombra: desde la Fase 2 el texto se edita en el panel.
- **README.** `README.md` y `README.es.md` cuentan la Fase 2: comentarios, like, estadísticas sin cookies, el panel, la base, los scripts, el stack y la estructura.
- **Revisión de la Fase 2 completa (`revisor`, desde `2ec6605`).** Las 29 funciones cubren la API pública y la del panel. No falta ningún endpoint. Ninguna pantalla del panel sigue en "Próximamente". La sesión, el control de Origin, `no-store`, la cookie y el hash de IP están como dice `docs/backend.md`. Se cumplen las reglas de `CLAUDE.md`: las rutas viejas, `_redirects` sin cambios, `contenido/` intacto, nada de "sorteo" y nada de decoración. Marcó tres cosas:
  - el código muerto: se borró `src/panel/Proximamente.jsx` y la clave `proximamente` del panel. `frontend` no puede borrar archivos, así que el archivo lo sacó la sesión principal con `git rm`;
  - los textos de comentarios "a confirmar": quedan como están, porque Enzo decidió usar la propuesta. Ahora figuran en "Probar el panel en el deploy de `dev`" y `docs/contenido.md` lo aclara;
  - esta entrada y el resumen.
- **Aclaración.** Las entradas del 2.5 dicen que las secciones del panel mostraban "Próximamente". Desde el 2.9 ya no queda ninguna.
- **Verificación.** `tester` PASA. Con el test nuevo `tests/panel-sin-proximamente.test.js` son 929 tests en 56 archivos, en dos corridas, y lint y build pasan.
- **No cambia los scripts de la base.**
- **PR.** `chore: cierre de la Fase 2 y guía para Abril (paso 2.10)`, para abrir a mano. Mergeado en local a `dev`. No se publicó nada.

## Resumen para la mañana

(Lo completa el último paso, o antes si algo frena el trabajo.)

**La Fase 2 está terminada y en `dev` (19/12/2026, madrugada), sin publicar.** Los pasos 2.4 a 2.10 están mergeados en `dev` y subidos:
- el sitio lee de la API;
- Abril tiene su panel (entregas, capítulos con autoguardado y versiones, comentarios, estadísticas, portada y lugares, y su cuenta) y una guía en `docs/guia-abril.md`;
- los lectores pueden comentar y dar like;
- las estadísticas son propias, sin cookies ni Google Analytics.

Son 929 tests y `revisor` no marcó nada pendiente en la Fase 2 completa. La sesión se cortó dos veces por el límite de uso y se retomó sin perder nada.

**Te toca, en este orden:**
1. Cargar `SAL_LIMITES` y activar el branch deploy de `dev`.
2. Correr los scripts de la base: primero en prueba, después en producción, y crear la cuenta de Abril. Los comandos están en "Esperando a Enzo". Ningún paso cambió los scripts.
3. Probar con Abril en `dev--acantilado.netlify.app/panel`, con la lista de "Probar el panel en el deploy de `dev`". Ahí van los textos que eligió Claude (el panel, los comentarios, `Cargando…`, `Probar de nuevo`) y la lista de malas palabras. Algunos nombres del panel pueden sonar raros, como Colofón, Rango o Likes.
4. Recién después, mergear `dev` a `main` y publicar. Hasta entonces **`dev` no se publica**.

**Opcional:**
- los PR de los pasos 2.5 a 2.10 se abren a mano porque `gh` no está instalado. Ya están mergeados en `dev`;
- `X-Robots-Tag` para `/panel/*`;
- `npm audit`;
- las reglas de `.claude/settings.json` de la rama `chore/publicar`, que siguen sin mergear.

**(Anterior) Paso 2.9 en `dev` (19/12/2026), sin publicar.** Abril ya puede editar los textos de la portada y los lugares desde el panel. 873 tests pasan. `dev` sigue sin poder publicarse hasta que corras los scripts en producción y Abril lo pruebe. Sigo con el 2.10 (guía para Abril y cierre de la Fase 2).

**(Anterior) Paso 2.8 en `dev` (18/12/2026, noche), sin publicar.** Hay estadísticas propias sin cookies (visitas, lecturas, hasta dónde se lee y likes), que Abril ve en el panel. Google Analytics salió de `index.html`. 828 tests pasan. `dev` sigue sin poder publicarse hasta que corras los scripts en producción y Abril lo pruebe. Sigo con el 2.9 (portada y lugares en el panel).

**(Anterior) Paso 2.7 en `dev` (18/12/2026, noche), sin publicar.** Los lectores ya pueden dejar comentarios al final de cada capítulo. Abril los modera y destaca desde el panel, y los destacados salen en la portada. 733 tests pasan. `dev` sigue sin poder publicarse hasta que corras los scripts en producción y Abril lo pruebe. Sigo con el 2.8 (estadísticas).

**(Anterior) Paso 2.6 en `dev` (18/12/2026, noche), sin publicar.** Abril ya puede crear entregas y capítulos, escribir con autoguardado, programar, publicar y volver a versiones anteriores desde el panel. 638 tests pasan. Anoche la sesión se cortó un rato por el límite de uso, y se retomó sin perder nada. `dev` sigue sin poder publicarse hasta que corras los scripts en producción y Abril lo pruebe. Sigo con el 2.7 (comentarios).

**Actualización: paso 2.5 en `dev` (17/12/2026, noche), sin publicar.** Abril ya puede entrar al panel, cambiar la contraseña y salir (las secciones de contenido todavía dicen "Próximamente"). 466 tests pasan. `dev` sigue sin poder publicarse hasta que corras los scripts en producción y Abril lo pruebe. Sigo con el 2.6.

**Actualización (17/12/2026, noche): publicado el PR #2 y el paso 2.4 en `dev`.** `main` está en `2ec6605` (lo comprobaste en Netlify). Después entró a `dev` el paso 2.4: el sitio lee el contenido de la API, así que **`dev` ya no se puede publicar** hasta que corras los scripts en producción (comandos en "Esperando a Enzo") y Abril lo pruebe. El paso 2.5 está en curso en `feat/panel-acceso` (la sesión de Abril ya pasó `tester`); sigo con 2.5 a 2.10, uno por vez.

**Actualización: paso 2.3 de la Fase 2 (17/12/2026), en `dev`, sin publicar. Frené antes del 2.4, como pediste.** La API pública lee de la base: `/api/portada`, `/api/entregas/:n` y `/api/entregas/:n/capitulos/:c`, con los estados, la publicación programada y el borrador de cambios; nunca manda un texto o un título que no se puede leer. 348 tests pasan; `revisor` sin diferencias. **Te toca, antes del 2.4:** cargar `SAL_LIMITES`, correr los scripts de la base (comandos en "Esperando a Enzo") y, con la base de prueba migrada, abrir `dev--acantilado.netlify.app/api/salud` y `/api/portada`. `dev` todavía puede publicarse: el sitio no lee la API hasta el 2.4.

**Actualización: paso 2.2 de la Fase 2 (17/12/2026), en `dev`, sin publicar.** Los scripts de la base: índices, migración (el texto de Abril se verifica byte a byte) y la cuenta de Abril. Se prueban contra una base en memoria (MongoDB 7.0.14: la 8.3 no arranca en este Windows 10). **Te toca:** cargar `SAL_LIMITES` en Netlify y correr los scripts con los comandos de "Esperando a Enzo" ("Correr los scripts de la base"), primero en prueba y después en producción. `dev` sigue pudiendo publicarse: el sitio todavía no lee la base.

**Actualización: paso 2.1 de la Fase 2 (17/12/2026), en `dev`, sin publicar.** La base del backend: dependencias, conexión a Mongo reutilizada, respuestas, estados, fechas y `GET /api/salud`. 214 tests pasan. Antes del paso 2.2 necesito de vos: la base en Atlas, las variables en Netlify, el deploy de `dev` (y mirar ahí `/api/salud`) y decidir cómo se baja el binario de MongoDB para los tests. **`dev` sigue listo para publicar:** las funciones nuevas no tocan el sitio, y en producción `/api/salud` responde sin base.

**Actualización: las decisiones de Abril (17/12/2026), en `dev`, sin publicar.** Los capítulos 1 y 3 siguen sin título y no hay entregas nuevas (las dos cosas, desde el panel); "Dónde salió a la calle" ya tiene la línea "*Acantilado* se reparte en mano. Estos son los lugares donde estuvo.". 171 tests, lint y build pasan. **`dev` está listo para publicar**: sobre lo publicado (`15c9d9e`) suma esa línea y la spec de la Fase 2 (solo docs). Lo resuelto quedó marcado en "Esperando a Enzo".

**Actualización: spec de la Fase 2 (17/12/2026), en `dev` (no publicada; es solo documentación).** Detalle en la Bitácora.

- **Qué hay:** `docs/backend.md`, `docs/panel.md`, `docs/comentarios.md` y `docs/estadisticas.md`, los docs de siempre actualizados, el agente `backend` y la Fase 2 en `docs/plan.md`, en 10 pasos con su test.
- **Qué necesito de vos antes del paso 2.2:** crear la base en Atlas (dos bases y un usuario), cargar `MONGODB_URI` y `SAL_LIMITES` en Netlify (Production y Branch deploys) y activar el deploy de `dev`. El paso 2.1 no depende de eso.
- **Qué tenés que confirmar (vos o Abril):** los textos del formulario de comentarios, la lista de malas palabras, el pie cuando el capítulo siguiente no está publicado y los valores que elegí (todo en "Esperando a Enzo").
- **Sigue pendiente:** `chore/publicar`, sin mergear, espera tu cambio de `.claude/settings.json`.

**Publicado el 17/12/2026:** `main` está en `15c9d9e` (PR #1), con todo lo de `dev`. `dev` quedó en el mismo commit. `chore/publicar` espera el cambio de `.claude/settings.json`.

**Actualización: el primer capítulo en la página de la entrega (17/12/2026), publicado con el PR #1.** Detalle en la Bitácora.

- **`/entrega/1`** muestra la portadilla, el índice y debajo el capítulo 1 completo, que cierra con "Continúa en el capítulo 2 →", como `Lectura.dc.html`. "Capítulo 1" del índice baja hasta él; `/entrega/1/capitulo/1` lleva a `/entrega/1`. Los capítulos 2 y 3 siguen en sus páginas, sin cambios. `/capitulo/3` sigue llevando a la portada.
- **Netlify.** `netlify.toml` y el badge en los README. Mirá en el primer deploy que Netlify acepte Node 24.
- **`main`.** Publicado con el PR #1: `main` está en `15c9d9e`.
- **Verificación.** 168 tests, lint y build pasan; `revisor` sin diferencias. Sigue sin mirarse en un navegador.
- **PR para abrir a mano:** `feat/capitulo-1-en-entrega` (ya mergeada en `dev`).

**Antes: correcciones de la Fase 1 (17/12/2026), en `dev` y en `main`.** Detalle en la Bitácora. Lo de la página de la entrega de este punto quedó reemplazado por la actualización de arriba.

- **Un capítulo por página.** `/entrega/1` era la portada de la entrega (portadilla e índice); cada capítulo estaba en `/entrega/1/capitulo/1`, `2` y `3`, y cierra con "Continúa en el capítulo N →". El 3 cierra con el fin de la entrega y el colofón. La vista arranca arriba al cambiar de página. `/capitulo/3` (los QR) sigue llevando a la portada, y `_redirects` no cambió.
- **El texto final.** Los capítulos 1 a 3 son los de la maqueta de Abril, extraídos con `scripts/extraer-maqueta.mjs` y verificados contra la maqueta. Los "10 minutos de lectura" siguen valiendo (2.286 palabras). El script viejo de migración ya no escribe nada si no se lo pide explícitamente.
- **Instagram.** Los dos botones dicen "Seguime en Instagram"; el link es el mismo.
- **Verificación.** 155 tests, lint y build pasan; `revisor` sin diferencias. Sigue sin mirarse en un navegador: para verlo, `/entrega/1` y sus tres capítulos.
- **PR para abrir a mano:** `feat/correcciones` (ya mergeada en `dev`).

El resumen de abajo es el del cierre de la Fase 1; lo único que cambió de "Qué necesita tu OK" es que el texto final de Abril ya está.

Sesión del 17/12/2026 (la segunda; la primera frenó por permisos, ver la Bitácora).

- **Qué quedó hecho: la Fase 1 completa, pasos 0 a 8.** Cada paso en su rama, parte por parte, con `tester` en PASA antes de cada commit y `revisor` sin diferencias antes de cada merge. Todo está en `dev` (local y en GitHub); `main` no se tocó y no se publicó nada.
  - El sitio viejo está en `src/legacy/`, sin rutas.
  - El texto de los capítulos 1 a 3 está en `contenido/entrega-1/*.md`, idéntico al del sitio viejo salvo una línea en blanco después del `***` del capítulo 2 (la pide el formato). El build se frena si falta un `.md`.
  - Portada (`/`) y entrega (`/entrega/1`) según la spec; `/capitulo/*` y cualquier otra ruta llevan a la portada (en `_redirects`, con 302, y en React Router).
  - 133 tests automáticos con Vitest; `npm run lint`, `npm run build` y `npm test` pasan.
  - README en los dos idiomas, al sitio nuevo.
- **Cómo verlo.** `git switch dev`, `npm install` y `npm run dev`, y abrir `/`, `/entrega/1` y `/capitulo/3`. **Nadie lo miró en un navegador todavía**: conviene hacerlo antes de publicar, sobre todo con el celular o a 360px. El detalle de cada paso está en la Bitácora.
- **Los pull requests.** `gh` no está instalado, así que, como pide `docs/flujo-git.md`, cada paso se mergeó en local a `dev` con `--no-ff` y se subieron las ramas. No hay PR abiertos: si los querés como registro, se pueden abrir a mano desde las ramas (`chore/contexto-claude`, `chore/legacy`, `chore/tests`, `feat/contenido`, `feat/base-visual`, `feat/rutas-qr`, `feat/portada`, `feat/entrega`, `chore/cierre-fase-1`), aunque ya van a figurar como mergeadas en `dev`.
- **Qué necesita tu OK (resumen de "Esperando a Enzo").**
  - Antes del sábado 19: mirar el sitio en un navegador; ver en Netlify cómo se publica; mergear `dev` a `main` y publicar; después, probar `acantilado.netlify.app/capitulo/3`.
  - De Abril: los títulos de los capítulos 1 y 3, si van entregas "todavía no escritas" y la línea de introducción de "Dónde salió a la calle".
  - Tuyas, sin apuro: métricas y privacidad (resuelto en el paso 2.8: Google Analytics salió de `index.html` en `dev`), qué QR se escanea, Abril como colaboradora, los nombres de los botones de GitHub en `contenido/LEEME.md`, el crédito de Pexels, instalar `gh` si querés PR automáticos y las 11 vulnerabilidades de `npm audit`.
- **Qué no se pudo hacer y por qué.** Nada de la Fase 1 quedó sin hacer. Lo único que no se verificó es lo que necesita un navegador (cómo se ve) y la redirección real de Netlify, que se comprueba recién después de publicar.
