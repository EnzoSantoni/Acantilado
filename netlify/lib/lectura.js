// Reglas de lectura compartidas por la API pública. Todo recibe `ahora`
// para que se pueda probar sin esperar. El estado efectivo sale de estados.js.

import { estadoEfectivo } from './estados.js'

/** Entero positivo a partir de un parámetro de ruta ("2"), o null si no es válido. */
export function numeroDeRuta(valor) {
  if (typeof valor !== 'string' || !/^[1-9]\d{0,5}$/.test(valor)) return null
  return Number(valor)
}

/** Una entrega se lee solo si está publicada (efectivamente). */
export function entregaSePuedeLeer(entrega, ahora = new Date()) {
  return !!entrega && estadoEfectivo(entrega, ahora) === 'publicado'
}

/** Un capítulo se lee solo si él y su entrega están publicados (efectivamente). */
export function capituloSePuedeLeer(entrega, capitulo, ahora = new Date()) {
  return (
    entregaSePuedeLeer(entrega, ahora) &&
    !!capitulo &&
    estadoEfectivo(capitulo, ahora) === 'publicado'
  )
}

/** Busca una entrega por número (o null). */
export async function buscarEntregaPorNumero(db, numero) {
  if (!Number.isInteger(numero)) return null
  return db.collection('entregas').findOne({ numero })
}

/** Fecha a ISO UTC (o null si no hay una fecha válida). */
export function aIso(fecha) {
  if (!fecha) return null
  const d = new Date(fecha)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}
