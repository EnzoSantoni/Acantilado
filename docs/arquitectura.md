# Arquitectura

## Qué es

Una SPA estática en React y Vite, publicada en Netlify. En la Fase 1 no hay backend: el texto viaja en el bundle.

**Desde la Fase 2** hay backend: funciones de Netlify en Node (`netlify/functions/`) y una base en MongoDB Atlas. Todo el contenido (entregas, capítulos, textos de la portada y lugares) sale de la base a través de la API, y Abril lo maneja desde el panel (`/panel`). Detalle en `docs/backend.md`; ver también `docs/panel.md`, `docs/comentarios.md` y `docs/estadisticas.md`.

## Publicación

Cada push a `main` publica el sitio en Netlify, con la configuración de `netlify.toml` en la raíz: `npm run build`, carpeta `dist/` y `NODE_VERSION = "24"`. Las redirecciones no van ahí: siguen en `public/_redirects`.

Desde la Fase 2, la rama `dev` también se publica, como branch deploy, en `dev--acantilado.netlify.app`, con su backend y la **base de prueba**; `main` usa la de producción. La conexión (`MONGODB_URI`) y `SAL_LIMITES` se cargan en el panel de Netlify, con un valor para Production y otro para Branch deploys, nunca en `netlify.toml`: las funciones no ven las variables de ese archivo. `netlify.toml` suma `[functions] directory = "netlify/functions"`. Por eso nadie toca `main` salvo Enzo (ver `docs/flujo-git.md`).

## Stack (versiones instaladas)

React 19 · Vite 8 · React Router 8 (`react-router`) · Tailwind CSS 4 (`@tailwindcss/vite`) · React Compiler (preset de Babel en `vite.config.js`). JavaScript. Node 22.22 o superior. En la Fase 1 se suman `react-markdown` y `remark-breaks`.

## Carpetas al terminar la Fase 1

```text
contenido/                 texto de la novela (lo edita Abril)
  LEEME.md
  entrega-1/capitulo-1.md …
docs/                      contexto para Claude
public/_redirects          redirecciones de Netlify
scripts/                   migración de capítulos y validación del contenido
tests/                     tests automáticos (los escribe el agente tester)
src/
  main.jsx, App.jsx        punto de entrada y rutas
  index.css                Tailwind y tokens (@theme)
  data/entregas.js         metadatos de entregas y lugares
  contenido/               capa de contenido: la única puerta al texto
  pages/                   Portada.jsx, Entrega.jsx
  components/              piezas de la UI, por sección
  utils/                   romanos.js y otras utilidades
  legacy/                  el sitio viejo, sin borrar y sin rutas
  assets/img/favicon.png   se queda donde está (lo usa index.html)
referencia/                material del sitio viejo (Canva)
```

## Carpetas que suma la Fase 2

```text
netlify/
  functions/               una función por grupo de endpoints (portada, entregas, comentarios, estadísticas, panel-*)
  lib/                     código común: conexión a Mongo, estados, sesión, validaciones, malas palabras
scripts/                   + crear-indices, migrar-a-base y crear-cuenta
tests/backend/             tests del backend, con una base en memoria
src/
  contenido/               pasa a leer de la API (la misma puerta para los componentes)
  estadisticas/            avisos de visitas, lecturas, avance y likes
  panel/                   el panel de Abril (se carga aparte)
contenido/                 queda como archivo del texto de la Entrega I: la fuente pasa a ser la base
```

## Rutas

| Ruta | Qué hace |
|---|---|
| `/` | Portada |
| `/panel` y `/panel/*` | Panel de Abril (Fase 2), sin links desde el sitio: `docs/panel.md` |
| `/api/*` | La API (Fase 2), funciones de Netlify: `docs/backend.md` |
| `/entrega/:n` | Página de la entrega: portadilla, índice de capítulos y el primer capítulo completo. Si `n` no existe o no está publicada, redirige a `/` |
| `/entrega/:n/capitulo/:c` | Un capítulo de la entrega, del segundo en adelante, en su propia página. Si la entrega no existe o no está publicada, redirige a `/`; si `c` no es un capítulo de esa entrega, o es el primero (que vive en `/entrega/:n`), a `/entrega/:n` |
| `/capitulo/:numero` | Ruta de los QR viejos: redirige a `/` |
| cualquier otra | Redirige a `/` |

La ruta de los capítulos va anidada en la entrega y **nunca empieza con `/capitulo/`**: ese prefijo es de los QR viejos y la regla de `_redirects` lo manda a la portada. Esa regla no se toca. Al cambiar de página, la vista arranca arriba de todo (salvo si la URL trae un ancla, como `/#calle` o `#cap1`). Detalle de las páginas en `docs/entrega.md`.

## Redirección de los QR viejos (dos capas)

El sitio viejo tenía una sola ruta dinámica, `/capitulo/:numero` (ver `src/legacy/`), y los QR apuntan a `/capitulo/1` … `/capitulo/6`.

1. **Servidor (Netlify).** En `public/_redirects`, la regla de los QR va **antes** que la de la SPA, porque Netlify aplica la primera regla que coincide:

   ```text
   /capitulo/*  /  302
   /*           /index.html  200
   ```

   Va 302 (temporal) y no 301: el navegador guarda los 301, y si algún día se reactiva el recorrido viejo esos celulares seguirían redirigiendo.

2. **Cliente (React Router).** La ruta `/capitulo/:numero` renderiza `<Navigate to="/" replace />`. Cubre `npm run dev` (Vite no lee `_redirects`) y cualquier caso en que la regla del servidor no aplique.

Netlify lee `_redirects` desde la carpeta que se publica (`dist/`), y Vite copia ahí `public/_redirects` en cada build. Esto se comprueba de verdad recién en Netlify: queda en la lista de chequeos de Enzo.

## Tests

Los tests viven en `tests/` y corren con `npm test` (Vitest con React Testing Library y jsdom, si es compatible con Vite 8; si no, scripts de Node: ver el paso 2 de `docs/plan.md`). Prueban comportamiento visible: textos exactos, links, rutas, redirecciones y que cada capítulo se renderice.

Desde la Fase 2, los tests del backend viven en `tests/backend/` y corren **sin conexión a Atlas**, con una base en memoria (`mongodb-memory-server`): ver "Tests" en `docs/backend.md`. Los tests del sitio no llaman a la API de verdad: la simulan.

## Capa de contenido

Los componentes nunca importan los `.md` ni `entregas.js` directo: pasan por `src/contenido/`.

- `getEntregas()`: todas las entregas, en orden, para el índice.
- `getEntrega(numero)`: una entrega con sus capítulos cargados (`{ ...metadatos, capitulos: [{ numero, titulo, texto }] }`), o `null` si no existe o no está publicada.

Lee los `.md` con `import.meta.glob` y `query: '?raw'` (chequeá la sintaxis en la documentación de Vite 8).

**Validación:** `scripts/validar-contenido.mjs` corre solo antes de cada build (`"prebuild"` en `package.json`) y frena el build, con un mensaje claro en español, si falta un `.md` que figura en `entregas.js` o si se repite un número de entrega. Mejor un build que falla que una entrega rota publicada.

Por qué una capa: para que el día que el texto venga de una API (el panel de Abril) ese cambio no toque los componentes.

**Desde la Fase 2 (paso 2.4)** lo de arriba queda como historia de la Fase 1: la capa lee de la API (`GET /api/portada`, `/api/entregas/:n` y `/api/entregas/:n/capitulos/:c`) en vez de los `.md`, con un solo punto de `fetch` (`src/contenido/api.js`). Sus funciones son asíncronas (`getPortada()`, `getEntrega(n)` y `getCapitulo(n, c)`, que dan `null` ante un 404) y las páginas muestran un estado de carga y uno de error. Los `.md` y `entregas.js` quedan solo como origen de la migración, y `validar-contenido.mjs` sale del `prebuild` (la validación pasa a la API y al panel).

## El sitio viejo

Todo su código se mueve a `src/legacy/` (componentes, layout, páginas, datos, utils, imágenes de capítulos y su `index.css`), con `git mv`, sin borrar nada y sin rutas que lo usen. Además:

- El formulario oculto `carta` de `index.html` (Netlify Forms) queda como está.
- Los scripts de métricas de `index.html` (Google Analytics y GoatCounter) quedan como están: hay una decisión pendiente en `docs/progreso.md`.
- `<html>` en `index.html` tiene clases del sitio viejo (`scroll-pt-header`): se reemplazan por lo que necesite el sitio nuevo.
- Las dependencias que solo usa el sitio viejo (Font Awesome, SweetAlert2, Axios, Lucide) quedan instaladas.

## Convenciones

- Componentes en PascalCase, uno por archivo, con nombres en español como el resto del repo.
- Ningún texto de la novela en el JSX. Los textos fijos del sitio (rótulos, botones, párrafos de la portada) van en un solo archivo de textos o en los metadatos: elegí uno y sé consistente.
- Commits: Conventional Commits en español (`feat: portada con índice de entregas`).

## Fase 2

Backend, base de datos, panel de Abril, comentarios y estadísticas propias: pasos en `docs/plan.md`. Además, **se saca Google Analytics de `index.html`** porque usa cookies; GoatCounter, que no usa cookies, queda (ver `docs/estadisticas.md`).
