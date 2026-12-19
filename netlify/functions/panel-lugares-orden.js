import { crearHandlerPanel } from '../lib/capitulos.js'
import { idDeRuta } from '../lib/entregas.js'
import { listaDeLugares } from '../lib/portada.js'
import { datosInvalidos, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function ordenar({ req, db }) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const pedidos = Array.isArray(datos.lugares) ? datos.lugares.map(idDeRuta) : null
  if (!pedidos || pedidos.includes(null)) {
    return datosInvalidos('Falta la lista de lugares (con sus ids).')
  }
  const claves = pedidos.map(String)
  if (new Set(claves).size !== claves.length) return datosInvalidos('Hay lugares repetidos.')

  const lugares = db.collection('lugares')
  const actuales = await lugares.find({}, { projection: { _id: 1 } }).toArray()
  const existentes = new Set(actuales.map((l) => String(l._id)))
  if (claves.length !== existentes.size || !claves.every((k) => existentes.has(k))) {
    return datosInvalidos('La lista tiene que tener exactamente todos los lugares.')
  }

  if (pedidos.length > 0) {
    await lugares.bulkWrite(
      pedidos.map((_id, i) => ({
        updateOne: { filter: { _id }, update: { $set: { orden: i + 1 } } },
      })),
      { ordered: true },
    )
  }
  return ok(await listaDeLugares(db))
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-lugares-orden',
  permitidos: ['PUT'],
  conId: false,
  atender: ordenar,
})

export default crearHandler()

export const config = { path: '/api/panel/lugares/orden' }
