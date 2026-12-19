import { contarPalabras } from '../lib/capitulos.js'
import { getDb } from '../lib/db.js'
import { borrarEstadisticasDe, totalesPorCapitulo } from '../lib/estadisticas.js'
import {
  armarCapituloResumen,
  armarEntregaPanel,
  esErrorDuplicado,
  idDeRuta,
  validarEntrega,
} from '../lib/entregas.js'
import {
  conflicto,
  datosInvalidos,
  error,
  errorInterno,
  noEncontrado,
  ok,
  sinContenido,
} from '../lib/respuestas.js'
import { exigirSesion } from '../lib/sesion.js'
import { leerJson, validarEscritura, validarOrigen } from '../lib/validar.js'

const MENSAJE_REPETIDO = 'Ya existe una entrega con ese número.'
const MENSAJE_NO_EXISTE = 'No se encontró la entrega.'

async function leer(db, id, ahora) {
  const entrega = await db.collection('entregas').findOne({ _id: id })
  if (!entrega) return noEncontrado(MENSAJE_NO_EXISTE)
  const capitulos = await db
    .collection('capitulos')
    .find(
      { entrega: id },
      {
        projection: {
          numero: 1,
          estado: 1,
          publicarEn: 1,
          'borrador.titulo': 1,
          'borrador.texto': 1,
        },
      },
    )
    .sort({ numero: 1 })
    .toArray()
  // 👁 📖 ♥ y hasta dónde leyeron, al lado de cada capítulo.
  const { porId, vacio } = await totalesPorCapitulo(
    db,
    capitulos.map((c) => c._id),
  )
  const resumenes = capitulos.map((c) => ({
    ...armarCapituloResumen(c, ahora),
    palabras: contarPalabras(c.borrador?.texto),
    ...(porId.get(String(c._id)) ?? vacio()),
  }))
  return ok({
    ...armarEntregaPanel(entrega, ahora),
    palabras: resumenes.reduce((suma, c) => suma + c.palabras, 0),
    capitulos: resumenes,
  })
}

async function editar(req, db, id, ahora) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const { campos, mensaje } = validarEntrega(datos)
  if (mensaje) return datosInvalidos(mensaje)
  if (Object.keys(campos).length === 0) return datosInvalidos('No hay nada para guardar.')

  const entregas = db.collection('entregas')
  if (campos.numero !== undefined) {
    const otra = await entregas.findOne(
      { numero: campos.numero, _id: { $ne: id } },
      { projection: { _id: 1 } },
    )
    if (otra) return conflicto(MENSAJE_REPETIDO)
  }
  try {
    const despues = await entregas.findOneAndUpdate(
      { _id: id },
      { $set: { ...campos, actualizada: ahora } },
      { returnDocument: 'after' },
    )
    if (!despues) return noEncontrado(MENSAJE_NO_EXISTE)
    return ok(armarEntregaPanel(despues, ahora))
  } catch (err) {
    if (esErrorDuplicado(err)) return conflicto(MENSAJE_REPETIDO)
    throw err
  }
}

async function borrar(req, db, id) {
  const origenInvalido = validarOrigen(req)
  if (origenInvalido) return origenInvalido
  const entregas = db.collection('entregas')
  const capitulos = db.collection('capitulos')
  const entrega = await entregas.findOne({ _id: id }, { projection: { _id: 1 } })
  if (!entrega) return noEncontrado(MENSAJE_NO_EXISTE)

  // Lo seguro: no se borra si algún capítulo está publicado, programado o pausado,
  // o si alguna vez se publicó (`publicado` no nulo).
  const vivo = await capitulos.findOne(
    {
      entrega: id,
      $or: [
        { estado: { $in: ['publicado', 'programado', 'pausado'] } },
        { publicado: { $exists: true, $ne: null } },
      ],
    },
    { projection: { _id: 1 } },
  )
  if (vivo) {
    return conflicto('No se puede borrar una entrega con capítulos publicados, programados o pausados.')
  }

  // Solo quedan capítulos en borrador que nunca se publicaron: se van con la entrega, con sus versiones.
  const ids = (await capitulos.find({ entrega: id }, { projection: { _id: 1 } }).toArray()).map(
    (c) => c._id,
  )
  if (ids.length > 0) {
    await db.collection('versiones').deleteMany({ capitulo: { $in: ids } })
    await capitulos.deleteMany({ _id: { $in: ids } })
    await borrarEstadisticasDe(db, ids)
  }
  await entregas.deleteOne({ _id: id })
  return sinContenido()
}

/** Handler con dependencias inyectables (para los tests). */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req, context) => {
    const metodo = req.method
    if (metodo !== 'GET' && metodo !== 'PUT' && metodo !== 'DELETE') {
      return error(405, 'Método no permitido.', { Allow: 'GET, PUT, DELETE' })
    }
    try {
      const db = await obtenerDb()
      const ahoraDate = ahora()
      // Primero la sesión, antes de mirar nada más.
      const { respuesta } = await exigirSesion(req, db, ahoraDate)
      if (respuesta) return respuesta
      const id = idDeRuta(context?.params?.id)
      if (!id) return noEncontrado(MENSAJE_NO_EXISTE)
      if (metodo === 'GET') return await leer(db, id, ahoraDate)
      if (metodo === 'PUT') return await editar(req, db, id, ahoraDate)
      return await borrar(req, db, id)
    } catch (err) {
      console.error('panel-entrega: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/panel/entregas/:id' }
