import { getDb } from '../lib/db.js'
import { armarEntregaPanel, estadoValido, idDeRuta, parsearFechaArgentina } from '../lib/entregas.js'
import { datosInvalidos, error, errorInterno, noEncontrado, ok } from '../lib/respuestas.js'
import { exigirSesion } from '../lib/sesion.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

const MENSAJE_NO_EXISTE = 'No se encontró la entrega.'

async function cambiar(req, db, id, ahora) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  if (!estadoValido(datos.estado)) {
    return datosInvalidos('El estado tiene que ser borrador, programado, publicado o pausado.')
  }
  const cambios = { estado: datos.estado, publicarEn: null, actualizada: ahora }
  if (datos.estado === 'programado') {
    // Forma única: "AAAA-MM-DDTHH:mm" en hora de Argentina (lo que manda el panel).
    const cuando = parsearFechaArgentina(datos.publicarEn)
    if (!cuando) {
      return datosInvalidos(
        'Para programar hace falta una fecha y hora válidas ("AAAA-MM-DDTHH:mm", hora de Argentina).',
      )
    }
    if (cuando.getTime() <= ahora.getTime()) {
      return datosInvalidos('La fecha para programar tiene que ser futura.')
    }
    cambios.publicarEn = cuando
  }

  const entregas = db.collection('entregas')
  const entrega = await entregas.findOne({ _id: id })
  if (!entrega) return noEncontrado(MENSAJE_NO_EXISTE)
  // Al publicar sin fecha cargada, la fecha que se muestra es la de hoy.
  if (datos.estado === 'publicado' && !entrega.fecha) cambios.fecha = ahora

  const despues = await entregas.findOneAndUpdate(
    { _id: id },
    { $set: cambios },
    { returnDocument: 'after' },
  )
  if (!despues) return noEncontrado(MENSAJE_NO_EXISTE)
  return ok(armarEntregaPanel(despues, ahora))
}

/** Handler con dependencias inyectables (para los tests). */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req, context) => {
    if (req.method !== 'PUT') {
      return error(405, 'Método no permitido.', { Allow: 'PUT' })
    }
    try {
      const db = await obtenerDb()
      const ahoraDate = ahora()
      const { respuesta } = await exigirSesion(req, db, ahoraDate)
      if (respuesta) return respuesta
      const id = idDeRuta(context?.params?.id)
      if (!id) return noEncontrado(MENSAJE_NO_EXISTE)
      return await cambiar(req, db, id, ahoraDate)
    } catch (err) {
      console.error('panel-entrega-estado: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/panel/entregas/:id/estado' }
