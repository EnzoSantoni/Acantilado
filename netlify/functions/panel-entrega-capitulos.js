import { armarCapituloPanel, crearHandlerPanel } from '../lib/capitulos.js'
import { MAX_NUMERO, esErrorDuplicado } from '../lib/entregas.js'
import { conflicto, creado, datosInvalidos, noEncontrado } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

const MENSAJE_REPETIDO = 'Ya existe un capítulo con ese número.'

async function crear({ req, db, id, ahora }) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const entrega = await db.collection('entregas').findOne({ _id: id })
  if (!entrega) return noEncontrado('No se encontró la entrega.')

  const capitulos = db.collection('capitulos')
  let numero = datos.numero
  if (numero === undefined || numero === null) {
    // El siguiente de esa entrega; si todavía no tiene capítulos, el siguiente de todo el sitio.
    const [ultimoDeEntrega] = await capitulos
      .find({ entrega: id })
      .sort({ numero: -1 })
      .limit(1)
      .toArray()
    const [ultimoGlobal] = await capitulos.find({}).sort({ numero: -1 }).limit(1).toArray()
    numero = (ultimoDeEntrega ?? ultimoGlobal)?.numero + 1 || 1
  }
  if (!Number.isInteger(numero) || numero < 1 || numero > MAX_NUMERO) {
    return datosInvalidos(`El número del capítulo tiene que ser un entero de 1 a ${MAX_NUMERO}.`)
  }
  if (await capitulos.findOne({ numero }, { projection: { _id: 1 } })) {
    return conflicto(MENSAJE_REPETIDO)
  }
  const doc = {
    entrega: id,
    numero,
    estado: 'borrador',
    publicarEn: null,
    publicado: null,
    borrador: { titulo: null, texto: '', actualizado: ahora },
    cambiosEn: null,
    creado: ahora,
    actualizado: ahora,
  }
  try {
    const { insertedId } = await capitulos.insertOne(doc)
    return creado(armarCapituloPanel({ ...doc, _id: insertedId }, entrega, ahora))
  } catch (err) {
    if (esErrorDuplicado(err)) return conflicto(MENSAJE_REPETIDO)
    throw err
  }
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-entrega-capitulos',
  permitidos: ['POST'],
  mensajeNoExiste: 'No se encontró la entrega.',
  atender: crear,
})

export default crearHandler()

export const config = { path: '/api/panel/entregas/:id/capitulos' }
