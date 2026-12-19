// Único punto donde el sitio habla con la API. Los tests simulan esta función (o `fetch`).

export class ErrorNoEncontrado extends Error {
  constructor() {
    super("No encontrado");
    this.name = "ErrorNoEncontrado";
  }
}

// GET a la API. Devuelve el JSON; un 404 lanza ErrorNoEncontrado y cualquier otra falla, Error.
export async function pedir(ruta) {
  const respuesta = await fetch(ruta, { headers: { Accept: "application/json" } });
  if (respuesta.status === 404) throw new ErrorNoEncontrado();
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status}`);
  return respuesta.json();
}

// Error de un POST que la API rechazó (400, 429…): `mensaje` es el texto del servidor, si lo mandó.
export class ErrorDeEnvio extends Error {
  constructor(estado, mensaje) {
    super(mensaje || `La API respondió ${estado}`);
    this.name = "ErrorDeEnvio";
    this.estado = estado;
    this.mensaje = mensaje || null;
  }
}

// POST con JSON. Devuelve el JSON si salió bien; si no, lanza ErrorDeEnvio.
export async function enviar(ruta, cuerpo) {
  const respuesta = await fetch(ruta, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  const json = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ErrorDeEnvio(respuesta.status, typeof json?.error === "string" ? json.error : null);
  }
  return json;
}
