import { compare, hash } from 'bcryptjs'
import { getDb } from '../lib/db.js'
import { datosInvalidos, error, errorInterno, sinContenido, sinSesion } from '../lib/respuestas.js'
import { exigirSesion } from '../lib/sesion.js'
import { contrasenaValida, leerJson, validarEscritura } from '../lib/validar.js'

const COSTO_BCRYPT = 12
const MAX_CARACTERES = 1000

async function cambiar(req, db, ahora) {
  // Primero la sesión, antes de leer nada del cuerpo.
  const { sesion, respuesta: sinAcceso } = await exigirSesion(req, db, ahora)
  if (sinAcceso) return sinAcceso
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const { actual, nueva } = datos
  if (typeof actual !== 'string' || typeof nueva !== 'string' || actual.length > MAX_CARACTERES) {
    return datosInvalidos()
  }

  const cuentas = db.collection('cuenta')
  const cuenta = await cuentas.findOne({ _id: 'abril' })
  if (!cuenta) return sinSesion()
  if (!(await compare(actual, cuenta.hash))) {
    return sinSesion('La contraseña actual no es correcta.')
  }
  if (!contrasenaValida(nueva)) {
    return datosInvalidos(
      'La contraseña nueva tiene que tener entre 10 caracteres y 72 bytes.',
    )
  }

  const hashNuevo = await hash(nueva, COSTO_BCRYPT)
  await cuentas.updateOne({ _id: 'abril' }, { $set: { hash: hashNuevo, actualizada: ahora } })
  // Nadie más sigue adentro con la contraseña vieja: solo queda la sesión actual.
  await db.collection('sesiones').deleteMany({ _id: { $ne: sesion.id } })
  return sinContenido()
}

/** Handler con dependencias inyectables (para los tests). */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req) => {
    if (req.method !== 'PUT') {
      return error(405, 'Método no permitido.', { Allow: 'PUT' })
    }
    try {
      const db = await obtenerDb()
      return await cambiar(req, db, ahora())
    } catch (err) {
      console.error('panel-contrasena: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/panel/contrasena' }
