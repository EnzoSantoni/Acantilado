const ENCABEZADOS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
}

/** Respuesta JSON con los encabezados comunes. */
export function json(datos, status = 200, extra = {}) {
  return new Response(JSON.stringify(datos), {
    status,
    headers: { ...ENCABEZADOS, ...extra },
  })
}

/** 204 sin cuerpo. */
export function sinContenido(extra = {}) {
  return new Response(null, {
    status: 204,
    headers: { 'Cache-Control': 'no-store', ...extra },
  })
}

export const ok = (datos, extra) => json(datos, 200, extra)
export const creado = (datos, extra) => json(datos, 201, extra)
export const recibido = (datos, extra) => json(datos, 202, extra)

/** Error con la forma { error: "mensaje en español" }. */
export function error(status, mensaje, extra = {}) {
  return json({ error: mensaje }, status, extra)
}

export const datosInvalidos = (mensaje = 'Los datos enviados no son válidos.') =>
  error(400, mensaje)
export const sinSesion = (mensaje = 'Tenés que iniciar sesión.') => error(401, mensaje)
export const noEncontrado = (mensaje = 'No se encontró lo que buscabas.') =>
  error(404, mensaje)
export const conflicto = (mensaje = 'Hay un conflicto con los datos existentes.') =>
  error(409, mensaje)
export const demasiadoGrande = (mensaje = 'El contenido enviado es demasiado grande.') =>
  error(413, mensaje)
export const cuentaBloqueada = (
  mensaje = 'La cuenta está bloqueada por intentos fallidos. Probá de nuevo más tarde.',
) => error(423, mensaje)
export const demasiadosPedidos = (
  mensaje = 'Hubo demasiados pedidos. Probá de nuevo en unos minutos.',
) => error(429, mensaje)
/** Error inesperado: nunca expone detalles internos. */
export const errorInterno = (mensaje = 'Algo salió mal. Probá de nuevo en un rato.') =>
  error(500, mensaje)
