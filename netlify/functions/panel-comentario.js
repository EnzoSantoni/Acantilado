import { crearHandlerPanel } from '../lib/capitulos.js'
import { armarComentariosPanel, estadoComentarioValido } from '../lib/comentarios.js'
import { datosInvalidos, noEncontrado, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

/** PUT /api/panel/comentarios/:id con `{ estado?, destacado? }`. */
async function cambiar({ req, db, id, ahora }) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const hayEstado = datos.estado !== undefined
  const hayDestacado = datos.destacado !== undefined
  if (!hayEstado && !hayDestacado) {
    return datosInvalidos('Falta el estado o si el comentario va destacado.')
  }
  if (hayEstado && !estadoComentarioValido(datos.estado)) {
    return datosInvalidos('El estado tiene que ser pendiente, aprobado o rechazado.')
  }
  if (hayDestacado && typeof datos.destacado !== 'boolean') {
    return datosInvalidos('Destacado tiene que ser verdadero o falso.')
  }

  const comentarios = db.collection('comentarios')
  const actual = await comentarios.findOne({ _id: id })
  if (!actual) return noEncontrado('No se encontró el comentario.')

  const estado = hayEstado ? datos.estado : actual.estado
  if (datos.destacado === true && estado !== 'aprobado') {
    return datosInvalidos('Solo un comentario aprobado puede destacarse.')
  }
  // Solo un aprobado puede estar destacado: si deja de serlo, se saca de destacados.
  const destacado = estado === 'aprobado' ? (hayDestacado ? datos.destacado : !!actual.destacado) : false

  const set = { estado, destacado }
  if (estado !== actual.estado) set.revisado = ahora
  const despues = await comentarios.findOneAndUpdate(
    { _id: id },
    { $set: set },
    { returnDocument: 'after' },
  )
  if (!despues) return noEncontrado('No se encontró el comentario.')
  const [armado] = await armarComentariosPanel(db, [despues])
  return ok(armado)
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-comentario',
  permitidos: ['PUT'],
  atender: cambiar,
  mensajeNoExiste: 'No se encontró el comentario.',
})

export default crearHandler()

export const config = { path: '/api/panel/comentarios/:id' }
