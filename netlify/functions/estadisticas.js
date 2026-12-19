import { getDb } from '../lib/db.js'
import {
  MAX_AVISOS_POR_VENTANA,
  TEMA_LIMITE,
  sumarAviso,
  validarAviso,
} from '../lib/estadisticas.js'
import { capituloSePuedeLeer } from '../lib/lectura.js'
import { leerSal, registrarIntento } from '../lib/limites.js'
import { datosInvalidos, error, errorInterno, sinContenido } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function avisar(req, context, db, ahora) {
  // Público: sin sesión, pero con Content-Type JSON, Origin y tope de 200 KB.
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const { aviso, mensaje } = validarAviso(datos)
  if (mensaje) return datosInvalidos(mensaje)

  // Desde acá, 204 siempre: si no suma (límite, capítulo que no se lee) no se dan pistas.
  const pasa = await registrarIntento(db, {
    tema: TEMA_LIMITE,
    ip: context?.ip,
    sal: leerSal(),
    ahora,
    max: MAX_AVISOS_POR_VENTANA,
  })
  if (!pasa) return sinContenido()

  if (aviso.destino !== 'portada') {
    const capitulo = await db.collection('capitulos').findOne({ _id: aviso.destino })
    const entrega = capitulo
      ? await db.collection('entregas').findOne({ _id: capitulo.entrega })
      : null
    if (!capituloSePuedeLeer(entrega, capitulo, ahora)) return sinContenido()
  }
  await sumarAviso(db, aviso, ahora)
  return sinContenido()
}

/** Handler con dependencias inyectables (para los tests). */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req, context) => {
    if (req.method !== 'POST') {
      return error(405, 'Método no permitido.', { Allow: 'POST' })
    }
    try {
      const db = await obtenerDb()
      return await avisar(req, context, db, ahora())
    } catch (err) {
      // Nunca se loguea la IP.
      console.error('estadisticas: error:', err?.message)
      return errorInterno()
    }
  }
}

export default crearHandler()

export const config = { path: '/api/estadisticas' }
