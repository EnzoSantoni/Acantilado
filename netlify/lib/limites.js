import { createHash } from 'node:crypto'
import { diaArgentina } from './fechas.js'

export const VENTANA_MS = 10 * 60 * 1000
export const MAX_INTENTOS_ENTRAR = 5

/** Lee SAL_LIMITES del entorno. Si falta, tira un Error (la función responde 500 genérico). */
export function leerSal() {
  const sal = process.env.SAL_LIMITES
  if (!sal || !sal.trim()) {
    throw new Error('Falta la variable de entorno SAL_LIMITES: hay que cargarla en el panel de Netlify.')
  }
  return sal
}

/**
 * Hash SHA-256 de tema + IP + SAL_LIMITES + día. Es lo único que se guarda:
 * la IP nunca se escribe ni se loguea.
 */
export function claveDeLimite(tema, ip, sal, ahora = new Date()) {
  return createHash('sha256')
    .update(`${tema}\n${ip ?? ''}\n${sal}\n${diaArgentina(ahora)}`)
    .digest('hex')
}

/**
 * Cuenta un intento y dice si se pasó del límite. Mongo borra solo los
 * registros a los 10 minutos (índice TTL en `creado`).
 * Devuelve `true` si el intento pasa y `false` si hay que responder 429.
 */
export async function registrarIntento(db, { tema, ip, sal, ahora = new Date(), max }) {
  const clave = claveDeLimite(tema, ip, sal, ahora)
  const coleccion = db.collection('limites')
  const desde = new Date(ahora.getTime() - VENTANA_MS)
  const hechos = await coleccion.countDocuments({ clave, creado: { $gt: desde } })
  if (hechos >= max) return false
  await coleccion.insertOne({ clave, creado: ahora })
  return true
}
