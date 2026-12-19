[![Netlify Status](https://api.netlify.com/api/v1/badges/313a3a11-dd24-46c5-90f7-61eb348f9544/deploy-status)](https://app.netlify.com/projects/acantilado/deploys)

# Acantilado

🌐 [English version](README.md)

Sitio de **Acantilado**, la novela de Abril Novoa, que sale **por entregas** mientras se escribe, como las novelas del siglo XIX: una entrega por mes, de dos o tres capítulos.

🔗 **Sitio en vivo:** https://acantilado.netlify.app

---

## De qué se trata

Una novela sin terminar no se puede mostrar como si lo estuviera. En una novela por entregas, en cambio, que falte parte de la obra no es un defecto: es el formato. El sitio es **un índice de entregas**: cuáles ya salieron (con su fecha), cuál viene (y en qué mes) y cuáles todavía no están escritas.

- **Portada (`/`):** presentación, índice de entregas y los lugares donde la novela salió a la calle.
- **Entrega (`/entrega/:n`):** la portada de la entrega, con la portadilla, el índice de capítulos y el primer capítulo completo debajo.
- **Capítulo (`/entrega/:n/capitulo/:c`):** del segundo en adelante, un capítulo por página, con el link al siguiente y, en el último, el fin de la entrega y un colofón. El primero vive en la página de la entrega.
- Al final de cada capítulo, un botón de "me gustó" (sin números a la vista) y los comentarios de los lectores, que se ven recién cuando Abril los aprueba. Los destacados salen en la portada.
- **Panel (`/panel`):** el lugar donde Abril escribe y publica sin tocar código: entregas, capítulos (con autoguardado, versiones y publicación programada), comentarios, estadísticas propias y los textos de la portada. No tiene links desde el sitio y no lo indexan los buscadores. La guía de uso está en [`docs/guia-abril.md`](docs/guia-abril.md).
- Pensado primero para el celular (desde 360 px de ancho), con contraste alto y foco visible con el teclado.
- Sin cookies ni Google Analytics: las estadísticas son propias, no identifican a nadie, y GoatCounter sigue contando visitas.

## Cómo se edita el texto

Desde la Fase 2, el texto de la novela, las entregas, los comentarios y los textos de la portada viven en una base de datos (MongoDB Atlas) y se editan desde el panel. Cómo usarlo: [`docs/guia-abril.md`](docs/guia-abril.md). Los archivos de `contenido/` y `src/data/entregas.js` quedan como el origen de la migración inicial (`scripts/migrar-a-base.mjs`). Los textos fijos de la interfaz siguen en `src/data/textos.js`.

## Comandos

```bash
npm install     # instala las dependencias
npm run dev     # servidor de desarrollo (pide /api al deploy de dev)
npm run build   # genera dist/
npm test        # tests automáticos
npm run lint    # revisión del código
```

Requiere Node 22.22 o superior (lo pide React Router 8).

El build sale en `dist/`, e incluye `_redirects` (copiado desde `public/_redirects`). Las funciones del backend están en `netlify/functions/` y las publica Netlify junto con el sitio. Los tests del backend corren sobre una base MongoDB en memoria, sin tocar Atlas.

Scripts de la base (los corre Enzo, con `MONGODB_URI` en el entorno): `node scripts/crear-indices.mjs`, `node scripts/migrar-a-base.mjs` y `node scripts/crear-cuenta.mjs`. Detalle en `docs/backend.md`.

## Los QR viejos

Hay códigos QR y señaladores impresos que apuntan a rutas del sitio anterior (`/capitulo/1` … `/capitulo/6`). Esas rutas siguen respondiendo y **redirigen a la portada**, en dos capas: la regla `/capitulo/*` de `public/_redirects` y una ruta de React Router que renderiza `<Navigate to="/" replace />`. La URL del sitio no puede cambiar nunca. Detalles en `docs/arquitectura.md`.

## Stack

| Tecnología | Uso |
|---|---|
| **React 19** | interfaz por componentes |
| **Vite 8** | entorno de desarrollo y build |
| **React Router 8** | rutas |
| **Tailwind CSS 4** | estilos, con tokens en `@theme` (`src/index.css`) |
| **react-markdown** | render del texto de los capítulos |
| **Netlify Functions** | el backend (`/api/…`) |
| **MongoDB Atlas** (driver `mongodb`) | la base de datos |
| **bcryptjs** | contraseña del panel |
| **Vitest** y **mongodb-memory-server** | tests |

## Estructura

```
contenido/      texto original de la Entrega I (origen de la migración)
docs/           documentación del proyecto (y la guía para Abril)
netlify/
├── functions/    el backend: API pública y del panel
└── lib/          código común: base, sesión, validaciones, estados
public/         _redirects
scripts/        índices, migración y cuenta de Abril
tests/          tests automáticos (sitio y backend)
src/
├── pages/        Portada, Entrega, Capítulo
├── components/   piezas de la interfaz
├── contenido/    capa de contenido: lee de la API
├── estadisticas/ estadísticas propias, sin cookies
├── panel/        el panel de Abril (se carga aparte)
├── data/         textos fijos y datos de la migración
├── utils/        utilidades
├── legacy/       el sitio anterior, sin rutas
└── index.css     Tailwind y tokens
```

## La versión anterior

El sitio original repartía la novela capítulo a capítulo mediante seis códigos QR pegados por Buenos Aires. Cada QR apuntaba a `/capitulo/:numero`, desbloqueaba ese capítulo y todos los anteriores, y el progreso se guardaba en `localStorage`. Incluía un lector con modo lectura, un índice con capítulos bloqueados y desbloqueados, un formulario de contacto con Netlify Forms y métricas de visitas.

Su código se conserva en `src/legacy/`, sin borrar y sin rutas que lo usen. Hoy no forma parte del sitio.

## Créditos

- **Novela y textos:** Abril Novoa.
- **Desarrollo:** Enzo Santoni.
