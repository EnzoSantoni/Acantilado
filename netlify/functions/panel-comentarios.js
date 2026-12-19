import { getDb } from '../lib/db.js'
import { armarComentariosPanel, estadoComentarioValido } from '../lib/comentarios.js'
import { datosInvalidos, error, errorInterno, ok } from '../lib/respuestas.js'
import { exigirSesion } from '../lib/sesion.js'

/**
 * GET /api/panel/comentarios?estado=pendiente|aprobado|rechazado. Sin `estado`, los
 * pendientes. El encabezado `X-Pendientes` trae cuántos hay pendientes en total (el
 * menú del panel lo muestra), sea cual sea la lista pedida.
 */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req) => {
    if (req.method !== 'GET') {
      return error(405, 'Método no permitido.', { Allow: 'GET' })
    }
    try {
      const db = await obtenerDb()
      // Primero la sesión, antes de mirar nada más.
      const { respuesta } = await exigirSesion(req, db, ahora())
      if (respuesta) return respuesta

      const pedido = new URL(req.url).searchParams.get('estado') ?? 'pendiente'
      if (!estadoComentarioValido(pedido)) {
        return datosInvalidos('El estado tiene que ser pendiente, aprobado o rechazado.')
      }
      const coleccion = db.collection('comentarios')
      // Pendientes del más viejo al más nuevo (los que esperan hace más, primero);
      // aprobados y rechazados, del más nuevo al más viejo.
      const orden = pedido === 'pendiente' ? 1 : -1
      const [lista, pendientes] = await Promise.all([
        coleccion.find({ estado: pedido }).sort({ creado: orden, _id: orden }).toArray(),
        coleccion.countDocuments({ estado: 'pendiente' }),
      ])
      return ok(await armarComentariosPanel(db, lista), { 'X-Pendientes': String(pendientes) })
    } catch (err) {
      console.error('panel-comentarios: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/panel/comentarios' }
