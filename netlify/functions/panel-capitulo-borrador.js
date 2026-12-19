import {
  MINUTOS_ENTRE_AUTOGUARDADOS,
  cambiosDeBorrador,
  crearHandlerPanel,
  guardarVersion,
  validarBorrador,
} from '../lib/capitulos.js'
import { aIso } from '../lib/lectura.js'
import { datosInvalidos, noEncontrado, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function guardar({ req, db, id, ahora }) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  const { titulo, texto, mensaje } = validarBorrador(datos)
  if (mensaje) return datosInvalidos(mensaje)

  const capitulos = db.collection('capitulos')
  const capitulo = await capitulos.findOne({ _id: id })
  if (!capitulo) return noEncontrado('No se encontró el capítulo.')

  // Solo el borrador: lo que ve el lector (`publicado`) no cambia hasta "Publicar cambios".
  await capitulos.updateOne(
    { _id: id },
    { $set: cambiosDeBorrador(capitulo, { titulo, texto }, ahora) },
  )

  // Una versión como mucho cada 5 minutos de autoguardado, y no si no cambió nada.
  const [ultima] = await db
    .collection('versiones')
    .find({ capitulo: id })
    .sort({ guardada: -1, _id: -1 })
    .limit(1)
    .toArray()
  const pasaron = ultima
    ? ahora.getTime() - new Date(ultima.guardada).getTime() > MINUTOS_ENTRE_AUTOGUARDADOS * 60 * 1000
    : true
  const igual = ultima && ultima.texto === texto && (ultima.titulo ?? null) === titulo
  if (pasaron && !igual) {
    await guardarVersion(db, id, { titulo, texto }, 'autoguardado', ahora)
  }
  return ok({ actualizado: aIso(ahora) })
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-capitulo-borrador',
  permitidos: ['PUT'],
  atender: guardar,
})

export default crearHandler()

export const config = { path: '/api/panel/capitulos/:id/borrador' }
