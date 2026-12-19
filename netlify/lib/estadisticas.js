// Estadísticas propias (docs/estadisticas.md): contadores por destino y día, sin
// nada que identifique al lector. Los totales de likes van aparte, uno por capítulo.

import { diaArgentina } from './fechas.js'
import { esErrorDuplicado, idDeRuta } from './entregas.js'

export const MAX_AVISOS_POR_VENTANA = 120
export const TEMA_LIMITE = 'estadisticas'
export const PORCENTAJES = [25, 50, 75, 100]
export const MENSAJE_INVALIDO = 'El aviso no es válido.'

const CONTADORES = ['visitas', 'lecturas', 'avance25', 'avance50', 'avance75', 'avance100']

/**
 * Valida el cuerpo de `POST /api/estadisticas`. Devuelve `{ aviso }` con
 * `{ destino: "portada" | ObjectId, contador }` o `{ mensaje }` si el formato no sirve.
 */
export function validarAviso(datos) {
  const { tipo, destino, porcentaje } = datos
  if (tipo !== 'visita' && tipo !== 'lectura' && tipo !== 'avance') {
    return { mensaje: MENSAJE_INVALIDO }
  }
  if (destino === 'portada') {
    // La portada solo cuenta visitas.
    return tipo === 'visita'
      ? { aviso: { destino: 'portada', contador: 'visitas' } }
      : { mensaje: MENSAJE_INVALIDO }
  }
  const id = idDeRuta(destino)
  if (!id) return { mensaje: MENSAJE_INVALIDO }
  if (tipo === 'visita') return { aviso: { destino: id, contador: 'visitas' } }
  if (tipo === 'lectura') return { aviso: { destino: id, contador: 'lecturas' } }
  if (!PORCENTAJES.includes(porcentaje)) return { mensaje: MENSAJE_INVALIDO }
  return { aviso: { destino: id, contador: `avance${porcentaje}` } }
}

/** Suma uno al contador del destino en el día de Argentina de `ahora` (upsert). */
export async function sumarAviso(db, { destino, contador }, ahora) {
  const dia = diaArgentina(ahora)
  const coleccion = db.collection('estadisticas')
  // Los demás contadores nacen en cero para que el documento siempre tenga la misma forma.
  const alNacer = Object.fromEntries(CONTADORES.filter((c) => c !== contador).map((c) => [c, 0]))
  const filtro = { destino, dia }
  const cambio = { $inc: { [contador]: 1 }, $setOnInsert: alNacer }
  try {
    await coleccion.updateOne(filtro, cambio, { upsert: true })
  } catch (err) {
    // Dos avisos a la vez pueden pelearse por crear el documento del día: se reintenta una vez.
    if (!esErrorDuplicado(err)) throw err
    await coleccion.updateOne(filtro, cambio, { upsert: true })
  }
}

/** Suma o resta uno al total de likes de un capítulo. Nunca baja de cero. */
export async function cambiarLike(db, capituloId, marcado) {
  const likes = db.collection('likes')
  if (marcado) {
    await likes.updateOne({ _id: capituloId }, { $inc: { total: 1 } }, { upsert: true })
    return
  }
  await likes.updateOne({ _id: capituloId, total: { $gt: 0 } }, { $inc: { total: -1 } })
}

/** Borra las estadísticas y los likes de capítulos que se borraron (ids: ObjectId). */
export async function borrarEstadisticasDe(db, ids) {
  if (ids.length === 0) return
  await db.collection('estadisticas').deleteMany({ destino: { $in: ids } })
  await db.collection('likes').deleteMany({ _id: { $in: ids } })
}

const vacio = () => ({ visitas: 0, lecturas: 0, likes: 0, avance: { 25: 0, 50: 0, 75: 0, 100: 0 } })

/**
 * Totales históricos por capítulo (todos los días juntos). Devuelve un Map con
 * `String(id)` -> `{ visitas, lecturas, likes, avance }` y la suma de la portada.
 * Con `ids`, solo esos capítulos; sin `ids`, todos los que tengan algo.
 */
export async function totalesPorCapitulo(db, ids) {
  const filtroDestino = ids ? { $in: ids } : { $ne: 'portada' }
  const [dias, likes, portada] = await Promise.all([
    db
      .collection('estadisticas')
      .aggregate([
        { $match: { destino: filtroDestino } },
        {
          $group: {
            _id: '$destino',
            visitas: { $sum: '$visitas' },
            lecturas: { $sum: '$lecturas' },
            avance25: { $sum: '$avance25' },
            avance50: { $sum: '$avance50' },
            avance75: { $sum: '$avance75' },
            avance100: { $sum: '$avance100' },
          },
        },
      ])
      .toArray(),
    db
      .collection('likes')
      .find(ids ? { _id: { $in: ids } } : {})
      .toArray(),
    ids
      ? Promise.resolve([])
      : db
          .collection('estadisticas')
          .aggregate([
            { $match: { destino: 'portada' } },
            { $group: { _id: null, visitas: { $sum: '$visitas' } } },
          ])
          .toArray(),
  ])

  const porId = new Map()
  const de = (id) => {
    const clave = String(id)
    if (!porId.has(clave)) porId.set(clave, vacio())
    return porId.get(clave)
  }
  for (const d of dias) {
    const t = de(d._id)
    t.visitas = d.visitas
    t.lecturas = d.lecturas
    t.avance = { 25: d.avance25, 50: d.avance50, 75: d.avance75, 100: d.avance100 }
  }
  for (const l of likes) de(l._id).likes = l.total ?? 0
  return { porId, visitasPortada: portada[0]?.visitas ?? 0, vacio }
}
