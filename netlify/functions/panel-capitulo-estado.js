import { armarCapituloPanel, crearHandlerPanel, guardarVersion } from '../lib/capitulos.js'
import { estadoValido, parsearFechaArgentina } from '../lib/entregas.js'
import { estadoEfectivo } from '../lib/estados.js'
import { datosInvalidos, noEncontrado, ok } from '../lib/respuestas.js'
import { leerJson, validarEscritura } from '../lib/validar.js'

/** La copia publicada sin la marca `programada`. */
const sinMarca = ({ titulo, texto, fecha }) => ({ titulo, texto, fecha })

async function cambiar({ req, db, id, ahora }) {
  const invalido = validarEscritura(req)
  if (invalido) return invalido
  const { datos, respuesta } = await leerJson(req)
  if (respuesta) return respuesta

  if (!estadoValido(datos.estado)) {
    return datosInvalidos('El estado tiene que ser borrador, programado, publicado o pausado.')
  }
  let cuando = null
  if (datos.estado === 'programado') {
    // Forma única: "AAAA-MM-DDTHH:mm" en hora de Argentina (lo que manda el panel).
    cuando = parsearFechaArgentina(datos.publicarEn)
    if (!cuando) {
      return datosInvalidos(
        'Para programar hace falta una fecha y hora válidas ("AAAA-MM-DDTHH:mm", hora de Argentina).',
      )
    }
    if (cuando.getTime() <= ahora.getTime()) {
      return datosInvalidos('La fecha para programar tiene que ser futura.')
    }
  }

  const capitulos = db.collection('capitulos')
  const capitulo = await capitulos.findOne({ _id: id })
  if (!capitulo) return noEncontrado('No se encontró el capítulo.')

  const b = capitulo.borrador ?? { titulo: null, texto: '' }
  const copia = (fecha, programada) => ({
    titulo: b.titulo ?? null,
    texto: b.texto ?? '',
    fecha,
    ...(programada ? { programada: true } : {}),
  })
  // `publicado` con la marca `programada`: copia que nadie leyó (ver lib/capitulos.js).
  const marcada = !!capitulo.publicado?.programada
  const yaSalio = marcada && estadoEfectivo(capitulo, ahora) === 'publicado'
  const set = { estado: datos.estado, publicarEn: cuando, actualizado: ahora }
  let versionDePublicacion = null

  if (datos.estado === 'publicado') {
    if (!capitulo.publicado || (marcada && !yaSalio)) {
      // Nunca se publicó: el borrador pasa a ser lo publicado, con la fecha de hoy.
      set.publicado = copia(ahora)
      versionDePublicacion = set.publicado
    } else if (marcada) {
      // Ya había salido por su fecha: se le saca la marca y se conserva su fecha.
      set.publicado = sinMarca(capitulo.publicado)
      versionDePublicacion = set.publicado
    }
  } else if (datos.estado === 'programado') {
    if (!capitulo.publicado || (marcada && !yaSalio)) {
      set.publicado = copia(cuando, true)
    } else if (yaSalio) {
      set.publicado = sinMarca(capitulo.publicado)
    }
  } else if (marcada) {
    // borrador o pausado: si nadie llegó a leerlo, vuelve a no estar publicado.
    if (yaSalio) {
      set.publicado = sinMarca(capitulo.publicado)
    } else {
      set.publicado = null
    }
  }

  const despues = await capitulos.findOneAndUpdate(
    { _id: id },
    { $set: set },
    { returnDocument: 'after' },
  )
  if (!despues) return noEncontrado('No se encontró el capítulo.')
  if (versionDePublicacion) {
    await guardarVersion(db, id, versionDePublicacion, 'publicacion', ahora)
  }
  const entrega = await db.collection('entregas').findOne({ _id: despues.entrega })
  return ok(armarCapituloPanel(despues, entrega, ahora))
}

/** Handler con dependencias inyectables (para los tests). */
export const crearHandler = crearHandlerPanel({
  nombre: 'panel-capitulo-estado',
  permitidos: ['PUT'],
  atender: cambiar,
})

export default crearHandler()

export const config = { path: '/api/panel/capitulos/:id/estado' }
