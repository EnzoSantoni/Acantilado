# Estadísticas (Fase 2)

Estadísticas propias: **sin Google Analytics, sin cookies y sin datos de quién lee.** Las cuenta el backend del sitio. Los números los ve solo Abril en el panel; en el sitio no aparece ninguno.

## Privacidad

- El navegador avisa "una visita más a este capítulo" (o a la portada), **sin mandar nada que identifique al lector**: ni un id, ni una cookie, ni la URL de donde vino.
- El backend suma contadores. No guarda pedidos sueltos, ni IPs, ni horas exactas: solo totales por día.
- Para no sumar dos veces, el navegador guarda en `localStorage` **solo qué contó y qué día**. Esa marca queda en su dispositivo y nunca viaja al servidor.
- Google Analytics se saca de `index.html` porque usa cookies. **GoatCounter**, que no usa cookies, queda.

## Qué se cuenta

| Qué | Cuándo cuenta | Cuántas veces |
|---|---|---|
| **Visita** (portada o capítulo) | La página estuvo abierta **al menos 10 segundos**. | Una por navegador, página y día |
| **Lectura** (capítulo) | El lector se quedó **al menos 30 segundos** y **bajó por el texto** (llegó al 25 % del capítulo). | Una por navegador, capítulo y día |
| **Hasta dónde leyeron** | El final de la pantalla pasó el 25, 50, 75 y 100 % del texto del capítulo. | Cada marca, una por navegador, capítulo y día |
| **Like** | El lector lo marca. Se puede desmarcar. | Uno por navegador y capítulo |

- **El tiempo corre solo mientras la página está a la vista** (`document.visibilityState === "visible"`): una pestaña olvidada en segundo plano no suma. Si vuelve a la vista, sigue contando desde donde quedó.
- Si vuelve otro día, cuenta de nuevo. "El día" es el de Argentina.
- El capítulo 1 vive en la página de la entrega: sus visitas, lecturas y marcas se cuentan cuando el lector llega a su texto (la apertura del capítulo entra en la pantalla), y la visita de la página de la entrega no se cuenta aparte.
- El texto del capítulo se mide sobre su `<article>`: el porcentaje es cuánto del alto del `article` quedó arriba del borde de abajo de la pantalla.

## En el navegador

Un módulo `src/estadisticas/` (sin dependencias) que usan la portada y las páginas de capítulo.

- Clave de `localStorage`: `acantilado:contado`. Forma: `{ dia: "2026-12-19", marcas: ["visita:portada", "visita:<id>", "lectura:<id>", "avance:<id>:25", …] }`. Si el día cambió, se vacía.
- Likes, aparte y sin día: `acantilado:likes`, la lista de ids de capítulo que este navegador marcó.
- Antes de avisar, mira la marca; después de avisar bien, la guarda.
- Si `localStorage` no está disponible (navegación privada estricta), no cuenta nada: mejor de menos que de más.
- Los avisos usan `fetch` con `keepalive: true`, para que lleguen aunque el lector cierre la página.

## El botón de like

- Al final de cada capítulo, después del texto: un **corazón** sutil, centrado, con la estética del sitio. Contorno de 1.5px en `acento` cuando no está marcado; relleno `acento` cuando sí. Sin sombras, sin animaciones llamativas (como mucho un cambio de relleno). Objetivo táctil de 44px.
- **No muestra ningún número.** El lector solo ve si ya lo marcó, y puede desmarcarlo.
- Es un `<button>` con `aria-pressed` y una etiqueta accesible (`Me gustó este capítulo`).
- Si el pedido falla, vuelve al estado anterior en silencio.

## API

**`POST /api/estadisticas`**: un aviso. Responde 204 siempre que el formato sea válido (incluso si no suma por un límite), para no dar pistas a quien intente inflar los números.

```js
{ tipo: "visita", destino: "portada" }
{ tipo: "visita", destino: "<id del capítulo>" }
{ tipo: "lectura", destino: "<id>" }
{ tipo: "avance", destino: "<id>", porcentaje: 25 }   // 25 | 50 | 75 | 100
```

**`PUT /api/likes/:capitulo`** con `{ marcado: true | false }`: suma o resta uno. Responde 204. Nunca baja de cero.

Solo se aceptan capítulos que se pueden leer. Límite contra abuso: 120 avisos cada 10 minutos por hash de IP (ver "Seguridad" en `docs/backend.md`); pasado eso, no suma.

## Modelo de datos

- `estadisticas`: un documento por destino y día. `{ destino: "portada" | ObjectId, dia: "2026-12-19", visitas, lecturas, avance25, avance50, avance75, avance100 }`, con índice único en `{ destino, dia }`. Cada aviso es un `$inc` con `upsert`.
- `likes`: un documento por capítulo. `{ _id: ObjectId del capítulo, total }`.
- Las estadísticas van por el `_id` del capítulo, no por su número: si Abril reordena, no se pierden.

## En el panel

`GET /api/panel/estadisticas` devuelve:

```js
{
  totales: { visitas, visitasPortada, visitasCapitulos, lecturas, likes },
  capitulos: [
    { id, numero, entrega, visitas, lecturas, likes, avance: { 25: n, 50: n, 75: n, 100: n } },
  ],
}
```

Detalle de cómo se muestran en `docs/panel.md`: al lado de cada capítulo, 👁 visitas, 📖 lecturas, ♥ likes y hasta dónde leyeron; y un resumen con los totales de todo el sitio.

## Límites de Netlify

Cada aviso es una invocación de función. El plan gratis de Netlify tiene un tope mensual de invocaciones: con el tráfico de hoy sobra, pero conviene que Enzo lo mire en el panel de Netlify después de cada entrega.
