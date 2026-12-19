// Pedidos de las estadísticas y los likes. Fallan en silencio: nunca rompen la lectura.
// No mandan nada que identifique al lector: ni cookies ni referrer.

// Devuelve true si el servidor respondió bien.
export async function enviarAviso(aviso) {
  try {
    const respuesta = await fetch("/api/estadisticas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(aviso),
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    return respuesta.ok;
  } catch {
    return false;
  }
}

// Devuelve true si el servidor respondió bien.
export async function enviarLike(capitulo, marcado) {
  try {
    const respuesta = await fetch(`/api/likes/${encodeURIComponent(capitulo)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marcado }),
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    return respuesta.ok;
  } catch {
    return false;
  }
}
