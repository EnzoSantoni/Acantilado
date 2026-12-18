import { datosInvalidos, demasiadoGrande, error } from './respuestas.js'

export const MAX_CUERPO_BYTES = 200 * 1024
export const LARGO_MINIMO_CONTRASENA = 10
// bcrypt solo mira los primeros 72 bytes.
export const BYTES_MAXIMOS_CONTRASENA = 72

const FORMA_MAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

/**
 * Comprobaciones comunes de las funciones del panel que escriben: `Content-Type`
 * JSON y `Origin` (si viene) igual al del sitio. Devuelve una Response de error o null.
 */
export function validarEscritura(req) {
  const tipo = (req.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  if (tipo !== 'application/json') {
    return error(400, 'El pedido tiene que ser application/json.')
  }
  return validarOrigen(req)
}

/** Para los pedidos que escriben sin cuerpo (DELETE): solo el `Origin`. Devuelve una Response o null. */
export function validarOrigen(req) {
  const origen = req.headers.get('origin')
  if (origen !== null && origen !== new URL(req.url).origin) {
    return error(403, 'Origen no permitido.')
  }
  return null
}

/**
 * Lee el cuerpo JSON (máx. 200 KB). Devuelve `{ datos }` (un objeto) o `{ respuesta }`
 * con el 413 o el 400 que corresponda.
 */
export async function leerJson(req) {
  const declarado = Number(req.headers.get('content-length'))
  if (Number.isFinite(declarado) && declarado > MAX_CUERPO_BYTES) {
    return { respuesta: demasiadoGrande() }
  }
  let texto
  try {
    texto = await req.text()
  } catch {
    return { respuesta: datosInvalidos() }
  }
  if (Buffer.byteLength(texto, 'utf8') > MAX_CUERPO_BYTES) {
    return { respuesta: demasiadoGrande() }
  }
  let datos
  try {
    datos = JSON.parse(texto)
  } catch {
    return { respuesta: datosInvalidos('El cuerpo no es un JSON válido.') }
  }
  if (datos === null || typeof datos !== 'object' || Array.isArray(datos)) {
    return { respuesta: datosInvalidos() }
  }
  return { datos }
}

/** Mail sin espacios y en minúsculas, o null si no tiene forma de mail. */
export function normalizarMail(mail) {
  const limpio = typeof mail === 'string' ? mail.trim().toLowerCase() : ''
  if (!limpio || limpio.length > 254 || !FORMA_MAIL.test(limpio)) return null
  return limpio
}

/** `true` si la contraseña nueva sirve (10 caracteres a 72 bytes). */
export function contrasenaValida(contrasena) {
  return (
    typeof contrasena === 'string' &&
    [...contrasena].length >= LARGO_MINIMO_CONTRASENA &&
    Buffer.byteLength(contrasena, 'utf8') <= BYTES_MAXIMOS_CONTRASENA
  )
}
