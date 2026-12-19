import { armarCapituloPanel, crearHandlerPanel, guardarVersion } from '../lib/capitulos.js'
import { parsearFechaArgentina } from '../lib/entregas.js'
import { estadoEfectivo } from '../lib/estados.js'
import { conflicto, datosInvalidos, noEncontrado, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

async function publicarCambios({ req, db, id, ahora }) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  let cuando = null
  if (datos.en !== undefined && datos.en !== null) {
    cuando = parsearFechaArgentina(datos.en)
    if (!cuando) {
      return datosInvalidos(
        'La fecha tiene que ser válida ("AAAA-MM-DDTHH:mm", hora de Argentina).',
      )
    }
    if (cuando.getTime() <= ahora.getTime()) {
      return datosInvalidos('La fecha para publicar los cambios tiene que ser futura.')
    }
  }

  const capitulos = db.collection('capitulos')
  const capitulo = await capitulos.findOne({ _id: id })
  if (!capitulo) return noEncontrado('No se encontró el capítulo.')
  if (estadoEfectivo(capitulo, ahora) !== 'publicado' || !capitulo.publicado || !capitulo.borrador) {
    return conflicto('Solo se pueden publicar cambios de un capítulo publicado.')
  }

  const set = { actualizado: ahora }
  let publicadoNuevo = null
  if (cuando) {
    set.cambiosEn = cuando
  } else {
    publicadoNuevo = {
      titulo: capitulo.borrador.titulo ?? null,
      texto: capitulo.borrador.texto ?? '',
      // Conserva la fecha de la primera publicación.
      fecha: capitulo.publicado.fecha ?? ahora,
    }
    set.publicado = publicadoNuevo
    set.cambiosEn = null
  }
  const despues = await capitulos.findOneAndUpdate(
    { _id: id },
    { $set: set },
    { returnDocument: 'after' },
  )
  if (!despues) return noEncontrado('No se encontró el capítulo.')
  if (publicadoNuevo) await guardarVersion(db, id, publicadoNuevo, 'publicacion', ahora)
  const entrega = await db.collection('entregas').findOne({ _id: despues.entrega })
  return ok(armarCapituloPanel(despues, entrega, ahora))
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-capitulo-publicar-cambios',
  permitidos: ['POST'],
  atender: publicarCambios,
})

export default crearHandler()

export const config = { path: '/api/panel/capitulos/:id/publicar-cambios' }
