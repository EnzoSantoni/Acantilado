// Crea (o reemplaza) la cuenta de Abril en la base (ver docs/backend.md, "cuenta").
// Se corre desde la terminal: `MONGODB_URI=... node scripts/crear-cuenta.mjs`.
// Pide el mail y la contraseña (dos veces) por la terminal: nunca por argumentos
// ni por variables de entorno, para que no queden en el historial. La contraseña
// no se imprime ni se guarda: solo se guarda su hash bcrypt (costo 12).
//
// Si la cuenta ya existe, pide confirmación y la reemplaza. Al reemplazarla se
// borran todas las sesiones abiertas (lo seguro: quien tuviera una sesión con la
// contraseña vieja tiene que volver a entrar) y se reinician el contador de
// intentos fallidos y el bloqueo.
import { Writable } from 'node:stream'
import readline from 'node:readline'
import { pathToFileURL } from 'node:url'
import { hash } from 'bcryptjs'
import { MongoClient } from 'mongodb'

export const COSTO_BCRYPT = 12
export const LARGO_MINIMO = 10
// bcrypt solo mira los primeros 72 bytes: más que eso se ignoraría en silencio.
export const BYTES_MAXIMOS = 72

const FORMA_MAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

/** Devuelve el mail normalizado (sin espacios, en minúsculas) o tira un Error en español. */
export function validarMail(mail) {
  const limpio = typeof mail === 'string' ? mail.trim().toLowerCase() : ''
  if (!limpio || limpio.length > 254 || !FORMA_MAIL.test(limpio)) {
    throw new Error('El mail no tiene forma de mail (por ejemplo, nombre@dominio.com).')
  }
  return limpio
}

/** Tira un Error en español si la contraseña no sirve. */
export function validarContrasena(contrasena) {
  if (typeof contrasena !== 'string' || [...contrasena].length < LARGO_MINIMO) {
    throw new Error(`La contraseña tiene que tener al menos ${LARGO_MINIMO} caracteres.`)
  }
  if (Buffer.byteLength(contrasena, 'utf8') > BYTES_MAXIMOS) {
    throw new Error(`La contraseña es demasiado larga (máximo ${BYTES_MAXIMOS} bytes).`)
  }
}

/** Devuelve el mail de la cuenta si existe, o null. */
export async function cuentaExistente(db) {
  const doc = await db.collection('cuenta').findOne({ _id: 'abril' }, { projection: { mail: 1 } })
  return doc ? doc.mail : null
}

/**
 * Guarda la cuenta de Abril (upsert) y borra todas las sesiones existentes.
 * Valida el mail y la contraseña. Devuelve `{ mail, reemplazada }`;
 * nunca devuelve ni registra la contraseña ni el hash.
 */
export async function guardarCuenta(db, { mail, contrasena }, ahora = new Date()) {
  const mailLimpio = validarMail(mail)
  validarContrasena(contrasena)
  const hashContrasena = await hash(contrasena, COSTO_BCRYPT)

  const resultado = await db.collection('cuenta').replaceOne(
    { _id: 'abril' },
    {
      _id: 'abril',
      mail: mailLimpio,
      hash: hashContrasena,
      intentosFallidos: 0,
      bloqueadaHasta: null,
      actualizada: ahora,
    },
    { upsert: true },
  )
  await db.collection('sesiones').deleteMany({})
  return { mail: mailLimpio, reemplazada: resultado.matchedCount > 0 }
}

/**
 * Lector de líneas sobre una terminal (o un stdin falso). Las líneas se encolan, así
 * que funciona también con stdin que no es una terminal. Con `secreto: true` lo que se
 * escribe no se repite en pantalla (si stdin es una terminal).
 */
export function crearLector(entrada, salida) {
  let silenciado = false
  const filtro = new Writable({
    write(trozo, codificacion, listo) {
      if (!silenciado) salida.write(trozo, codificacion)
      listo()
    },
  })
  const rl = readline.createInterface({ input: entrada, output: filtro, terminal: Boolean(entrada.isTTY) })
  const lineas = []
  const esperando = []
  let cerrado = false
  rl.on('line', (linea) => {
    const quien = esperando.shift()
    if (quien) quien(linea)
    else lineas.push(linea)
  })
  rl.on('close', () => {
    cerrado = true
    while (esperando.length) esperando.shift()(null)
  })

  async function preguntar(texto, { secreto = false } = {}) {
    salida.write(texto)
    silenciado = secreto
    const linea = await new Promise((resolver) => {
      if (lineas.length) resolver(lineas.shift())
      else if (cerrado) resolver(null)
      else esperando.push(resolver)
    })
    silenciado = false
    if (secreto) salida.write('\n')
    if (linea === null) throw new Error('Se cerró la entrada antes de terminar. No se guardó nada.')
    return linea
  }

  return { preguntar, cerrar: () => rl.close() }
}

/**
 * Parte interactiva: pide los datos, valida y guarda. Devuelve el resultado de
 * `guardarCuenta`, o `null` si Enzo no confirmó el reemplazo.
 */
export async function crearCuentaInteractivo(db, entrada = process.stdin, salida = process.stdout) {
  const lector = crearLector(entrada, salida)
  try {
    const mail = validarMail(await lector.preguntar('Mail de Abril: '))
    const contrasena = await lector.preguntar(`Contraseña (mínimo ${LARGO_MINIMO} caracteres): `, { secreto: true })
    validarContrasena(contrasena)
    const repetida = await lector.preguntar('Repetí la contraseña: ', { secreto: true })
    if (repetida !== contrasena) throw new Error('Las dos contraseñas no son iguales. No se guardó nada.')

    const existente = await cuentaExistente(db)
    if (existente !== null) {
      const respuesta = (
        await lector.preguntar(
          `Ya existe la cuenta de Abril (${existente}). Reemplazarla cierra todas sus sesiones. ¿Reemplazar? (s/N): `,
        )
      )
        .trim()
        .toLowerCase()
      if (respuesta !== 's' && respuesta !== 'si' && respuesta !== 'sí') {
        salida.write('No se cambió nada.\n')
        return null
      }
    }
    return await guardarCuenta(db, { mail, contrasena })
  } finally {
    lector.cerrar()
  }
}

async function main() {
  const uri = process.env.MONGODB_URI
  if (!uri || !uri.trim()) {
    console.error('Falta la variable de entorno MONGODB_URI. Cargala en la terminal antes de correr el script.')
    process.exit(1)
  }

  let cliente
  try {
    cliente = new MongoClient(uri)
    await cliente.connect()
    const db = cliente.db()
    // Solo el nombre de la base: nunca el URI ni la contraseña.
    console.log(`Cuenta de Abril en la base "${db.databaseName}".`)
    const resultado = await crearCuentaInteractivo(db)
    if (resultado) {
      console.log(
        `Listo: cuenta ${resultado.reemplazada ? 'reemplazada' : 'creada'} para ${resultado.mail} en la base "${db.databaseName}".`,
      )
    }
  } catch (err) {
    // Los errores de validación son nuestros y se pueden mostrar; los del driver pueden
    // incluir el host, así que de esos solo se muestra el tipo.
    const propio = err && !/^Mongo/.test(err.name ?? '') && err.constructor === Error
    console.error(propio ? err.message : `No se pudo guardar la cuenta (${err?.name ?? 'error'}).`)
    process.exitCode = 1
  } finally {
    if (cliente) await cliente.close().catch(() => {})
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
