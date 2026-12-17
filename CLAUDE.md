# Acantilado — novela por entregas

Sitio de *Acantilado*, la novela de Abril Novoa, publicado en https://acantilado.netlify.app. La novela sale por entregas mientras se escribe, como las novelas del siglo XIX: una entrega por mes, de dos o tres capítulos.

Hay códigos QR pegados en la calle y señaladores impresos que apuntan a este sitio. Por eso la URL y las rutas viejas no se pueden romper nunca.

## Reglas que no se negocian

1. **Nunca toques `main`.** Ni commits, ni merge, ni push, ni `git switch main`. Trabajás en ramas que salen de `dev` y vuelven a `dev` por pull request. Flujo completo: `docs/flujo-git.md`.
2. **Nunca publiques.** Nada de deploy ni del CLI de Netlify. Publicar lo decide Enzo.
3. **Las rutas viejas de los QR siguen respondiendo**: redirigen a la portada. Ver `docs/arquitectura.md`.
4. **El texto de la novela es de Abril.** No se corrige, no se resume, no se "mejora". Vive en `contenido/` como Markdown, nunca dentro de un componente. Nunca uses la palabra "sorteo".
5. **La spec manda.** Los valores de `docs/` (px, colores, textos) se copian exactos. El boceto es orientativo: si no coincide con la spec, gana la spec.
6. **Nada de decoración "antigua"**: sin texturas de papel, manchas, sepia, sombras ni bordes ornamentados o redondeados. La época la dan la serif, los números romanos y los filetes.
7. **Si algo necesita una decisión de Enzo o de Abril, no la tomes.** Anotala en `docs/progreso.md`, en "Esperando a Enzo", y seguí con lo que no dependa de eso. Si lo que falta definir es técnico y reversible, elegí lo más simple y anotá qué elegiste y por qué.

## Mapa de la documentación

Leé solo lo que pide la tarea. Las rutas van entre backticks a propósito: así no se cargan solas al empezar la sesión.

| Para... | Leé |
|---|---|
| Retomar una sesión | `docs/progreso.md` (siempre primero) |
| Saber qué paso toca y cuándo está terminado | `docs/plan.md` |
| Entender qué es y por qué está hecho así | `docs/proyecto.md` |
| Ramas, commits y pull requests | `docs/flujo-git.md` |
| Carpetas, rutas, redirecciones de los QR y capa de contenido | `docs/arquitectura.md` |
| Fuente, colores, escala y piezas comunes | `docs/diseno.md` |
| La portada (`/`) | `docs/portada.md` + `docs/diseno.md` |
| La página de una entrega (`/entrega/:n`) | `docs/entrega.md` + `docs/diseno.md` |
| Texto de los capítulos, metadatos y textos fijos | `docs/contenido.md` |
| Cómo se veía el diseño en el boceto | `docs/boceto/LEEME.md` |
| Backend (Fase 2): funciones, base, modelo de datos, estados, endpoints y seguridad | `docs/backend.md` |
| El panel de Abril (`/panel`) | `docs/panel.md` + `docs/backend.md` |
| Comentarios de los lectores | `docs/comentarios.md` |
| Estadísticas propias y el botón de like | `docs/estadisticas.md` |

`referencia/` y `src/legacy/` son del sitio viejo (el recorrido de QR por capítulos). No son fuente de nada del sitio nuevo. `_anterior/` es un archivo viejo de Enzo que está fuera de Git: no lo toques.

## Agentes y modelos

La sesión principal corre en Opus y **organiza**: lee el plan, crea las ramas, reparte el trabajo, controla lo que vuelve y hace los commits, los PR y los merges. No escribe el código de los pasos: lo delega. Cada agente tiene su modelo fijado en su archivo, para no gastar Opus en lo que no hace falta:

| Agente | Modelo | Para qué |
|---|---|---|
| `frontend` | Sonnet | escribir el código del sitio y del panel en cada parte |
| `backend` | Sonnet | escribir el backend de la Fase 2 (funciones de Netlify, base y scripts de la base) |
| `contenido` | Sonnet | el texto de la novela y los metadatos |
| `tester` | Sonnet | escribir y correr los tests de cada parte (no toca la app) |
| `revisor` | Sonnet | revisar cada paso contra la spec, sin editar |
| `investigador` | Haiku | buscar en la documentación oficial o en el repo |

Para pasarle una parte a un agente alcanza con decirle qué paso y qué parte es: los docs los lee él. Los agentes `Explore` y `general-purpose` están bloqueados porque corren en Opus: para buscar, usá `investigador`.

## Cómo se trabaja: parte por parte

Nunca hagas todo de una. Cada paso del plan tiene su rama, y dentro del paso se avanza **una parte por vez**:

1. Creá la rama del paso (ver `docs/flujo-git.md`).
2. Delegá **una sola parte** en el agente que indica el plan.
3. Pedile a `tester` que la pruebe. Recién si da PASA, commiteá la parte y seguí con la próxima.
4. Terminadas todas las partes, `revisor` revisa el paso completo. Lo que marque se corrige y vuelve a pasar por `tester`.
5. Push de la rama, pull request a `dev` y merge.
6. Anotá en `docs/progreso.md` qué se hizo, qué se decidió y qué quedó pendiente.

## Si algo falla

Si `tester` da FALLA, el agente que hizo la parte tiene **un solo intento** para arreglarla, y `tester` vuelve a correr. Si sigue fallando, si `revisor` sigue marcando diferencias después de un intento, o si aparece cualquier error que no podés resolver (un build roto, un conflicto de merge, un comando necesario que no está permitido), **frená todo**:

1. No sigas con ninguna otra parte ni paso.
2. Dejá la rama sin mergear.
3. En `docs/progreso.md`, sección "Frenado", anotá el error exacto, qué se intentó, en qué rama y en qué parte quedó.
4. Commiteá ese `docs/progreso.md` en la rama donde frenaste, completá el "Resumen para la mañana" y terminá la sesión esperando a Enzo.

Una decisión que les toca a Enzo o a Abril no es un error: va a "Esperando a Enzo" y se sigue con lo que no dependa de ella.

## Stack y comandos

React 19 · Vite 8 · React Router 8 (paquete `react-router`) · Tailwind CSS 4 (tokens con `@theme` en `src/index.css`, sin `tailwind.config.js`). JavaScript, sin TypeScript. Node 22.22 o superior. Desde la Fase 2: funciones de Netlify en Node y MongoDB Atlas (driver `mongodb`), con tests sobre una base en memoria (ver `docs/backend.md`).

- `npm install`
- `npm run build`: tiene que pasar antes de cada commit
- `npm run lint`
- `npm run dev`: no lo corras en una sesión sin nadie mirando, porque no termina nunca.

React Router 8, Vite 8, Tailwind 4 y Netlify Functions cambiaron respecto de versiones anteriores: antes de usar una API, chequeá la documentación de la versión instalada.
