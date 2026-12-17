---
paths:
  - "netlify/**"
  - "tests/backend/**"
---

# Backend

- La spec es `docs/backend.md` (y `docs/panel.md`, `docs/comentarios.md` y `docs/estadisticas.md` según el tema). Lo escribe el agente `backend`.
- Funciones de Netlify con la sintaxis actual: `export default async (req, context) => Response` y `export const config = { path: "/api/…" }`. El código común va en `netlify/lib/`.
- Una conexión a Mongo por instancia, reutilizada entre invocaciones (`netlify/lib/db.js`).
- Cada función del panel llama a `exigirSesion(req)` antes de hacer nada.
- Nunca se guarda una IP: como mucho un hash con `SAL_LIMITES` que se borra solo a los 10 minutos.
- La API nunca manda texto ni título de un capítulo que no se puede leer. El estado efectivo sale solo de `netlify/lib/estados.js`.
- Fechas en UTC en la base; hora de Argentina para Abril y los lectores.
- Variables de entorno en el panel de Netlify, nunca en `netlify.toml` ni en el código.
- Los tests corren sin Atlas, con `mongodb-memory-server`.
