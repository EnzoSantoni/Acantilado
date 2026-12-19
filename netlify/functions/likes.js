import { getDb } from '../lib/db.js'
import { idDeRuta } from '../lib/entregas.js'
import { MAX_AVISOS_POR_VENTANA, TEMA_LIMITE, cambiarLike } from '../lib/estadisticas.js'
import { capituloSePuedeLeer } from '../lib/lectura.js'
import { leerSal, registrarIntento } from '../lib/limites.js'
import {
  datosInvalidos,
  error,
  errorInterno,
  noEncontrado,
  sinContenido,
} from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function marcar(req, context, db, ahora) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const id = idDeRuta(context?.params?.capitulo)
  if (!id) return noEncontrado('No se encontró el capítulo.')
  if (typeof datos.marcado !== 'boolean') {
    return datosInvalidos('Marcado tiene que ser verdadero o falso.')
  }

  // Solo capítulos que se pueden leer ("no publicado" y "no existe" son lo mismo).
  const capitulo = await db.collection('capitulos').findOne({ _id: id })
  const entrega = capitulo
    ? await db.collection('entregas').findOne({ _id: capitulo.entrega })
    : null
  if (!capituloSePuedeLeer(entrega, capitulo, ahora)) {
    return noEncontrado('No se encontró el capítulo.')
  }

  // Pasado el límite no suma, pero responde igual (sin dar pistas).
  const pasa = await registrarIntento(db, {
    tema: TEMA_LIMITE,
    ip: context?.ip,
    sal: leerSal(),
    ahora,
    max: MAX_AVISOS_POR_VENTANA,
  })
  if (pasa) await cambiarLike(db, id, datos.marcado)
  return sinContenido()
}

/** Handler con dependencias inyectables (para los tests). */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req, context) => {
    if (req.method !== 'PUT') {
      return error(405, 'Método no permitido.', { Allow: 'PUT' })
    }
    try {
      const db = await obtenerDb()
      return await marcar(req, context, db, ahora())
    } catch (err) {
      console.error('likes: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/likes/:capitulo' }
