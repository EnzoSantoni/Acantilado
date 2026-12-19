// Reglas y armado de capítulos para las funciones del panel.

import { getDb } from './db.js'
import { idDeRuta } from './entregas.js'
import { estadoEfectivo } from './estados.js'
import { aIso } from './lectura.js'
import { error, errorInterno, noEncontrado } from './respuestas.js'
import { exigirSesion } from './sesion.js'

export const LARGO_TITULO = 200
// El cuerpo entero del pedido no puede pasar de 200 KB (validar.js): el texto, un poco menos.
export const MAX_TEXTO_BYTES = 180 * 1024
export const MINUTOS_ENTRE_AUTOGUARDADOS = 5
export const MAX_VERSIONES = 50
export const MENSAJE_NO_EXISTE = 'No se encontró el capítulo.'

export function contarPalabras(texto) {
  const limpio = typeof texto === 'string' ? texto.trim() : ''
  return limpio === '' ? 0 : limpio.split(/\s+/).length
}

/**
 * Valida `{ titulo, texto }`. El título vacío es "sin título" (null). El texto no se
 * toca (ni se recorta): es de Abril. Devuelve `{ titulo, texto }` o `{ mensaje }`.
 */
export function validarBorrador(datos) {
  const { titulo, texto } = datos
  if (titulo !== null && titulo !== undefined && typeof titulo !== 'string') {
    return { mensaje: 'El título tiene que ser un texto.' }
  }
  const limpio = typeof titulo === 'string' ? titulo.trim() : ''
  if (limpio.length > LARGO_TITULO) {
    return { mensaje: `El título puede tener hasta ${LARGO_TITULO} caracteres.` }
  }
  if (typeof texto !== 'string') return { mensaje: 'El texto tiene que ser un texto.' }
  if (Buffer.byteLength(texto, 'utf8') > MAX_TEXTO_BYTES) {
    return { mensaje: 'El texto es demasiado largo.' }
  }
  return { titulo: limpio === '' ? null : limpio, texto }
}

/** Cuerpo de un capítulo para el panel (fechas ISO UTC). `entrega` es el documento de su entrega. */
export function armarCapituloPanel(c, entrega, ahora) {
  const version = (v, extra) =>
    v ? { titulo: v.titulo ?? null, texto: v.texto ?? '', ...extra(v) } : null
  return {
    id: String(c._id),
    numero: c.numero,
    entrega: entrega ? { id: String(entrega._id), numero: entrega.numero } : null,
    estado: c.estado,
    estadoEfectivo: estadoEfectivo(c, ahora),
    publicarEn: aIso(c.publicarEn),
    publicado: version(c.publicado, (v) => ({ fecha: aIso(v.fecha) })),
    borrador: version(c.borrador, (v) => ({ actualizado: aIso(v.actualizado) })),
    cambiosEn: aIso(c.cambiosEn),
    creado: aIso(c.creado),
    actualizado: aIso(c.actualizado),
  }
}

/**
 * Un capítulo programado que nunca se publicó y todavía no salió: su `publicado` es
 * solo una copia (marcada con `programada`) para que salga el día de la fecha.
 */
export function esProgramadoSinSalir(c, ahora) {
  return !!c.publicado?.programada && estadoEfectivo(c, ahora) === 'programado'
}

/**
 * Cambios a `$set` para guardar un nuevo borrador en `c`. Si un "Publicar cambios"
 * programado ya llegó (la API pública ya sirve el borrador), primero fija ese borrador
 * como publicado: así seguir escribiendo no se ve hasta el próximo "Publicar cambios".
 */
export function cambiosDeBorrador(c, { titulo, texto }, ahora) {
  const set = { borrador: { titulo, texto, actualizado: ahora }, actualizado: ahora }
  const cuando = c.cambiosEn ? new Date(c.cambiosEn).getTime() : NaN
  if (!Number.isNaN(cuando) && cuando <= ahora.getTime() && c.borrador) {
    set.publicado = {
      titulo: c.borrador.titulo ?? null,
      texto: c.borrador.texto ?? '',
      fecha: c.publicado?.fecha ?? ahora,
    }
    set.cambiosEn = null
  } else if (esProgramadoSinSalir(c, ahora)) {
    // Nadie lo leyó todavía: la copia que va a salir acompaña lo que escribe Abril.
    set.publicado = { titulo, texto, fecha: c.publicado.fecha, programada: true }
  }
  return set
}

/** Guarda una versión y deja solo las últimas `MAX_VERSIONES`. */
export async function guardarVersion(db, capituloId, { titulo, texto }, motivo, ahora) {
  const versiones = db.collection('versiones')
  await versiones.insertOne({ capitulo: capituloId, titulo, texto, guardada: ahora, motivo })
  const sobran = await versiones
    .find({ capitulo: capituloId }, { projection: { _id: 1 } })
    .sort({ guardada: -1, _id: -1 })
    .skip(MAX_VERSIONES)
    .toArray()
  if (sobran.length > 0) {
    await versiones.deleteMany({ _id: { $in: sobran.map((v) => v._id) } })
  }
}

/**
 * Arma una función `crearHandler({ obtenerDb, ahora })` con lo común del panel: método,
 * base, sesión primero, id de la ruta y el 500 genérico. `atender` recibe
 * `{ req, db, id, ahora, context }` y devuelve la Response.
 */
export function crearHandlerPanel({
  nombre,
  permitidos,
  atender,
  mensajeNoExiste = MENSAJE_NO_EXISTE,
  conId = true,
}) {
  return ({ obtenerDb = getDb, ahora = () => new Date() } = {}) =>
    async (req, context) => {
      if (!permitidos.includes(req.method)) {
        return error(405, 'Método no permitido.', { Allow: permitidos.join(', ') })
      }
      try {
        const db = await obtenerDb()
        const ahoraDate = ahora()
        // Primero la sesión, antes de mirar nada más.
        const { respuesta } = await exigirSesion(req, db, ahoraDate)
        if (respuesta) return respuesta
        // Las rutas sin `:id` (listas, portada) lo piden con `conId: false`.
        const id = conId ? idDeRuta(context?.params?.id) : null
        if (conId && !id) return noEncontrado(mensajeNoExiste)
        return await atender({ req, db, id, ahora: ahoraDate, context })
      } catch (err) {
        console.error(`${nombre}: error:`, err?.message)
        return errorInterno()
      }
    }
}
