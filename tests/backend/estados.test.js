import { describe, expect, it } from 'vitest'
import { ESTADOS, estadoEfectivo } from '../../netlify/lib/estados.js'

const ahora = new Date('2026-03-10T12:00:00Z')

describe('estadoEfectivo', () => {
  it('lista los cuatro estados', () => {
    expect(ESTADOS).toEqual(['borrador', 'programado', 'publicado', 'pausado'])
  })
  it('programado con fecha pasada es publicado', () => {
    expect(estadoEfectivo({ estado: 'programado', publicarEn: new Date('2026-03-01T00:00:00Z') }, ahora)).toBe('publicado')
  })
  it('programado con fecha futura sigue programado', () => {
    expect(estadoEfectivo({ estado: 'programado', publicarEn: new Date('2026-04-01T00:00:00Z') }, ahora)).toBe('programado')
  })
  it('programado sin fecha queda programado', () => {
    expect(estadoEfectivo({ estado: 'programado' }, ahora)).toBe('programado')
    expect(estadoEfectivo({ estado: 'programado', publicarEn: null }, ahora)).toBe('programado')
  })
  it.each(['borrador', 'publicado', 'pausado'])('%s nunca cambia', (estado) => {
    expect(estadoEfectivo({ estado, publicarEn: new Date('2020-01-01T00:00:00Z') }, ahora)).toBe(estado)
    expect(estadoEfectivo({ estado, publicarEn: new Date('2030-01-01T00:00:00Z') }, ahora)).toBe(estado)
  })
})
