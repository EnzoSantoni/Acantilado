// Única función que hace la cuenta de "lo programado se publica solo".
// El estado guardado no cambia; acá se calcula el efectivo en cada pedido.

export const ESTADOS = ['borrador', 'programado', 'publicado', 'pausado']

/**
 * Estado efectivo de una entrega o un capítulo.
 * `programado` con `publicarEn` pasada o igual a `ahora` => `publicado`.
 * Todo lo demás se devuelve tal cual.
 */
export function estadoEfectivo(doc, ahora = new Date()) {
  const estado = doc?.estado
  if (estado !== 'programado') return estado
  if (!doc.publicarEn) return estado
  const cuando = new Date(doc.publicarEn).getTime()
  if (Number.isNaN(cuando)) return estado
  return cuando <= ahora.getTime() ? 'publicado' : 'programado'
}
