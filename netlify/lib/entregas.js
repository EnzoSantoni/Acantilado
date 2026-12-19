// Validación y armado de entregas para las funciones del panel.

import { ObjectId } from 'mongodb'
import { ESTADOS, estadoEfectivo } from './estados.js'
import { argentinaAUtc } from './fechas.js'
import { aIso } from './lectura.js'

export const MAX_NUMERO = 9999
export const LARGOS = {
  titulo: 200,
  mesPrevisto: 40,
  rango: 100,
  lectura: 100,
  cierre: 500,
  colofon: 2000,
}

/** ObjectId a partir de un parámetro de ruta, o null si no es válido. */
export function idDeRuta(valor) {
  if (typeof valor !== 'string' || !/^[0-9a-f]{24}$/i.test(valor)) return null
  return new ObjectId(valor)
}

/**
 * Fecha y hora cargadas por Abril: "YYYY-MM-DD" o "YYYY-MM-DDTHH:mm", en hora de
 * Argentina (sin zona). Es la única forma que acepta la API del panel.
 * Devuelve un Date (UTC) o null si no es una fecha real.
 */
export function parsearFechaArgentina(valor) {
  if (typeof valor !== 'string') return null
  return argentinaAUtc(valor.trim())
}

/** Texto opcional: string recortado (máx. `max`), o null si viene vacío o null. `undefined` si es inválido. */
function textoOpcional(valor, max) {
  if (valor === null) return null
  if (typeof valor !== 'string') return undefined
  const limpio = valor.trim()
  if (limpio.length > max) return undefined
  return limpio === '' ? null : limpio
}

function numeroValido(valor) {
  return Number.isInteger(valor) && valor >= 1 && valor <= MAX_NUMERO
}

/**
 * Valida los datos de una entrega. Con `completo` (POST) exige `numero`.
 * Solo mira los campos presentes. Devuelve `{ campos }` (listos para guardar)
 * o `{ mensaje }` con el error en español.
 */
export function validarEntrega(datos, { completo = false } = {}) {
  const campos = {}
  const tiene = (k) => Object.hasOwn(datos, k) && datos[k] !== undefined

  if (completo || tiene('numero')) {
    if (!numeroValido(datos.numero)) {
      return { mensaje: `El número de la entrega tiene que ser un entero de 1 a ${MAX_NUMERO}.` }
    }
    campos.numero = datos.numero
  }

  for (const k of ['titulo', 'mesPrevisto', 'rango', 'lectura', 'colofon']) {
    if (!tiene(k)) continue
    const valor = textoOpcional(datos[k], LARGOS[k])
    if (valor === undefined) {
      return { mensaje: `El campo ${k} no es válido (texto de hasta ${LARGOS[k]} caracteres).` }
    }
    campos[k] = valor
  }

  if (tiene('fecha')) {
    if (datos.fecha === null || datos.fecha === '') {
      campos.fecha = null
    } else {
      const fecha = parsearFechaArgentina(datos.fecha)
      if (!fecha) {
        return { mensaje: 'La fecha tiene que ser "AAAA-MM-DD" o "AAAA-MM-DDTHH:mm", en hora de Argentina.' }
      }
      campos.fecha = fecha
    }
  }

  if (tiene('cierre')) {
    const c = datos.cierre
    const valido =
      Array.isArray(c) &&
      (c.length === 0 || c.length === 2) &&
      c.every((l) => typeof l === 'string' && l.trim().length > 0 && l.trim().length <= LARGOS.cierre)
    if (!valido) {
      return { mensaje: 'El cierre tiene que ser una lista de dos líneas de texto (o vacía).' }
    }
    campos.cierre = c.map((l) => l.trim())
  }

  return { campos }
}

/** Cuerpo de una entrega para el panel (fechas en ISO UTC). */
export function armarEntregaPanel(e, ahora) {
  return {
    id: String(e._id),
    numero: e.numero,
    titulo: e.titulo ?? null,
    estado: e.estado,
    estadoEfectivo: estadoEfectivo(e, ahora),
    publicarEn: aIso(e.publicarEn),
    fecha: aIso(e.fecha),
    mesPrevisto: e.mesPrevisto ?? null,
    rango: e.rango ?? null,
    lectura: e.lectura ?? null,
    cierre: Array.isArray(e.cierre) ? e.cierre : [],
    colofon: e.colofon ?? null,
    creada: aIso(e.creada),
    actualizada: aIso(e.actualizada),
  }
}

/** Un capítulo en la pantalla de su entrega. El título es el del borrador. */
export function armarCapituloResumen(c, ahora) {
  return {
    id: String(c._id),
    numero: c.numero,
    titulo: c.borrador?.titulo ?? null,
    estado: c.estado,
    estadoEfectivo: estadoEfectivo(c, ahora),
    publicarEn: aIso(c.publicarEn),
  }
}

export function estadoValido(estado) {
  return typeof estado === 'string' && ESTADOS.includes(estado)
}

export const esErrorDuplicado = (err) => err?.code === 11000
