import { describe, expect, it } from 'vitest'
import {
  argentinaAUtc, diaArgentina, fechaCorta, mesArgentina, textoSale, utcAArgentina,
} from '../../netlify/lib/fechas.js'

describe('fechas', () => {
  it('Argentina a UTC suma 3 horas', () => {
    expect(argentinaAUtc(2026, 2, 15, 10, 30).toISOString()).toBe('2026-02-15T13:30:00.000Z')
    expect(argentinaAUtc('2026-02-15T10:30').toISOString()).toBe('2026-02-15T13:30:00.000Z')
    expect(argentinaAUtc('2026-02-15').toISOString()).toBe('2026-02-15T03:00:00.000Z')
  })
  it('UTC a Argentina resta 3 horas', () => {
    expect(utcAArgentina(new Date('2026-02-15T02:00:00Z'))).toEqual({
      anio: 2026, mes: 2, dia: 14, hora: 23, minuto: 0,
    })
  })
  it('el día cambia a la medianoche de Argentina (03:00 UTC)', () => {
    expect(diaArgentina(new Date('2026-02-15T02:59:59Z'))).toBe('2026-02-14')
    expect(diaArgentina(new Date('2026-02-15T03:00:00Z'))).toBe('2026-02-15')
  })
  it('fecha inexistente da null', () => {
    expect(argentinaAUtc(2026, 2, 30)).toBeNull()
    expect(argentinaAUtc('2026-13-01')).toBeNull()
    expect(argentinaAUtc('2025-02-29')).toBeNull()
    expect(argentinaAUtc('no es fecha')).toBeNull()
  })
  it('textoSale da "Sale el 15 de febrero"', () => {
    expect(textoSale(argentinaAUtc(2026, 2, 15, 9, 0))).toBe('Sale el 15 de febrero')
    expect(fechaCorta(argentinaAUtc(2026, 2, 15))).toBe('15 de febrero')
  })
  it('textoSale usa la fecha de Argentina, no la de UTC', () => {
    expect(textoSale(new Date('2026-02-16T01:00:00Z'))).toBe('Sale el 15 de febrero')
  })
  it('mesArgentina da el mes en español', () => {
    expect(mesArgentina(new Date('2026-03-01T01:00:00Z'))).toBe('febrero')
  })
})
