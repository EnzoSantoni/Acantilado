import { armarCapituloPanel, crearHandlerPanel } from '../lib/capitulos.js'
import { borrarEstadisticasDe } from '../lib/estadisticas.js'
import { conflicto, noEncontrado, ok, sinContenido } from '../lib/respuestas.js'
import { validarOrigen } from '../lib/validar.js'

async function leer({ db, id, ahora }) {
  const capitulo = await db.collection('capitulos').findOne({ _id: id })
  if (!capitulo) return noEncontrado('No se encontró el capítulo.')
  const entrega = await db.collection('entregas').findOne({ _id: capitulo.entrega })
  return ok(armarCapituloPanel(capitulo, entrega, ahora))
}

async function borrar({ req, db, id }) {
  const origenInvalido = validarOrigen(req)
  if (origenInvalido) return origenInvalido
  const capitulos = db.collection('capitulos')
  const capitulo = await capitulos.findOne({ _id: id })
  if (!capitulo) return noEncontrado('No se encontró el capítulo.')

  if (capitulo.estado === 'publicado' || capitulo.estado === 'programado') {
    return conflicto('Hay que pausar el capítulo antes de borrarlo.')
  }
  // Lo seguro: si alguna vez se publicó y los lectores dejaron comentarios, no se borra
  // (se perderían sin avisar). Un borrador que nunca salió no tiene comentarios.
  const tuvoLectores = !!capitulo.publicado && !capitulo.publicado.programada
  if (
    tuvoLectores &&
    (await db.collection('comentarios').findOne({ capitulo: id }, { projection: { _id: 1 } }))
  ) {
    return conflicto('No se puede borrar: el capítulo tiene comentarios de lectores.')
  }
  await db.collection('versiones').deleteMany({ capitulo: id })
  await capitulos.deleteOne({ _id: id })
  await borrarEstadisticasDe(db, [id])
  return sinContenido()
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-capitulo',
  permitidos: ['GET', 'DELETE'],
  atender: (args) => (args.req.method === 'GET' ? leer(args) : borrar(args)),
})

export default crearHandler()

export const config = { path: '/api/panel/capitulos/:id' }
