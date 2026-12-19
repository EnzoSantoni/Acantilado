import { contarPalabras, crearHandlerPanel } from '../lib/capitulos.js'
import { aIso } from '../lib/lectura.js'
import { noEncontrado, ok } from '../lib/respuestas.js'

async function listar({ db, id }) {
  if (!(await db.collection('capitulos').findOne({ _id: id }, { projection: { _id: 1 } }))) {
    return noEncontrado('No se encontró el capítulo.')
  }
  const versiones = await db
    .collection('versiones')
    .find({ capitulo: id })
    .sort({ guardada: -1, _id: -1 })
    .toArray()
  return ok(
    versiones.map((v) => ({
      id: String(v._id),
      guardada: aIso(v.guardada),
      motivo: v.motivo,
      palabras: contarPalabras(v.texto),
    })),
  )
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-capitulo-versiones',
  permitidos: ['GET'],
  atender: listar,
})

export default crearHandler()

export const config = { path: '/api/panel/capitulos/:id/versiones' }
