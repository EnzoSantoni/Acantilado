// Reglas de la portada y los lugares para las funciones del panel.

export const CAMPOS_TEXTO = [
  'lineaSuperior',
  'frase',
  'cajaTitulo',
  'cajaParrafo',
  'calleIntro',
  'calleCierre',
  'pie',
]
export const CANTIDAD_CONCEPTO = 2
export const LARGO_CORTO = 300
export const LARGO_PARRAFO = 2000
export const LARGO_LUGAR = 200
export const LARGO_DETALLE = 300
export const LARGO_FECHA_LUGAR = 50
export const MAX_LUGARES = 100

const LARGOS = {
  lineaSuperior: LARGO_CORTO,
  frase: LARGO_CORTO,
  cajaTitulo: LARGO_CORTO,
  cajaParrafo: LARGO_PARRAFO,
  calleIntro: LARGO_PARRAFO,
  calleCierre: LARGO_PARRAFO,
  pie: LARGO_PARRAFO,
}

const NOMBRES = {
  lineaSuperior: 'La línea superior',
  frase: 'La frase',
  cajaTitulo: 'El título de la caja de Instagram',
  cajaParrafo: 'El párrafo de la caja de Instagram',
  calleIntro: 'La introducción de "Dónde salió a la calle"',
  calleCierre: 'El cierre de "Dónde salió a la calle"',
  pie: 'El pie',
}

/** Texto obligatorio, sin espacios sobrantes en los bordes. Devuelve `{ valor }` o `{ mensaje }`. */
function textoObligatorio(valor, nombre, largo) {
  if (typeof valor !== 'string') return { mensaje: `${nombre} tiene que ser un texto.` }
  const limpio = valor.trim()
  if (limpio === '') return { mensaje: `${nombre} no puede quedar vacío.` }
  if ([...limpio].length > largo) {
    return { mensaje: `${nombre} puede tener hasta ${largo} caracteres.` }
  }
  return { valor: limpio }
}

/** Valida los textos de la portada (todos son obligatorios). Devuelve `{ campos }` o `{ mensaje }`. */
export function validarTextosPortada(datos) {
  const campos = {}
  for (const campo of CAMPOS_TEXTO) {
    const r = textoObligatorio(datos[campo], NOMBRES[campo], LARGOS[campo])
    if (r.mensaje) return r
    campos[campo] = r.valor
  }
  const { concepto } = datos
  if (!Array.isArray(concepto) || concepto.length !== CANTIDAD_CONCEPTO) {
    return { mensaje: `El concepto tiene que tener ${CANTIDAD_CONCEPTO} párrafos.` }
  }
  campos.concepto = []
  for (const parrafo of concepto) {
    const r = textoObligatorio(parrafo, 'Cada párrafo del concepto', LARGO_PARRAFO)
    if (r.mensaje) return r
    campos.concepto.push(r.valor)
  }
  return { campos }
}

/** El documento de la portada tal como lo ve el panel (campos vacíos en `null`). */
export function armarPortadaPanel(doc) {
  const salida = {}
  for (const campo of CAMPOS_TEXTO) salida[campo] = doc?.[campo] ?? null
  salida.concepto = Array.isArray(doc?.concepto) ? doc.concepto : null
  salida.actualizada = doc?.actualizada ? new Date(doc.actualizada).toISOString() : null
  return salida
}

/** Valida un lugar (`detalle` opcional). Devuelve `{ campos }` o `{ mensaje }`. */
export function validarLugar(datos) {
  const lugar = textoObligatorio(datos.lugar, 'El lugar', LARGO_LUGAR)
  if (lugar.mensaje) return lugar
  const fecha = textoObligatorio(datos.fecha, 'La fecha', LARGO_FECHA_LUGAR)
  if (fecha.mensaje) return fecha
  let detalle = null
  if (datos.detalle !== undefined && datos.detalle !== null) {
    if (typeof datos.detalle !== 'string') return { mensaje: 'El detalle tiene que ser un texto.' }
    const limpio = datos.detalle.trim()
    if ([...limpio].length > LARGO_DETALLE) {
      return { mensaje: `El detalle puede tener hasta ${LARGO_DETALLE} caracteres.` }
    }
    detalle = limpio === '' ? null : limpio
  }
  return { campos: { lugar: lugar.valor, detalle, fecha: fecha.valor } }
}

export function armarLugarPanel(l) {
  return {
    id: String(l._id),
    lugar: l.lugar,
    detalle: l.detalle ?? null,
    fecha: l.fecha ?? null,
    orden: l.orden,
  }
}

/** Todos los lugares, en orden. */
export async function listaDeLugares(db) {
  const lugares = await db.collection('lugares').find({}).sort({ orden: 1, _id: 1 }).toArray()
  return lugares.map(armarLugarPanel)
}
