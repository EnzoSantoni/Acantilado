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
- Pensado primero para el celular (desde 360 px de ancho), con contraste alto y foco visible con el teclado.

## Cómo se edita el texto

El texto de la novela vive en `contenido/`, como archivos Markdown (uno por capítulo), y nunca dentro de los componentes. Corregir un capítulo es editar un archivo de texto. Las instrucciones paso a paso están en [`contenido/LEEME.md`](contenido/LEEME.md). Los metadatos de las entregas (títulos, fechas, estado) están en `src/data/entregas.js`.

## Comandos

```bash
npm install     # instala las dependencias
npm run dev     # servidor de desarrollo
npm run build   # valida el contenido y genera dist/
npm test        # tests automáticos
npm run lint    # revisión del código
```

Requiere Node 22.22 o superior (lo pide React Router 8).

El build sale en `dist/`, e incluye `_redirects` (copiado desde `public/_redirects`).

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
| **Vitest** | tests |

## Estructura

```
contenido/      texto de la novela (Markdown) y su LEEME
docs/           documentación del proyecto
public/         _redirects
scripts/        validación del contenido
tests/          tests automáticos
src/
├── pages/        Portada, Entrega
├── components/   piezas de la interfaz
├── contenido/    capa de contenido: la única puerta al texto
├── data/         metadatos de las entregas y textos fijos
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
