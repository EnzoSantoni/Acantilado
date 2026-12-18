import { createHash, randomBytes } from 'node:crypto'
import { error } from './respuestas.js'

export const NOMBRE_COOKIE = 'sesion'
export const DURACION_SEGUNDOS = 7 * 24 * 60 * 60
const DURACION_MS = DURACION_SEGUNDOS * 1000
const ATRIBUTOS = 'HttpOnly; Secure; SameSite=Strict; Path=/api/panel'

/** Hash SHA-256 (hex) de un token: es lo único que se guarda en `sesiones`. */
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

/** Lee el valor de la cookie `sesion` del pedido, o null. */
export function leerToken(req) {
  const encabezado = req.headers.get('cookie')
  if (!encabezado) return null
  for (const parte of encabezado.split(';')) {
    const i = parte.indexOf('=')
    if (i === -1) continue
    if (parte.slice(0, i).trim() === NOMBRE_COOKIE) {
      const valor = parte.slice(i + 1).trim()
      return valor || null
    }
  }
  return null
}

/** Valor del encabezado Set-Cookie para una sesión nueva. */
export function cookieDeSesion(token) {
  return `${NOMBRE_COOKIE}=${token}; ${ATRIBUTOS}; Max-Age=${DURACION_SEGUNDOS}`
}

/** Valor del encabezado Set-Cookie que borra la cookie. */
export function cookieVencida() {
  return `${NOMBRE_COOKIE}=; ${ATRIBUTOS}; Max-Age=0`
}

/**
 * Crea una sesión: guarda solo el hash del token y devuelve el token (para la cookie).
 */
export async function crearSesion(db, ahora = new Date()) {
  const token = randomBytes(32).toString('hex')
  await db.collection('sesiones').insertOne({
    _id: hashToken(token),
    creada: ahora,
    venceEl: new Date(ahora.getTime() + DURACION_MS),
  })
  return token
}

/** Borra la sesión de ese token (si existe). */
export async function borrarSesion(db, token) {
  if (!token) return
  await db.collection('sesiones').deleteOne({ _id: hashToken(token) })
}

/**
 * Verifica la sesión del pedido. Se llama al principio de cada función del
 * panel, antes de leer o escribir nada.
 * Devuelve `{ sesion }` (con `id`, el hash, y `token`) si es válida, o
 * `{ respuesta }` con el 401 que hay que devolver tal cual.
 */
export async function exigirSesion(req, db, ahora = new Date()) {
  const token = leerToken(req)
  if (token) {
    const doc = await db.collection('sesiones').findOne({ _id: hashToken(token) })
    if (doc && new Date(doc.venceEl).getTime() > ahora.getTime()) {
      return { sesion: { id: doc._id, token } }
    }
  }
  return { respuesta: error(401, 'Tenés que iniciar sesión.') }
}
