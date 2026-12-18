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
