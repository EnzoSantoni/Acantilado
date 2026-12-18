import { describe, expect, it } from 'vitest'
import {
  aIso,
  capituloSePuedeLeer,
  entregaSePuedeLeer,
  numeroDeRuta,
} from '../../netlify/lib/lectura.js'

const AHORA = new Date('2026-06-01T12:00:00Z')
const pasada = new Date('2026-05-01T00:00:00Z')
const futura = new Date('2026-07-01T00:00:00Z')

describe('numeroDeRuta', () => {
  it('acepta enteros positivos', () => {
    expect(numeroDeRuta('1')).toBe(1)
    expect(numeroDeRuta('12')).toBe(12)
  })
  it.each(['0', '-1', 'abc', '1.5', '', '01', ' 1', '1e3'])('rechaza %j', (v) => {
    expect(numeroDeRuta(v)).toBeNull()
  })
  it.each([undefined, null, 1, {}])('rechaza lo que no es string (%j)', (v) => {
    expect(numeroDeRuta(v)).toBeNull()
  })
})

describe('entregaSePuedeLeer / capituloSePuedeLeer', () => {
  const pub = { estado: 'publicado' }
  it('la entrega se lee solo si está publicada efectivamente', () => {
    expect(entregaSePuedeLeer(pub, AHORA)).toBe(true)
    expect(entregaSePuedeLeer({ estado: 'programado', publicarEn: pasada }, AHORA)).toBe(true)
    expect(entregaSePuedeLeer({ estado: 'programado', publicarEn: futura }, AHORA)).toBe(false)
    expect(entregaSePuedeLeer({ estado: 'borrador' }, AHORA)).toBe(false)
    expect(entregaSePuedeLeer({ estado: 'pausado' }, AHORA)).toBe(false)
    expect(entregaSePuedeLeer(null, AHORA)).toBe(false)
  })
  it('el capítulo exige entrega y capítulo publicados', () => {
    expect(capituloSePuedeLeer(pub, pub, AHORA)).toBe(true)
    expect(capituloSePuedeLeer(pub, { estado: 'programado', publicarEn: pasada }, AHORA)).toBe(true)
    expect(capituloSePuedeLeer(pub, { estado: 'programado', publicarEn: futura }, AHORA)).toBe(false)
    expect(capituloSePuedeLeer(pub, { estado: 'borrador' }, AHORA)).toBe(false)
    expect(capituloSePuedeLeer(pub, { estado: 'pausado' }, AHORA)).toBe(false)
    expect(capituloSePuedeLeer({ estado: 'borrador' }, pub, AHORA)).toBe(false)
    expect(capituloSePuedeLeer({ estado: 'pausado' }, pub, AHORA)).toBe(false)
    expect(capituloSePuedeLeer({ estado: 'programado', publicarEn: futura }, pub, AHORA)).toBe(false)
    expect(capituloSePuedeLeer(null, pub, AHORA)).toBe(false)
    expect(capituloSePuedeLeer(pub, null, AHORA)).toBe(false)
  })
})

describe('aIso', () => {
  it('convierte a ISO UTC y devuelve null si no hay fecha válida', () => {
    expect(aIso(new Date('2026-02-15T03:00:00Z'))).toBe('2026-02-15T03:00:00.000Z')
    expect(aIso(null)).toBeNull()
    expect(aIso('no es fecha')).toBeNull()
  })
})
