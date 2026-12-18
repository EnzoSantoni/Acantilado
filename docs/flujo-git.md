# Flujo de Git

Como en un equipo: `main` es lo publicado, `dev` es donde se integra el trabajo y cada tarea va en su propia rama.

Solo la sesión principal crea ramas y hace commits, push, pull requests y merges. Los agentes trabajan sobre la rama que ya está creada (en el paso 1, `frontend` usa `git mv` para mover archivos sin perder el historial).

## Ramas

- `main`: lo publicado. Cada push a `main` publica el sitio en Netlify (config en `netlify.toml`: `npm run build`, carpeta `dist/`). Por eso **Claude nunca la toca**: ni commit, ni merge, ni push, ni `git switch main`.
- `dev`: integración. La primera vez se crea desde `main` (`git switch -c dev` y `git push -u origin dev`).
- **Desde que el paso 2.4 entra a `dev`, `dev` no se publica** (no se mergea a `main`) hasta que la base de producción esté migrada (`scripts/migrar-a-base.mjs` contra `acantilado`) y la cuenta de Abril creada. Desde ese paso el sitio lee el contenido de la API: publicarlo antes dejaría la portada y las entregas vacías.
- Una rama por paso del plan, que sale de `dev` actualizada. El nombre está en `docs/plan.md` (`chore/…`, `feat/…`, `fix/…`, `docs/…`).

## Ciclo de cada paso

1. `git switch dev` y `git pull`.
2. `git switch -c <rama-del-paso>`.
3. Commits chicos, con Conventional Commits en español: `feat: …`, `fix: …`, `chore: …`, `docs: …`.
4. `npm run lint` y `npm run build` sin errores.
5. Revisión del agente `revisor`. Lo que marque se corrige con commits nuevos (sin reescribir la historia).
6. `git push -u origin <rama>`.
7. Pull request a `dev`: `gh pr create --base dev --title "<título del plan>" --body "<qué se hizo y por qué, cómo se verificó, decisiones tomadas>"`.
8. Merge: `gh pr merge --merge --delete-branch`. Después, `git switch dev` y `git pull`.

## Si algo falla

Un test que sigue fallando, un conflicto de merge que no sea trivial o cualquier error que no se pueda resolver frenan todo (ver "Si algo falla" en `CLAUDE.md`). Estos dos casos, en cambio, no frenan:

- **`gh` no está instalado o no tiene sesión** (`gh auth status` falla): no lo instales ni inicies sesión. Mergeá en local con `git switch dev` y `git merge --no-ff <rama>`, y subí las dos ramas (`git push -u origin <rama>` y `git push origin dev`). Anotá en `docs/progreso.md` que los pull requests quedaron para abrir a mano.
- **El push falla** (por ejemplo, credenciales): seguí en local y anotalo. Enzo sube todo a la mañana.

## Prohibido

`git push --force`, `git reset --hard`, `git clean`, `git rebase` sobre ramas ya subidas, borrar ramas a mano, cualquier comando sobre `main` y cualquier forma de publicar (CLI de Netlify, su API o parecidos).
