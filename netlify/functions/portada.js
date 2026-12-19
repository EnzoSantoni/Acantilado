import { estadoEfectivo } from '../lib/estados.js'
import { getDb } from '../lib/db.js'
import { aIso, capituloSePuedeLeer } from '../lib/lectura.js'
import { error, errorInterno, ok } from '../lib/respuestas.js'

const MAX_DESTACADOS = 6
const CAMPOS_TEXTOS = [
  'lineaSuperior',
  'frase',
  'concepto',
  'cajaTitulo',
  'cajaParrafo',
  'calleIntro',
  'calleCierre',
  'pie',
]

function armarTextos(doc) {
  const textos = {}
  for (const campo of CAMPOS_TEXTOS) textos[campo] = doc?.[campo] ?? null
  return textos
}

/** Una entrega tal como la ve el lector, con solo los campos de su estado. */
function armarEntrega(e, ahora) {
  const estado = estadoEfectivo(e, ahora)
  const titulo = e.titulo ?? null
  if (estado === 'publicado') {
    return {
      numero: e.numero,
      titulo,
      estado: 'publicado',
      fecha: aIso(e.fecha ?? e.publicarEn),
      rango: e.rango ?? null,
      lectura: e.lectura ?? null,
    }
  }
  if (estado === 'programado') {
    return {
      numero: e.numero,
      titulo,
      rango: e.rango ?? null,
      estado: 'programado',
      publicarEn: aIso(e.publicarEn),
    }
  }
  return {
    numero: e.numero,
    titulo,
    rango: e.rango ?? null,
    estado: 'no-publicado',
    mesPrevisto: e.mesPrevisto ?? null,
  }
}

/** Los comentarios destacados de capítulos que se pueden leer (máx. 6, más recientes primero). */
async function armarDestacados(db, entregas, ahora) {
  const comentarios = await db
    .collection('comentarios')
    .find({ estado: 'aprobado', destacado: true })
    .sort({ creado: -1 })
    .toArray()
  if (comentarios.length === 0) return []

  const capitulos = await db
    .collection('capitulos')
    .find({ _id: { $in: comentarios.map((c) => c.capitulo) } })
    .toArray()
  const capPorId = new Map(capitulos.map((c) => [String(c._id), c]))
  const entPorId = new Map(entregas.map((e) => [String(e._id), e]))

  // Los que se pueden leer, hasta el máximo.
  const elegidos = []
  for (const c of comentarios) {
    const cap = capPorId.get(String(c.capitulo))
    const ent = cap ? entPorId.get(String(cap.entrega)) : null
    if (!capituloSePuedeLeer(ent, cap, ahora)) continue
    elegidos.push({ c, cap, ent })
    if (elegidos.length === MAX_DESTACADOS) break
  }
  if (elegidos.length === 0) return []

  // Una sola consulta (sin texto) para saber cuál es el primer capítulo de cada entrega,
  // legible o no: así lo considera el sitio (índice 0 de todos los capítulos de la entrega).
  const idsEntregas = [...new Set(elegidos.map(({ ent }) => ent._id))]
  const hermanos = await db
    .collection('capitulos')
    .find({ entrega: { $in: idsEntregas } }, { projection: { publicado: 0, borrador: 0 } })
    .toArray()
  const primeroPorEntrega = new Map()
  for (const h of hermanos) {
    const clave = String(h.entrega)
    const actual = primeroPorEntrega.get(clave)
    if (actual === undefined || h.numero < actual) primeroPorEntrega.set(clave, h.numero)
  }

  return elegidos.map(({ c, cap, ent }) => ({
    nombre: c.nombre,
    texto: c.texto,
    capitulo: {
      numero: cap.numero,
      entrega: ent.numero,
      primero: primeroPorEntrega.get(String(cap.entrega)) === cap.numero,
    },
  }))
}

/** Arma el cuerpo de GET /api/portada. Exportada para probarla directo. */
export async function armarPortada(db, ahora = new Date()) {
  const [doc, entregas, lugares] = await Promise.all([
    db.collection('portada').findOne({ _id: 'portada' }),
    db.collection('entregas').find({}).sort({ numero: 1 }).toArray(),
    db.collection('lugares').find({}).sort({ orden: 1 }).toArray(),
  ])
  return {
    textos: armarTextos(doc),
    entregas: entregas.map((e) => armarEntrega(e, ahora)),
    lugares: lugares.map((l) => ({
      lugar: l.lugar,
      detalle: l.detalle ?? null,
      fecha: l.fecha ?? null,
    })),
    destacados: await armarDestacados(db, entregas, ahora),
  }
}

/** GET /api/portada: todo lo que necesita la portada. Sin sesión. */
export default async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return error(405, 'Método no permitido.', { Allow: 'GET, HEAD' })
  }
  try {
    const db = await getDb()
    return ok(await armarPortada(db, new Date()))
  } catch (err) {
    // El detalle va al log, sin datos de lectores; al navegador, un mensaje genérico.
    console.error('portada: error al leer la base:', err?.message)
    return errorInterno()
  }
}

export const config = { path: '/api/portada' }
