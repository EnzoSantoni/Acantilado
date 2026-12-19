import { crearHandlerPanel } from '../lib/capitulos.js'
import { armarPortadaPanel, validarTextosPortada } from '../lib/portada.js'
import { datosInvalidos, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function atender({ req, db, ahora }) {
  const portada = db.collection('portada')
  if (req.method === 'GET') {
    return ok(armarPortadaPanel(await portada.findOne({ _id: 'portada' })))
  }
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta
  const { campos, mensaje } = validarTextosPortada(datos)
  if (mensaje) return datosInvalidos(mensaje)

  const doc = await portada.findOneAndUpdate(
    { _id: 'portada' },
    { $set: { ...campos, actualizada: ahora } },
    { upsert: true, returnDocument: 'after' },
  )
  return ok(armarPortadaPanel(doc))
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-portada',
  permitidos: ['GET', 'PUT'],
  conId: false,
  atender,
})

export default crearHandler()

export const config = { path: '/api/panel/portada' }
