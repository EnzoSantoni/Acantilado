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
- Designed mobile first (from 360 px wide), with high contrast and visible keyboard focus.

The site's interface and text are in Spanish.

## How to edit the text

The text of the novel lives in `contenido/`, as Markdown files (one per chapter), and never inside components. Fixing a chapter means editing a text file. Step-by-step instructions are in [`contenido/LEEME.md`](contenido/LEEME.md) (in Spanish). Installment metadata (titles, dates, status) is in `src/data/entregas.js`.

## Commands

```bash
npm install     # install dependencies
npm run dev     # development server
npm run build   # validates the content and builds dist/
npm test        # automated tests
npm run lint    # code linting
```

Requires Node 22.22 or later (a React Router 8 requirement).

The build is written to `dist/` and includes `_redirects` (copied from `public/_redirects`).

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
| **Vitest** | tests |

## Project structure

```
contenido/      text of the novel (Markdown) and its LEEME
docs/           project documentation
public/         _redirects
scripts/        content validation
tests/          automated tests
src/
├── pages/        Portada, Entrega
├── components/   UI pieces
├── contenido/    content layer: the only door to the text
├── data/         installment metadata and fixed texts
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
