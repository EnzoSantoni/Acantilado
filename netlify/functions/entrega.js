import { estadoEfectivo } from '../lib/estados.js'
import { getDb } from '../lib/db.js'
import {
  aIso,
  buscarEntregaPorNumero,
  entregaSePuedeLeer,
  numeroDeRuta,
  versionVisible,
} from '../lib/lectura.js'
import { error, errorInterno, noEncontrado, ok } from '../lib/respuestas.js'

/** Un capítulo del índice, con solo los campos de su estado. Nunca lleva texto. */
function armarCapitulo(c, ahora) {
  const estado = estadoEfectivo(c, ahora)
  if (estado === 'publicado') {
    return {
      numero: c.numero,
      titulo: versionVisible(c, ahora)?.titulo ?? null,
      estado: 'publicado',
    }
  }
  if (estado === 'programado') {
    return { numero: c.numero, estado: 'programado', publicarEn: aIso(c.publicarEn) }
  }
  return { numero: c.numero, estado: estado === 'pausado' ? 'pausado' : 'borrador' }
}

/** Arma el cuerpo de GET /api/entregas/:n, o null si no se puede leer. Exportada para probarla. */
export async function armarEntrega(db, numero, ahora = new Date()) {
  const e = await buscarEntregaPorNumero(db, numero)
  if (!entregaSePuedeLeer(e, ahora)) return null
  const capitulos = await db
    .collection('capitulos')
    .find({ entrega: e._id })
    .sort({ numero: 1 })
    .toArray()
  return {
    numero: e.numero,
    titulo: e.titulo ?? null,
    fecha: aIso(e.fecha ?? e.publicarEn),
    cierre: Array.isArray(e.cierre) ? e.cierre : [],
    colofon: e.colofon ?? null,
    capitulos: capitulos.map((c) => armarCapitulo(c, ahora)),
  }
}

/** GET /api/entregas/:n: una entrega publicada con su índice. Sin sesión. */
export default async (req, context) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return error(405, 'Método no permitido.', { Allow: 'GET, HEAD' })
  }
  const numero = numeroDeRuta(context?.params?.n)
  if (numero === null) return noEncontrado()
  try {
    const db = await getDb()
    const entrega = await armarEntrega(db, numero, new Date())
    return entrega ? ok(entrega) : noEncontrado()
  } catch (err) {
    console.error('entrega: error al leer la base:', err?.message)
    return errorInterno()
  }
}

export const config = { path: '/api/entregas/:n' }
