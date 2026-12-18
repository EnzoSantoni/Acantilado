import { getDb } from '../lib/db.js'
import { armarEntregaPanel, esErrorDuplicado, validarEntrega } from '../lib/entregas.js'
import { estadoEfectivo } from '../lib/estados.js'
import { conflicto, creado, datosInvalidos, error, errorInterno, ok } from '../lib/respuestas.js'
import { exigirSesion } from '../lib/sesion.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

const MENSAJE_REPETIDO = 'Ya existe una entrega con ese número.'

async function listar(req, db, ahora) {
  const { respuesta } = await exigirSesion(req, db, ahora)
  if (respuesta) return respuesta
  const entregas = await db.collection('entregas').find({}).sort({ numero: 1 }).toArray()
  const capitulos = await db
    .collection('capitulos')
    .find({}, { projection: { entrega: 1, estado: 1, publicarEn: 1 } })
    .toArray()
  const cuentas = new Map()
  for (const c of capitulos) {
    const clave = String(c.entrega)
    const cuenta = cuentas.get(clave) ?? { publicados: 0, total: 0 }
    cuenta.total += 1
    if (estadoEfectivo(c, ahora) === 'publicado') cuenta.publicados += 1
    cuentas.set(clave, cuenta)
  }
  return ok(
    entregas.map((e) => ({
      ...armarEntregaPanel(e, ahora),
      capitulos: cuentas.get(String(e._id)) ?? { publicados: 0, total: 0 },
    })),
  )
}

async function crear(req, db, ahora) {
  const { respuesta: sinAcceso } = await exigirSesion(req, db, ahora)
  if (sinAcceso) return sinAcceso
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const { campos, mensaje } = validarEntrega(datos, { completo: true })
  if (mensaje) return datosInvalidos(mensaje)

  const entregas = db.collection('entregas')
  if (await entregas.findOne({ numero: campos.numero }, { projection: { _id: 1 } })) {
    return conflicto(MENSAJE_REPETIDO)
  }
  const doc = {
    numero: campos.numero,
    titulo: null,
    estado: 'borrador',
    publicarEn: null,
    fecha: null,
    mesPrevisto: null,
    rango: null,
    lectura: null,
    cierre: [],
    colofon: null,
    ...campos,
    creada: ahora,
    actualizada: ahora,
  }
  try {
    const { insertedId } = await entregas.insertOne(doc)
    return creado(armarEntregaPanel({ ...doc, _id: insertedId }, ahora))
  } catch (err) {
    if (esErrorDuplicado(err)) return conflicto(MENSAJE_REPETIDO)
    throw err
  }
}

/** Handler con dependencias inyectables (para los tests). */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req) => {
    const metodo = req.method
    if (metodo !== 'GET' && metodo !== 'POST') {
      return error(405, 'Método no permitido.', { Allow: 'GET, POST' })
    }
    try {
      const db = await obtenerDb()
      const ahoraDate = ahora()
      return metodo === 'GET' ? await listar(req, db, ahoraDate) : await crear(req, db, ahoraDate)
    } catch (err) {
      console.error('panel-entregas: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/panel/entregas' }
