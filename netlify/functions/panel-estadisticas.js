import { getDb } from '../lib/db.js'
import { totalesPorCapitulo } from '../lib/estadisticas.js'
import { error, errorInterno, ok } from '../lib/respuestas.js'
import { exigirSesion } from '../lib/sesion.js'

/**
 * GET /api/panel/estadisticas: totales de todo el sitio y, por capítulo (todos, en orden,
 * con ceros si nadie lo abrió), visitas, lecturas, likes y hasta dónde leyeron.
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

      const [capitulos, entregas, { porId, visitasPortada, vacio }] = await Promise.all([
        db
          .collection('capitulos')
          .find({}, { projection: { numero: 1, entrega: 1 } })
          .sort({ numero: 1 })
          .toArray(),
        db.collection('entregas').find({}, { projection: { numero: 1 } }).toArray(),
        totalesPorCapitulo(db),
      ])
      const numeroDeEntrega = new Map(entregas.map((e) => [String(e._id), e.numero]))

      const lista = capitulos.map((c) => ({
        id: String(c._id),
        numero: c.numero,
        entrega: numeroDeEntrega.get(String(c.entrega)) ?? null,
        ...(porId.get(String(c._id)) ?? vacio()),
      }))
      const suma = (campo) => lista.reduce((total, c) => total + c[campo], 0)
      const visitasCapitulos = suma('visitas')
      return ok({
        totales: {
          visitas: visitasPortada + visitasCapitulos,
          visitasPortada,
          visitasCapitulos,
          lecturas: suma('lecturas'),
          likes: suma('likes'),
        },
        capitulos: lista,
      })
    } catch (err) {
      console.error('panel-estadisticas: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/panel/estadisticas' }
