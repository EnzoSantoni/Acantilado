import { crearHandlerPanel } from '../lib/capitulos.js'
import { armarCapituloResumen, idDeRuta } from '../lib/entregas.js'
import { conflicto, datosInvalidos, noEncontrado, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function ordenar({ req, db, id, ahora }) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const pedidos = Array.isArray(datos.capitulos) ? datos.capitulos.map(idDeRuta) : null
  if (!pedidos || pedidos.includes(null)) {
    return datosInvalidos('Falta la lista de capítulos (con sus ids).')
  }
  const claves = pedidos.map(String)
  if (new Set(claves).size !== claves.length) return datosInvalidos('Hay capítulos repetidos.')

  const entrega = await db.collection('entregas').findOne({ _id: id }, { projection: { _id: 1 } })
  if (!entrega) return noEncontrado('No se encontró la entrega.')

  const capitulos = db.collection('capitulos')
  const actuales = await capitulos.find({ entrega: id }).sort({ numero: 1 }).toArray()
  const delaEntrega = new Set(actuales.map((c) => String(c._id)))
  if (claves.length !== delaEntrega.size || !claves.every((k) => delaEntrega.has(k))) {
    return datosInvalidos('La lista tiene que tener exactamente los capítulos de la entrega.')
  }

  // Mismo conjunto de números, nuevo orden.
  const numeros = actuales.map((c) => c.numero)
  const porId = new Map(actuales.map((c) => [String(c._id), c]))
  const cambian = claves
    .map((k, i) => ({ doc: porId.get(k), numero: numeros[i] }))
    .filter((n) => n.doc.numero !== n.numero)

  if (cambian.length > 0) {
    // El índice de `numero` es único: primero pasan a negativos (el opuesto de su número
    // actual, que no choca con nada) y después a su número final.
    try {
      await capitulos.bulkWrite(
        cambian.map((n) => ({
          updateOne: { filter: { _id: n.doc._id }, update: { $set: { numero: -n.doc.numero } } },
        })),
        { ordered: true },
      )
      await capitulos.bulkWrite(
        cambian.map((n) => ({
          updateOne: {
            filter: { _id: n.doc._id },
            update: { $set: { numero: n.numero, actualizado: ahora } },
          },
        })),
        { ordered: true },
      )
    } catch (err) {
      // Deja todo como estaba, para que no queden números negativos.
      await capitulos
        .bulkWrite(
          cambian.map((n) => ({
            updateOne: {
              filter: { _id: n.doc._id, numero: -n.doc.numero },
              update: { $set: { numero: n.doc.numero } },
            },
          })),
        )
        .catch(() => {})
      if (err?.code === 11000) {
        return conflicto('No se pudo reordenar: los números chocan con otros capítulos.')
      }
      throw err
    }
  }
  const despues = await capitulos.find({ entrega: id }).sort({ numero: 1 }).toArray()
  return ok(despues.map((c) => armarCapituloResumen(c, ahora)))
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-entrega-orden',
  permitidos: ['PUT'],
  mensajeNoExiste: 'No se encontró la entrega.',
  atender: ordenar,
})

export default crearHandler()

export const config = { path: '/api/panel/entregas/:id/orden' }
