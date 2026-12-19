import { getDb } from '../lib/db.js'
import {
  LARGO_NOMBRE,
  LARGO_TEXTO,
  MAX_COMENTARIOS_POR_VENTANA,
  MAX_PENDIENTES_POR_CAPITULO,
  MENSAJES,
  largoValido,
  limpiarTexto,
} from '../lib/comentarios.js'
import { idDeRuta } from '../lib/entregas.js'
import { capituloSePuedeLeer } from '../lib/lectura.js'
import { leerSal, registrarIntento } from '../lib/limites.js'
import { tieneMalasPalabras } from '../lib/malas-palabras.js'
import { datosInvalidos, error, errorInterno, recibido } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function comentar(req, context, db, ahora) {
  // Público: sin sesión, pero con Content-Type JSON, Origin y tope de 200 KB.
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  // Campo trampa: si trae algo, 202 como si nada y no se guarda.
  if (datos.sitio !== undefined && datos.sitio !== null && datos.sitio !== '') {
    return recibido({ estado: 'pendiente' })
  }

  const capituloId = idDeRuta(datos.capitulo)
  const nombre = limpiarTexto(datos.nombre)
  const texto = limpiarTexto(datos.texto)
  if (!capituloId || !largoValido(nombre, LARGO_NOMBRE) || !largoValido(texto, LARGO_TEXTO)) {
    return datosInvalidos(MENSAJES.invalido)
  }
  if (tieneMalasPalabras(nombre) || tieneMalasPalabras(texto)) return datosInvalidos(MENSAJES.malasPalabras)

  // Solo se comenta un capítulo que se puede leer.
  const capitulo = await db.collection('capitulos').findOne({ _id: capituloId })
  const entrega = capitulo
    ? await db.collection('entregas').findOne({ _id: capitulo.entrega })
    : null
  if (!capituloSePuedeLeer(entrega, capitulo, ahora)) return datosInvalidos(MENSAJES.generico)

  const comentarios = db.collection('comentarios')
  const pendientes = await comentarios.countDocuments({
    capitulo: capituloId,
    estado: 'pendiente',
  })
  if (pendientes >= MAX_PENDIENTES_POR_CAPITULO) return error(429, MENSAJES.demasiados)

  const pasa = await registrarIntento(db, {
    tema: 'comentarios',
    ip: context?.ip,
    sal: leerSal(),
    ahora,
    max: MAX_COMENTARIOS_POR_VENTANA,
  })
  if (!pasa) return error(429, MENSAJES.demasiados)

  await comentarios.insertOne({
    capitulo: capituloId,
    nombre,
    texto,
    estado: 'pendiente',
    destacado: false,
    creado: ahora,
  })
  return recibido({ estado: 'pendiente' })
}

/** Handler con dependencias inyectables (para los tests). */
export function crearHandler({ obtenerDb = getDb, ahora = () => new Date() } = {}) {
  return async (req, context) => {
    if (req.method !== 'POST') {
      return error(405, 'Método no permitido.', { Allow: 'POST' })
    }
    try {
      const db = await obtenerDb()
      return await comentar(req, context, db, ahora())
    } catch (err) {
      // Nunca se loguean la IP ni lo que escribió el lector.
      console.error('comentarios: error:', err?.message)
      return errorInterno(MENSAJES.generico)
    }
  }
}

export default crearHandler()

export const config = { path: '/api/comentarios' }
