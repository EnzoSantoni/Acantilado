// Cliente de la API del panel: solo habla con /api/panel/*, con la cookie de sesión.
// Devuelve { status, datos } y nunca lanza por un código HTTP; lanza solo si no hay conexión.
export async function pedir(metodo, ruta, cuerpo) {
  const opciones = { method: metodo, credentials: "same-origin", headers: {} };
  if (cuerpo !== undefined) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(cuerpo);
  }
  const respuesta = await fetch(ruta, opciones);
  let datos = null;
  if (respuesta.status !== 204) {
    try {
      datos = await respuesta.json();
    } catch {
      datos = null;
    }
  }
  // Cantidad de comentarios pendientes (encabezado X-Pendientes), si la respuesta la trae.
  const crudo = respuesta.headers?.get?.("X-Pendientes");
  const pendientes = crudo != null && /^\d+$/.test(crudo) ? Number(crudo) : null;
  return { status: respuesta.status, datos, pendientes };
}

export const entrar = (mail, contrasena) =>
  pedir("POST", "/api/panel/sesion", { mail, contrasena });
export const quienSoy = () => pedir("GET", "/api/panel/sesion");
export const salirDeLaSesion = () => pedir("DELETE", "/api/panel/sesion");
export const cambiarContrasena = (actual, nueva) =>
  pedir("PUT", "/api/panel/contrasena", { actual, nueva });
