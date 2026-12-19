import {
  armarCapituloPanel,
  cambiosDeBorrador,
  crearHandlerPanel,
  guardarVersion,
} from '../lib/capitulos.js'
import { idDeRuta } from '../lib/entregas.js'
import { noEncontrado, ok } from '../lib/respuestas.js'
import { validarOrigen } from '../lib/validar.js'

async function restaurar({ req, db, id, ahora, context }) {
  const origenInvalido = validarOrigen(req)
  if (origenInvalido) return origenInvalido
  const idVersion = idDeRuta(context?.params?.v)
  if (!idVersion) return noEncontrado('No se encontró la versión.')

  const capitulos = db.collection('capitulos')
  const capitulo = await capitulos.findOne({ _id: id })
  if (!capitulo) return noEncontrado('No se encontró el capítulo.')
  const version = await db.collection('versiones').findOne({ _id: idVersion, capitulo: id })
  if (!version) return noEncontrado('No se encontró la versión.')

  // Va al borrador, nunca a lo publicado.
  const contenido = { titulo: version.titulo ?? null, texto: version.texto ?? '' }
  await capitulos.updateOne({ _id: id }, { $set: cambiosDeBorrador(capitulo, contenido, ahora) })
  await guardarVersion(db, id, contenido, 'restauracion', ahora)

  const despues = await capitulos.findOne({ _id: id })
  const entrega = await db.collection('entregas').findOne({ _id: despues.entrega })
  return ok(armarCapituloPanel(despues, entrega, ahora))
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-capitulo-restaurar',
  permitidos: ['POST'],
  atender: restaurar,
})

export default crearHandler()

export const config = { path: '/api/panel/capitulos/:id/versiones/:v/restaurar' }
