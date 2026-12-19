// Reglas de los comentarios (docs/comentarios.md): largos, estados y forma para el panel.

import { aIso } from './lectura.js'

export const LARGO_NOMBRE = 60
export const LARGO_TEXTO = 2000
export const MAX_COMENTARIOS_POR_VENTANA = 3
export const MAX_PENDIENTES_POR_CAPITULO = 50
export const ESTADOS_COMENTARIO = ['pendiente', 'aprobado', 'rechazado']

export const MENSAJES = {
  invalido:
    'Revisá el nombre y el comentario: no pueden quedar vacíos ni ser tan largos.',
  malasPalabras:
    'Tu comentario tiene palabras que no se publican. Revisalo y probá de nuevo.',
  demasiados: 'Mandaste varios comentarios seguidos. Probá de nuevo en unos minutos.',
  generico: 'No se pudo mandar. Probá de nuevo en un rato.',
}

/**
 * Recorta los bordes y saca los caracteres de control (menos el salto de línea y el
 * tab); los saltos \r\n pasan a \n. Devuelve el texto o null si no era un string.
 */
export function limpiarTexto(valor) {
  if (typeof valor !== 'string') return null
  const sinControl = [...valor.replace(/\r\n?/g, '\n')]
    .filter((c) => {
      const n = c.codePointAt(0)
      return n === 9 || n === 10 || (n >= 32 && n !== 127)
    })
    .join('')
  return sinControl.trim()
}

/** `true` si el largo (en caracteres, no en unidades UTF-16) está entre 1 y `max`. */
export function largoValido(texto, max) {
  if (texto === null) return false
  const largo = [...texto].length
  return largo >= 1 && largo <= max
}

export function estadoComentarioValido(estado) {
  return ESTADOS_COMENTARIO.includes(estado)
}

/**
 * Comentarios para el panel: `[{ id, nombre, texto, estado, destacado, creado, capitulo:
 * { numero, entrega } }]`. `entrega` es el número de la entrega.
 */
export async function armarComentariosPanel(db, comentarios) {
  if (comentarios.length === 0) return []
  const capitulos = await db
    .collection('capitulos')
    .find(
      { _id: { $in: comentarios.map((c) => c.capitulo) } },
      { projection: { numero: 1, entrega: 1 } },
    )
    .toArray()
  const entregas = await db
    .collection('entregas')
    .find(
      { _id: { $in: capitulos.map((c) => c.entrega) } },
      { projection: { numero: 1 } },
    )
    .toArray()
  const capPorId = new Map(capitulos.map((c) => [String(c._id), c]))
  const entPorId = new Map(entregas.map((e) => [String(e._id), e]))
  return comentarios.map((k) => {
    const cap = capPorId.get(String(k.capitulo))
    const ent = cap ? entPorId.get(String(cap.entrega)) : null
    return {
      id: String(k._id),
      nombre: k.nombre,
      texto: k.texto,
      estado: k.estado,
      destacado: !!k.destacado,
      creado: aIso(k.creado),
      capitulo: { numero: cap?.numero ?? null, entrega: ent?.numero ?? null },
    }
  })
}
