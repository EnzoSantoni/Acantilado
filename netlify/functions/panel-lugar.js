import { crearHandlerPanel } from '../lib/capitulos.js'
import { listaDeLugares, validarLugar } from '../lib/portada.js'
import { datosInvalidos, noEncontrado, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura, validarOrigen } from '../lib/validar.js'

const NO_EXISTE = 'No se encontró el lugar.'

async function atender({ req, db, id }) {
  const lugares = db.collection('lugares')

  if (req.method === 'DELETE') {
    const invalido = validarOrigen(req)
    if (invalido) return invalido
    const { deletedCount } = await lugares.deleteOne({ _id: id })
    if (deletedCount === 0) return noEncontrado(NO_EXISTE)
    return ok(await listaDeLugares(db))
  }

  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta
  const { campos, mensaje } = validarLugar(datos)
  if (mensaje) return datosInvalidos(mensaje)

  const { matchedCount } = await lugares.updateOne({ _id: id }, { $set: campos })
  if (matchedCount === 0) return noEncontrado(NO_EXISTE)
  return ok(await listaDeLugares(db))
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-lugar',
  permitidos: ['PUT', 'DELETE'],
  mensajeNoExiste: NO_EXISTE,
  atender,
})

export default crearHandler()

// `/api/panel/lugares/orden` tiene su propia función (panel-lugares-orden.js) con ruta fija.
// Si aun así llegara acá, "orden" no es un id válido y responde 404 (nunca toca un lugar).
export const config = {
  path: '/api/panel/lugares/:id',
  excludedPath: '/api/panel/lugares/orden',
}
