import { estadoEfectivo } from '../lib/estados.js'
import { getDb } from '../lib/db.js'
import {
  aIso,
  buscarEntregaPorNumero,
  capituloSePuedeLeer,
  entregaSePuedeLeer,
  numeroDeRuta,
  versionVisible,
} from '../lib/lectura.js'
import { error, errorInterno, noEncontrado, ok } from '../lib/respuestas.js'

/** El capítulo siguiente, solo con lo de su estado: nunca título ni texto. */
function armarSiguiente(c, ahora) {
  if (!c) return null
  const estado = estadoEfectivo(c, ahora)
  if (estado === 'publicado') return { numero: c.numero, estado: 'publicado' }
  if (estado === 'programado') {
    return { numero: c.numero, estado: 'programado', publicarEn: aIso(c.publicarEn) }
  }
  return { numero: c.numero, estado: estado === 'pausado' ? 'pausado' : 'borrador' }
}

/** Arma el cuerpo de GET /api/entregas/:n/capitulos/:c, o null si no se puede leer. Exportada para probarla. */
export async function armarCapitulo(db, n, c, ahora = new Date()) {
  const entrega = await buscarEntregaPorNumero(db, n)
  if (!entregaSePuedeLeer(entrega, ahora)) return null
  if (!Number.isInteger(c)) return null
  const capitulo = await db
    .collection('capitulos')
    .findOne({ entrega: entrega._id, numero: c })
  if (!capituloSePuedeLeer(entrega, capitulo, ahora)) return null
  const version = versionVisible(capitulo, ahora)
  if (!version) return null

  const hermanos = await db
    .collection('capitulos')
    .find({ entrega: entrega._id }, { projection: { numero: 1, estado: 1, publicarEn: 1 } })
    .sort({ numero: 1 })
    .toArray()
  const mayor = hermanos.reduce((m, h) => Math.max(m, h.numero), 0)
  const siguiente = hermanos.find((h) => h.numero > capitulo.numero) ?? null

  const comentarios = await db
    .collection('comentarios')
    .find({ capitulo: capitulo._id, estado: 'aprobado' })
    .sort({ creado: 1 })
    .toArray()

  return {
    numero: capitulo.numero,
    titulo: version.titulo,
    texto: version.texto,
    id: String(capitulo._id),
    esUltimo: capitulo.numero >= mayor,
    siguiente: armarSiguiente(siguiente, ahora),
    comentarios: comentarios.map((k) => ({
      nombre: k.nombre,
      texto: k.texto,
      creado: aIso(k.creado),
    })),
  }
}

/** GET /api/entregas/:n/capitulos/:c: un capítulo que se puede leer. Sin sesión. */
export default async (req, context) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return error(405, 'Método no permitido.', { Allow: 'GET, HEAD' })
  }
  const n = numeroDeRuta(context?.params?.n)
  const c = numeroDeRuta(context?.params?.c)
  if (n === null || c === null) return noEncontrado()
  try {
    const db = await getDb()
    const capitulo = await armarCapitulo(db, n, c, new Date())
    return capitulo ? ok(capitulo) : noEncontrado()
  } catch (err) {
    console.error('capitulo: error al leer la base:', err?.message)
    return errorInterno()
  }
}

export const config = { path: '/api/entregas/:n/capitulos/:c' }
