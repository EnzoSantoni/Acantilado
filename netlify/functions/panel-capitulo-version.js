import { contarPalabras, crearHandlerPanel } from '../lib/capitulos.js'
import { idDeRuta } from '../lib/entregas.js'
import { aIso } from '../lib/lectura.js'
import { noEncontrado, ok } from '../lib/respuestas.js'

const MENSAJE_NO_VERSION = 'No se encontró la versión.'

async function ver({ db, id, context }) {
  const idVersion = idDeRuta(context?.params?.v)
  if (!idVersion) return noEncontrado(MENSAJE_NO_VERSION)
  const v = await db.collection('versiones').findOne({ _id: idVersion, capitulo: id })
  if (!v) return noEncontrado(MENSAJE_NO_VERSION)
  return ok({
    id: String(v._id),
    guardada: aIso(v.guardada),
    motivo: v.motivo,
    palabras: contarPalabras(v.texto),
    titulo: v.titulo ?? null,
    texto: v.texto ?? '',
  })
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-capitulo-version',
  permitidos: ['GET'],
  atender: ver,
})

export default crearHandler()

export const config = { path: '/api/panel/capitulos/:id/versiones/:v' }
