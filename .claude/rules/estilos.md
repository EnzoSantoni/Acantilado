---
paths:
  - "src/**/*.{jsx,css}"
  - "index.html"
---

# Estilos

- Antes de tocar estilos, leé `docs/diseno.md`.
- Tailwind CSS 4: los tokens van en `@theme`, dentro de `src/index.css`; no hay `tailwind.config.js`. Para los valores exactos de la spec, usá valores arbitrarios (`text-[92px]`, `tracking-[0.22em]`) cuando no haya una utilidad igual.
- En los componentes usá los tokens de color, no hex sueltos.
- Sin bordes redondeados, sin sombras, sin texturas, sin sepia.
- Nada de texto "en gris" más claro que #6B625A, ni `opacity` para apagar texto.
- Celular primero: pensá en 360px de ancho antes que en 1280px.
- No edites nada dentro de `src/legacy/`.
