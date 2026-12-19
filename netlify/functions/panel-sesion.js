import { compare, hash } from 'bcryptjs'
import { getDb } from '../lib/db.js'
import { MAX_INTENTOS_ENTRAR, leerSal, registrarIntento } from '../lib/limites.js'
import {
  cuentaBloqueada,
  datosInvalidos,
  demasiadosPedidos,
  error,
  errorInterno,
  ok,
  sinContenido,
  sinSesion,
} from '../lib/respuestas.js'
import {
  borrarSesion,
  cookieDeSesion,
  cookieVencida,
  crearSesion,
  exigirSesion,
} from '../lib/sesion.js'
import { leerJson, normalizarMail, validarEscritura, validarOrigen } from '../lib/validar.js'

const COSTO_BCRYPT = 12
const MAX_FALLOS = 5
const BLOQUEO_MS = 15 * 60 * 1000
const MAX_CARACTERES = 1000

const MENSAJE_INVALIDO = 'El mail o la contraseña no coinciden.'

// Para gastar el mismo tiempo cuando la cuenta no existe o el mail no coincide.
let hashFalso = null
async function compararContraFalso(contrasena) {
  hashFalso ??= await hash('contrasena-que-no-existe', COSTO_BCRYPT)
  await compare(contrasena, hashFalso)
}

async function entrar(req, context, db, ahora) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const { mail, contrasena } = datos
  if (
    typeof mail !== 'string' ||
    typeof contrasena !== 'string' ||
    mail.length > MAX_CARACTERES ||
    contrasena.length > MAX_CARACTERES
  ) {
    return datosInvalidos()
  }

  const cuentas = db.collection('cuenta')
  const cuenta = await cuentas.findOne({ _id: 'abril' })

  // Bloqueada: 423 sin gastar un intento ni mirar la contraseña.
  if (cuenta?.bloqueadaHasta && new Date(cuenta.bloqueadaHasta).getTime() > ahora.getTime()) {
    return cuentaBloqueada()
  }

  const pasa = await registrarIntento(db, {
    tema: 'entrar',
    ip: context?.ip,
    sal: leerSal(),
    ahora,
    max: MAX_INTENTOS_ENTRAR,
  })
  if (!pasa) return demasiadosPedidos()

  const mailLimpio = normalizarMail(mail)
  let coincide = false
  if (cuenta && mailLimpio !== null) {
    const contrasenaOk = await compare(contrasena, cuenta.hash)
    coincide = contrasenaOk && mailLimpio === cuenta.mail
  } else {
    await compararContraFalso(contrasena)
  }

  if (!coincide) {
    if (cuenta) {
      const despues = await cuentas.findOneAndUpdate(
        { _id: 'abril' },
        { $inc: { intentosFallidos: 1 } },
        { returnDocument: 'after' },
      )
      if (despues && despues.intentosFallidos >= MAX_FALLOS) {
        await cuentas.updateOne(
          { _id: 'abril' },
          {
            $set: {
              intentosFallidos: 0,
              bloqueadaHasta: new Date(ahora.getTime() + BLOQUEO_MS),
            },
          },
        )
        return cuentaBloqueada()
      }
    }
    return sinSesion(MENSAJE_INVALIDO)
  }

  await cuentas.updateOne({ _id: 'abril' }, { $set: { intentosFallidos: 0, bloqueadaHasta: null } })
  const token = await crearSesion(db, ahora)
  return sinContenido({ 'Set-Cookie': cookieDeSesion(token) })
}

async function quien(req, db, ahora) {
  const { respuesta } = await exigirSesion(req, db, ahora)
  if (respuesta) return respuesta
  const cuenta = await db.collection('cuenta').findOne({ _id: 'abril' }, { projection: { mail: 1 } })
  if (!cuenta) return sinSesion()
  return ok({ mail: cuenta.mail })
}

async function salir(req, db, ahora) {
  const { sesion, respuesta } = await exigirSesion(req, db, ahora)
  if (respuesta) return respuesta
  const origenInvalido = validarOrigen(req)
  if (origenInvalido) return origenInvalido
  await borrarSesion(db, sesion.token)
  return sinContenido({ 'Set-Cookie': cookieVencida() })
}

/** Handler con dependencias inyectables (para los tests). */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req, context) => {
    const metodo = req.method
    if (metodo !== 'POST' && metodo !== 'GET' && metodo !== 'DELETE') {
      return error(405, 'Método no permitido.', { Allow: 'POST, GET, DELETE' })
    }
    try {
      const db = await obtenerDb()
      const ahoraDate = ahora()
      if (metodo === 'POST') return await entrar(req, context, db, ahoraDate)
      if (metodo === 'GET') return await quien(req, db, ahoraDate)
      return await salir(req, db, ahoraDate)
    } catch (err) {
      // Nunca se loguean la IP, la contraseña ni el cuerpo.
      console.error('panel-sesion: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/panel/sesion' }
