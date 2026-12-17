import { describe, expect, it } from 'vitest'
import * as r from '../../netlify/lib/respuestas.js'

async function revisar(res, status) {
  expect(res.status).toBe(status)
  expect(res.headers.get('Content-Type')).toMatch(/^application\/json/)
  expect(res.headers.get('Cache-Control')).toBe('no-store')
}

describe('respuestas', () => {
  it('ok, creado y recibido', async () => {
    const a = r.ok({ a: 1 })
    await revisar(a, 200)
    expect(await a.json()).toEqual({ a: 1 })
    await revisar(r.creado({}), 201)
    await revisar(r.recibido({}), 202)
  })
  it('json con status y encabezados extra', async () => {
    const res = r.json({ x: 1 }, 418, { 'X-Prueba': 'si' })
    await revisar(res, 418)
    expect(res.headers.get('X-Prueba')).toBe('si')
  })
  it('sinContenido es 204 sin cuerpo y no-store', async () => {
    const res = r.sinContenido()
    expect(res.status).toBe(204)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(await res.text()).toBe('')
  })
  it.each([
    ['datosInvalidos', 400], ['sinSesion', 401], ['noEncontrado', 404], ['conflicto', 409],
    ['demasiadoGrande', 413], ['cuentaBloqueada', 423], ['demasiadosPedidos', 429], ['errorInterno', 500],
  ])('%s responde %i con { error } en español', async (nombre, status) => {
    const res = r[nombre]()
    await revisar(res, status)
    const cuerpo = await res.json()
    expect(Object.keys(cuerpo)).toEqual(['error'])
    expect(typeof cuerpo.error).toBe('string')
    expect(cuerpo.error.length).toBeGreaterThan(5)
  })
  it('error usa el mensaje dado', async () => {
    const res = r.error(400, 'Mal')
    await revisar(res, 400)
    expect(await res.json()).toEqual({ error: 'Mal' })
  })
})
