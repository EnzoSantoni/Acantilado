// Argentina: America/Argentina/Buenos_Aires, UTC−3 fijo (sin horario de verano).
// En la base todo va en UTC; Abril y los lectores ven hora de Argentina.

export const ZONA = 'America/Argentina/Buenos_Aires'
const OFFSET_HORAS = 3
const OFFSET_MS = OFFSET_HORAS * 60 * 60 * 1000

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

const pad = (n, largo = 2) => String(n).padStart(largo, '0')

/** Hora de pared de Argentina de un instante UTC, como Date con campos UTC. */
function pared(fecha) {
  return new Date(new Date(fecha).getTime() - OFFSET_MS)
}

/**
 * Pasa una fecha y hora de Argentina a un Date (UTC).
 * Acepta (anio, mes 1-12, dia, hora = 0, minuto = 0) o un string
 * "YYYY-MM-DD" / "YYYY-MM-DDTHH:mm" (sin zona: se toma como hora de Argentina).
 * Devuelve null si no es una fecha real.
 */
export function argentinaAUtc(...args) {
  let anio, mes, dia, hora = 0, minuto = 0
  if (typeof args[0] === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(args[0])
    if (!m) return null
    ;[anio, mes, dia] = [m[1], m[2], m[3]].map(Number)
    if (m[4] !== undefined) [hora, minuto] = [Number(m[4]), Number(m[5])]
  } else {
    ;[anio, mes, dia, hora = 0, minuto = 0] = args.map(Number)
  }
  const utc = new Date(Date.UTC(anio, mes - 1, dia, hora + OFFSET_HORAS, minuto))
  const p = pared(utc)
  const coincide =
    p.getUTCFullYear() === anio &&
    p.getUTCMonth() === mes - 1 &&
    p.getUTCDate() === dia &&
    p.getUTCHours() === hora &&
    p.getUTCMinutes() === minuto
  return coincide ? utc : null
}

/** Un Date (UTC) a sus partes en hora de Argentina. */
export function utcAArgentina(fecha) {
  const p = pared(fecha)
  return {
    anio: p.getUTCFullYear(),
    mes: p.getUTCMonth() + 1,
    dia: p.getUTCDate(),
    hora: p.getUTCHours(),
    minuto: p.getUTCMinutes(),
  }
}

/** "El día" de Argentina de un instante, como YYYY-MM-DD. Cambia a las 00:00 de Argentina (03:00 UTC). */
export function diaArgentina(fecha = new Date()) {
  const { anio, mes, dia } = utcAArgentina(fecha)
  return `${pad(anio, 4)}-${pad(mes)}-${pad(dia)}`
}

/** Nombre del mes en español, en minúscula, según Argentina. */
export function mesArgentina(fecha) {
  return MESES[utcAArgentina(fecha).mes - 1]
}

/** "15 de febrero" (fecha de Argentina, sin el año). */
export function fechaCorta(fecha) {
  const { dia, mes } = utcAArgentina(fecha)
  return `${dia} de ${MESES[mes - 1]}`
}

/** "Sale el 15 de febrero". */
export function textoSale(fecha) {
  return `Sale el ${fechaCorta(fecha)}`
}
