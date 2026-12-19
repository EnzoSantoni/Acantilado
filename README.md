[![Netlify Status](https://api.netlify.com/api/v1/badges/313a3a11-dd24-46c5-90f7-61eb348f9544/deploy-status)](https://app.netlify.com/projects/acantilado/deploys)

# Acantilado

🌐 [Versión en español](README.es.md)

Site for **Acantilado**, the novel by Abril Novoa, published **in installments** while it is being written, like nineteenth-century novels: one installment per month, with two or three chapters each.

🔗 **Live site:** https://acantilado.netlify.app

---

## About the project

An unfinished novel cannot be shown as if it were finished. In a serialized novel, though, an incomplete work is not a flaw: it is the format. The site is **an index of installments**: which ones are out (with their date), which one is next (and in what month), and which ones are not written yet.

- **Home (`/`):** introduction, installment index and the places where the novel went out on the street.
- **Installment (`/entrega/:n`):** the installment cover, with the title page, the chapter index and the full first chapter below.
- **Chapter (`/entrega/:n/capitulo/:c`):** from the second chapter on, one chapter per page, with a link to the next one and, on the last, the end of the installment and a colophon. The first chapter lives on the installment page.
- At the end of every chapter, a "liked it" button (no numbers shown) and readers' comments, which only appear once Abril approves them. Featured comments show on the home page.
- **Panel (`/panel`):** where Abril writes and publishes without touching code: installments, chapters (with autosave, versions and scheduled publishing), comments, the site's own stats and the home page texts. Nothing on the site links to it and search engines don't index it. The user guide (in Spanish) is [`docs/guia-abril.md`](docs/guia-abril.md).
- Designed mobile first (from 360 px wide), with high contrast and visible keyboard focus.
- No cookies and no Google Analytics: stats are the site's own and identify no one; GoatCounter still counts visits.

The site's interface and text are in Spanish.

## How to edit the text

Since Phase 2, the text of the novel, the installments, the comments and the home page texts live in a database (MongoDB Atlas) and are edited from the panel. How to use it: [`docs/guia-abril.md`](docs/guia-abril.md) (in Spanish). The files in `contenido/` and `src/data/entregas.js` remain as the source of the initial migration (`scripts/migrar-a-base.mjs`). Fixed interface texts are still in `src/data/textos.js`.

## Commands

```bash
npm install     # install dependencies
npm run dev     # development server (proxies /api to the dev deploy)
npm run build   # builds dist/
npm test        # automated tests
npm run lint    # code linting
```

Requires Node 22.22 or later (a React Router 8 requirement).

The build is written to `dist/` and includes `_redirects` (copied from `public/_redirects`). The backend functions live in `netlify/functions/` and Netlify deploys them with the site. Backend tests run against an in-memory MongoDB, never against Atlas.

Database scripts (Enzo runs them, with `MONGODB_URI` in the environment): `node scripts/crear-indices.mjs`, `node scripts/migrar-a-base.mjs` and `node scripts/crear-cuenta.mjs`. Details in `docs/backend.md`.

## The old QR codes

Printed QR codes and bookmarks point to routes of the previous site (`/capitulo/1` … `/capitulo/6`). Those routes keep working and **redirect to the home page**, in two layers: the `/capitulo/*` rule in `public/_redirects` and a React Router route that renders `<Navigate to="/" replace />`. The site URL can never change. Details in `docs/arquitectura.md`.

## Tech stack

| Technology | Purpose |
|---|---|
| **React 19** | component-based UI |
| **Vite 8** | dev server and build |
| **React Router 8** | routing |
| **Tailwind CSS 4** | styling, with tokens in `@theme` (`src/index.css`) |
| **react-markdown** | rendering the chapter text |
| **Netlify Functions** | the backend (`/api/…`) |
| **MongoDB Atlas** (`mongodb` driver) | the database |
| **bcryptjs** | the panel password |
| **Vitest** and **mongodb-memory-server** | tests |

## Project structure

```
contenido/      original text of Installment I (migration source)
docs/           project documentation (and Abril's guide)
netlify/
├── functions/    the backend: public and panel API
└── lib/          shared code: database, session, validation, states
public/         _redirects
scripts/        indexes, migration and Abril's account
tests/          automated tests (site and backend)
src/
├── pages/        Portada, Entrega, Capítulo
├── components/   UI pieces
├── contenido/    content layer: reads from the API
├── estadisticas/ the site's own stats, no cookies
├── panel/        Abril's panel (loaded separately)
├── data/         fixed texts and migration data
├── utils/        utilities
├── legacy/       the previous site, with no routes
└── index.css     Tailwind and tokens
```

## The previous version

The original site handed out the novel chapter by chapter through six QR codes posted around Buenos Aires. Each QR pointed to `/capitulo/:numero`, unlocked that chapter plus every previous one, and progress was stored in `localStorage`. It included a reader with a reading mode, an index with locked and unlocked chapters, a contact form through Netlify Forms and visit analytics.

Its code is kept in `src/legacy/`, not deleted and with no routes using it. It is not part of the site today.

## Credits

- **Novel and texts:** Abril Novoa.
- **Development:** Enzo Santoni.
