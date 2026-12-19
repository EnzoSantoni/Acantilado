# Backend (Fase 2)

El sitio deja de llevar el texto en el bundle: todo el contenido sale de una base de datos, a través de una API propia. Este doc es la referencia del backend: dónde corre, el modelo de datos, los estados, cada endpoint y la seguridad. El panel de Abril está en `docs/panel.md`, los comentarios en `docs/comentarios.md` y las estadísticas en `docs/estadisticas.md`.

## Dónde corre

- **Funciones de Netlify**, en Node, en `netlify/functions/`. Sintaxis actual: cada archivo exporta por defecto `async (req, context) => Response` y un `config` con `path` (la ruta pública, por ejemplo `/api/portada`). Los parámetros de la ruta llegan en `context.params`. Antes de escribir una, chequeá la documentación de Netlify.
- **Base: MongoDB Atlas, cluster gratis.** Driver oficial `mongodb` (sin Mongoose).
- El código común (conexión, sesión, validaciones, respuestas) va en `netlify/lib/`, fuera de `netlify/functions/`, para que no se publique como una función más.
- Las funciones con `path` propio tienen que responder antes que la regla `/*  /index.html  200` de `public/_redirects`. Se comprueba en el primer paso, en `dev--acantilado.netlify.app`, antes de seguir.

### Dos bases: producción y prueba

| Sitio | Rama | Base |
|---|---|---|
| `acantilado.netlify.app` | `main` | producción |
| `dev--acantilado.netlify.app` | `dev` (branch deploy) | prueba |

- **La base sale del nombre que va al final de `MONGODB_URI`**, después de `.mongodb.net/`: `acantilado` en producción y `acantilado-prueba` en prueba. El código no nombra la base: usa la del URI (`client.db()` sin nombre). Las dos están en el mismo cluster gratis, en un proyecto de Atlas solo de Acantilado.
- La conexión va en la variable de entorno **`MONGODB_URI`**, con un valor para **Production** (`…mongodb.net/acantilado`) y otro para **Deploy Previews y Branch deploys** (`…mongodb.net/acantilado-prueba`). Se carga **en el panel de Netlify**, no en `netlify.toml`: las funciones no ven las variables de ese archivo.
- Igual, con dos valores: **`SAL_LIMITES`**, un secreto largo al azar para el hash de los límites (ver "Seguridad").
- La rama `dev` se publica en `dev--acantilado.netlify.app` con su backend y la base de prueba. Ahí se prueba todo antes de publicar.
- Los scripts (`scripts/`) leen `MONGODB_URI` del entorno de quien los corre. Nunca se escribe una conexión en un archivo del repo.

### La conexión se reutiliza

El cluster gratis tiene un límite de conexiones. `netlify/lib/db.js` guarda el cliente en una variable del módulo (fuera del handler) y lo reutiliza entre invocaciones de la misma instancia: se conecta una sola vez, nunca una vez por pedido, y nunca cierra la conexión al terminar el pedido.

### Fechas

- Abril las carga en **hora de Argentina** (`America/Argentina/Buenos_Aires`, UTC−3, sin horario de verano).
- Se guardan en **UTC** (`Date` de Mongo).
- La API las devuelve en ISO (UTC); el sitio y el panel las muestran en hora de Argentina. Los textos como "Sale el 15 de febrero" usan la fecha de Argentina.
- "El día" de las estadísticas también es el día de Argentina.

### Desarrollo local

`npm run dev` sigue sirviendo el sitio con Vite. Vite no corre las funciones: en desarrollo, `/api` va por un proxy de Vite a `https://dev--acantilado.netlify.app` (la base de prueba). El CLI de Netlify no se usa (ver `CLAUDE.md`). Elegido por simple y reversible.

## Estados

Los mismos para entregas y capítulos:

| Estado | Qué es |
|---|---|
| `borrador` | En preparación. No se lee. |
| `programado` | Tiene fecha y hora (`publicarEn`). Se publica solo cuando llega. |
| `publicado` | Se lee. |
| `pausado` | Estuvo publicado y Abril lo sacó por ahora. No se lee. |

- **Lo programado se publica solo:** no hay tareas programadas. La API compara `publicarEn` con la hora actual **en cada pedido**: un `programado` cuya fecha ya pasó se trata como `publicado`. El estado guardado no cambia hasta que Abril lo toque; `estadoEfectivo(doc, ahora)` en `netlify/lib/estados.js` es la única función que hace esa cuenta.
- **Un capítulo se puede leer solo si su entrega y él están publicados** (efectivamente). Si la entrega no lo está, ninguno de sus capítulos se lee, aunque estén publicados.
- **La API nunca manda al navegador el texto de un capítulo que no se puede leer.** Tampoco el título de un capítulo no publicado (el índice muestra solo "Capítulo N").

### Borrador de cambios

Cada capítulo publicado tiene además un **borrador de cambios**: Abril corrige sobre el borrador y el lector sigue viendo la versión publicada hasta que ella toca **"Publicar cambios"**, en el momento o en una fecha (`cambiosEn`). Lo programado se aplica igual que los estados: en cada pedido, si `cambiosEn` ya pasó, la API sirve la versión del borrador. Al publicar los cambios en el momento, el borrador pasa a ser la versión publicada.

## Modelo de datos

Una base, estas colecciones. Los `_id` son `ObjectId`. Todas las fechas en UTC.

### `entregas`

```js
{
  _id,
  numero: 1,                         // único; romano en el sitio
  titulo: "La luz en el acantilado", // o null
  estado: "publicado",               // borrador | programado | publicado | pausado
  publicarEn: null,                  // Date, solo si está programada
  fecha: Date,                       // fecha de publicación que se muestra (portadilla e índice)
  mesPrevisto: "Febrero",            // solo para las no publicadas sin programar
  rango: "Capítulos 1 a 3",
  lectura: "10 minutos de lectura",
  cierre: ["…", "…"],                // las dos líneas de "Fin de la entrega"
  colofon: "…",
  creada: Date, actualizada: Date,
}
```

### `capitulos`

```js
{
  _id,
  entrega: ObjectId,                 // a qué entrega pertenece
  numero: 1,                         // global y único en todo el sitio (Entrega II: 4, 5, 6)
  estado: "publicado",               // borrador | programado | publicado | pausado
  publicarEn: null,
  publicado: { titulo: null, texto: "…", fecha: Date },   // lo que ve el lector; null si nunca se publicó
  borrador:  { titulo: null, texto: "…", actualizado: Date },
  cambiosEn: null,                   // Date: "Publicar cambios" programado
  creado: Date, actualizado: Date,
}
```

- `texto` es Markdown con el formato de hoy: cursiva con `*…*` y separador de escena `***` (ver `docs/contenido.md`).
- Mientras un capítulo no se publicó nunca, Abril escribe en `borrador` y al publicarlo se copia a `publicado`.
- **Programado que nunca se publicó** (paso 2.6): como la API pública lee de `publicado`, al programarlo se guarda ahí una copia del borrador con la marca interna `programada: true`, que cada autoguardado actualiza (sale lo último que escribió Abril). Si vuelve a `borrador` o `pausado` antes de la fecha, `publicado` vuelve a `null`. La marca nunca sale en ninguna respuesta.
- **"Publicar cambios" programado que ya llegó:** el siguiente autoguardado (o restaurar) primero fija como `publicado` lo que estaba en el borrador y pone `cambiosEn` en `null`, así lo nuevo no se ve hasta el próximo "Publicar cambios".
- **Borrar un capítulo** (paso 2.6): publicado o programado, 409 (hay que pausarlo antes); uno que alguna vez se publicó y tiene comentarios, 409, para no perder comentarios de lectores. Una entrega no se borra si tiene capítulos publicados, programados, pausados o que alguna vez se publicaron.
- **Fechas que manda el panel:** `AAAA-MM-DD` o `AAAA-MM-DDTHH:mm`, en hora de Argentina y sin zona (lo que da un `<input type="datetime-local">`). Publicar una entrega sin `fecha` le pone la de ese momento.
- **Orden:** el orden dentro de la entrega es el de `numero`. Ordenar en el panel reasigna los números de esa entrega dentro de su rango. Cambiar el número de un capítulo publicado cambia su URL: el panel lo avisa antes (las estadísticas van por `_id` y no se pierden).

### `versiones`

Historial para volver atrás. `{ _id, capitulo: ObjectId, titulo, texto, guardada: Date, motivo: "autoguardado" | "publicacion" | "restauracion" }`. Se guarda una versión como mucho cada 5 minutos de autoguardado, y siempre al publicar o restaurar. Se conservan las últimas 50 por capítulo.

### `portada`

Un solo documento con los textos editables de la portada: `{ _id: "portada", lineaSuperior, frase, concepto: ["…", "…"], cajaTitulo, cajaParrafo, calleIntro, calleCierre, pie, actualizada }`. `concepto` y `calleIntro` son Markdown de una línea (cursiva con `*…*`, como hoy). Los textos que no son de Abril (rótulos, el texto del botón, el link a Instagram) siguen en `src/data/textos.js`.

### `lugares`

`{ _id, lugar, detalle, fecha, orden }`. `detalle` puede ser `null`. Se muestran por `orden`.

### `comentarios`

Ver `docs/comentarios.md`. `{ _id, capitulo: ObjectId, nombre, texto, estado: "pendiente" | "aprobado" | "rechazado", destacado: false, creado: Date, revisado: Date }`.

### `estadisticas` y `likes`

Ver `docs/estadisticas.md`.

### `cuenta`, `sesiones` y `limites`

- `cuenta`: un solo documento. `{ _id: "abril", mail, hash, intentosFallidos, bloqueadaHasta, actualizada }`. `hash` es bcrypt.
- `sesiones`: `{ _id: token (hash SHA-256 del token de la cookie), creada, venceEl }`, con **índice TTL** en `venceEl`: Mongo las borra solas al vencer.
- `limites`: `{ _id, clave, creado }`, con **índice TTL** de 10 minutos en `creado`. `clave` es un hash, nunca una IP (ver "Seguridad").

Los índices (únicos y TTL) los crea `scripts/crear-indices.mjs`, que se corre una vez por base.

## Migración

`scripts/migrar-a-base.mjs` lleva lo de hoy a la base: las entregas y lugares de `src/data/entregas.js`, los textos de la portada de `src/data/textos.js` y el texto de `contenido/entrega-1/*.md`.

- **Sin cambiar una letra del texto de Abril.** El script lee cada `.md`, lo guarda en `publicado` y en `borrador`, vuelve a leerlo de la base y lo compara con el archivo: si no es idéntico, byte por byte después de normalizar CRLF a LF, falla con un mensaje en español y no deja nada a medias.
- Es idempotente: si la base ya tiene la entrega o el capítulo, no lo duplica (`--forzar` lo reemplaza).
- Estados: la Entrega I y sus capítulos quedan `publicado`, con su fecha; II y III quedan `borrador`, con su `mesPrevisto`.
- Se corre primero contra la base de prueba. Contra producción lo corre Enzo.

`scripts/crear-cuenta.mjs` crea la cuenta de Abril: pide el mail y la contraseña por la terminal (no por argumentos, para que no queden en el historial) y guarda el hash. Si la cuenta ya existe, pide confirmación, la reemplaza y borra todas las sesiones (nadie sigue adentro con la contraseña vieja). El mail se guarda en minúsculas y sin espacios, y el login lo compara igual. La contraseña va de 10 caracteres a 72 bytes (bcrypt ignora lo que pasa de 72). Lo corre Enzo, nunca Claude.

## Endpoints

Todas las respuestas son JSON, con `Cache-Control: no-store` (lo programado depende de la hora). Los errores tienen la forma `{ "error": "mensaje en español" }`.

| Código | Cuándo |
|---|---|
| 200 / 201 / 202 / 204 | Bien (202: recibido y pendiente, como un comentario nuevo) |
| 400 | Datos inválidos |
| 401 | Panel sin sesión válida |
| 403 | Panel: el encabezado `Origin` no es el del sitio (CSRF) |
| 404 | No existe o no se puede leer (para el lector, "no publicado" y "no existe" son lo mismo) |
| 405 | Método no permitido (con el encabezado `Allow`) |
| 409 | Conflicto (por ejemplo, número de entrega repetido) |
| 413 | Cuerpo demasiado grande |
| 423 | Cuenta bloqueada por intentos fallidos |
| 429 | Demasiados pedidos |
| 500 | Error interno (mensaje genérico en español, sin detalles) |

### API pública (sin sesión)

**`GET /api/portada`**: todo lo que necesita la portada.

```js
{
  textos: { lineaSuperior, frase, concepto, cajaTitulo, cajaParrafo, calleIntro, calleCierre, pie },
  entregas: [
    // publicada
    { numero: 1, titulo, estado: "publicado", fecha, rango, lectura },
    // no publicada: sin lectura ni nada que no se muestre; `rango` sí, porque es el título si no tiene (docs/portada.md)
    { numero: 2, titulo, rango, estado: "programado", publicarEn },   // "Sale el 15 de febrero"
    { numero: 3, titulo, rango, estado: "no-publicado", mesPrevisto }, // borrador o pausado: "Todavía no publicada"
  ],
  lugares: [{ lugar, detalle, fecha }],
  destacados: [{ nombre, texto, capitulo: { numero, entrega, primero } }], // entrega: el número de la entrega; primero: true si es el capítulo de número más bajo de su entrega, contando todos los capítulos (legibles o no, como el sitio); el link va a /entrega/:n#cap1
}
```

El `estado` que ve el lector ya es el efectivo, y `borrador` y `pausado` llegan como `no-publicado`: el sitio no distingue entre los dos.

**`GET /api/entregas/:n`**: una entrega publicada, con su índice. 404 si no existe o no está publicada.

```js
{
  numero, titulo, fecha, cierre, colofon,
  capitulos: [
    { numero: 1, titulo: null, estado: "publicado" },
    { numero: 2, estado: "programado", publicarEn },  // sin título
    { numero: 3, estado: "borrador" },                 // "Próximamente"
    { numero: 4, estado: "pausado" },                  // "No disponible por ahora"
  ],
}
```

**`GET /api/entregas/:n/capitulos/:c`**: un capítulo que se puede leer. 404 si no.

```js
{
  numero, titulo, texto,                 // la versión publicada (o los cambios, si ya llegó cambiosEn)
  id,                                    // para likes, comentarios y estadísticas
  esUltimo: false,                       // último capítulo de la entrega (va el fin y el colofón)
  siguiente: { numero, estado, publicarEn } | null,
  comentarios: [{ nombre, texto, creado }],   // solo los aprobados de este capítulo
}
```

**`POST /api/comentarios`**: ver `docs/comentarios.md`.

**`POST /api/estadisticas`** y **`PUT /api/likes/:capitulo`**: ver `docs/estadisticas.md`.

### API del panel (con sesión)

Todas empiezan con `/api/panel/`. **Cada función verifica la sesión en cada pedido** (`netlify/lib/sesion.js`, `exigirSesion(req)`), antes de leer o escribir nada; sin sesión válida, 401. Detalle de las pantallas en `docs/panel.md`.

| Método y ruta | Recibe | Devuelve |
|---|---|---|
| `POST /api/panel/sesion` | `{ mail, contrasena }` | 204 y la cookie; 401 si no coincide; 423 si está bloqueada |
| `GET /api/panel/sesion` | — | `{ mail }` o 401 |
| `DELETE /api/panel/sesion` | — | 204 y borra la cookie y la sesión |
| `PUT /api/panel/contrasena` | `{ actual, nueva }` | 204; cierra todas las sesiones salvo la actual |
| `GET /api/panel/entregas` | — | todas, con estado guardado y efectivo, y cuántos capítulos tiene cada una |
| `POST /api/panel/entregas` | `{ numero, titulo, … }` | 201 con la entrega (nace `borrador`) |
| `GET /api/panel/entregas/:id` | — | la entrega con sus capítulos (estado, número, título del borrador, `palabras` del borrador) y `palabras` total de la entrega |
| `PUT /api/panel/entregas/:id` | número, título, fechas, rango, lectura, cierre, colofón | la entrega |
| `PUT /api/panel/entregas/:id/estado` | `{ estado, publicarEn? }` | la entrega |
| `DELETE /api/panel/entregas/:id` | — | 204; solo si no tiene capítulos publicados |
| `POST /api/panel/entregas/:id/capitulos` | `{ numero? }` | 201 con el capítulo (nace `borrador`, vacío) |
| `PUT /api/panel/entregas/:id/orden` | `{ capitulos: [id, id, …] }` | los capítulos renumerados |
| `GET /api/panel/capitulos/:id` | — | el capítulo con `publicado`, `borrador` y estado |
| `PUT /api/panel/capitulos/:id/borrador` | `{ titulo, texto }` | `{ actualizado }` (autoguardado) |
| `PUT /api/panel/capitulos/:id/estado` | `{ estado, publicarEn? }` | el capítulo |
| `POST /api/panel/capitulos/:id/publicar-cambios` | `{ en? }` | el capítulo (sin `en`, en el momento) |
| `DELETE /api/panel/capitulos/:id` | — | 204; uno publicado hay que pausarlo antes |
| `GET /api/panel/capitulos/:id/versiones` | — | `[{ id, guardada, motivo, palabras }]` |
| `GET /api/panel/capitulos/:id/versiones/:v` | — | `{ id, guardada, motivo, palabras, titulo, texto }` de esa versión (404 si no existe o es de otro capítulo) |
| `POST /api/panel/capitulos/:id/versiones/:v/restaurar` | — | el capítulo, con esa versión en el borrador |
| `GET /api/panel/comentarios?estado=pendiente` | — | ver `docs/comentarios.md`; la cantidad de pendientes va siempre en el encabezado `X-Pendientes` (la usa el menú). Al cambiar el estado se guarda `revisado` (fecha) |
| `PUT /api/panel/comentarios/:id` | `{ estado?, destacado? }` | el comentario |
| `GET /api/panel/estadisticas` | — | ver `docs/estadisticas.md` |
| `GET /api/panel/portada` · `PUT /api/panel/portada` | los textos de la portada | el documento |
| `GET /api/panel/lugares` · `POST` · `PUT /:id` · `DELETE /:id` · `PUT /orden` | un lugar o el orden | la lista (la ruta `orden` se resuelve antes que `:id`) |

La vista previa no tiene endpoint propio: el panel arma la página con el borrador que ya tiene, con los mismos componentes que usa el sitio.

## Seguridad

- **Sesión de Abril:** al entrar, el backend genera un token al azar (32 bytes), guarda su hash SHA-256 en `sesiones` y manda el token en la cookie `sesion`: `HttpOnly; Secure; SameSite=Strict; Path=/api/panel; Max-Age=604800` (7 días). Cerrar sesión borra la sesión actual; cambiar la contraseña borra todas las demás y deja la actual. La cookie se manda con el encabezado `Set-Cookie` del `Response` (estándar) y se lee del encabezado `Cookie`; no se usa `context.cookies` de Netlify, para que los handlers se prueben sin Netlify. Si la contraseña actual no coincide al cambiarla, 401 con `La contraseña actual no es correcta.`, sin cerrar la sesión.
- **Contraseña:** hash con bcrypt (paquete `bcryptjs`, sin compilación nativa en Netlify), costo 12. Nunca se guarda ni se loguea en claro.
- **Bloqueo temporal:** 5 intentos fallidos seguidos bloquean la cuenta 15 minutos (`423`). Un acierto pone el contador en cero. El mensaje de error no dice si falló el mail o la contraseña.
- **Sin cuentas de lectores**, sin login y sin mail. El lector no deja ningún dato, salvo nombre y comentario si quiere comentar.
- **No se guardan IPs.** Para frenar abusos (comentarios, estadísticas, intentos de entrar), como mucho se guarda en `limites` un hash SHA-256 de la IP con `SAL_LIMITES` y el día, que se borra solo a los 10 minutos (índice TTL). La IP sale de `context.ip` y no se escribe en ningún otro lado, tampoco en los logs.
- **Límites de pedidos:** 5 intentos de entrar cada 10 minutos por hash; los de comentarios y estadísticas están en sus docs.
- **Validación:** todo lo que entra se valida en el backend (tipos, largos, `ObjectId` válidos, estados permitidos). Cuerpos de más de 200 KB, 413.
- **CSRF:** además de `SameSite=Strict`, las funciones del panel que escriben exigen `Content-Type: application/json` y que el encabezado `Origin`, si viene, sea el del sitio.
- **Nada de HTML crudo:** los capítulos se renderizan desde Markdown sin HTML (como hoy) y los comentarios como texto plano.
- **Errores:** al navegador va un mensaje en español sin detalles internos; el detalle va al log de la función, sin datos de lectores.

## Tests

- Los tests del backend corren **sin conexión a Atlas**, con una base en memoria (`mongodb-memory-server`). Viven en `tests/backend/`, con entorno `node` de Vitest.
- Prueban cada función llamando al handler con un `Request` de verdad y un `context` armado por el test, y miran la respuesta y la base.
- La hora se controla con los temporizadores falsos de Vitest, para probar lo programado sin esperar.
- La primera vez, `mongodb-memory-server` descarga un binario de MongoDB; después queda en caché (`node_modules/.cache/`).
- **La versión está fijada en 7.0.14** (`config.mongodbMemoryServer.version` en `package.json`): la que trae por defecto (8.3) no arranca en Windows 10 (sale con el código 3221225785, una DLL de Windows que falta, aunque el Visual C++ Redistributable está al día). El código solo usa lo que tienen en común 7.0 y la versión de Atlas (índices, `$inc`, `upsert`, TTL). Elegido por simple y reversible: se sube la versión cuando la máquina lo permita.
- **El build de Netlify no baja ese binario:** `netlify.toml` tiene `MONGOMS_DISABLE_POSTINSTALL = "1"` en `[build.environment]`. Solo lo usan los tests, y Netlify no los corre.
