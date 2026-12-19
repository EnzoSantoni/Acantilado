import { crearHandlerPanel } from '../lib/capitulos.js'
import { listaDeLugares, MAX_LUGARES, validarLugar } from '../lib/portada.js'
import { conflicto, creado, datosInvalidos, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function atender({ req, db }) {
  if (req.method === 'GET') return ok(await listaDeLugares(db))

  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta
  const { campos, mensaje } = validarLugar(datos)
  if (mensaje) return datosInvalidos(mensaje)

  const lugares = db.collection('lugares')
  if ((await lugares.countDocuments({})) >= MAX_LUGARES) {
    return conflicto(`No puede haber más de ${MAX_LUGARES} lugares.`)
  }
  const ultimo = await lugares.find({}, { projection: { orden: 1 } }).sort({ orden: -1 }).limit(1).toArray()
  await lugares.insertOne({ ...campos, orden: (ultimo[0]?.orden ?? 0) + 1 })
  return creado(await listaDeLugares(db))
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-lugares',
  permitidos: ['GET', 'POST'],
  conId: false,
  atender,
})

export default crearHandler()

export const config = { path: '/api/panel/lugares' }
