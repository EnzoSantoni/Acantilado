import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import salud, { config } from '../../netlify/functions/salud.js'

const pedir = (method) => salud(new Request('https://x/api/salud', { method }))

describe('/api/salud', () => {
  let uriOriginal
  beforeEach(() => {
    uriOriginal = process.env.MONGODB_URI
    delete process.env.MONGODB_URI
  })
  afterEach(() => {
    if (uriOriginal !== undefined) process.env.MONGODB_URI = uriOriginal
  })

  it('config.path es /api/salud', () => {
    expect(config.path).toBe('/api/salud')
  })

  it('GET responde 200 { ok: true } en JSON y no-store, sin MONGODB_URI', async () => {
    const res = await pedir('GET')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^application\/json/)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(await res.json()).toEqual({ ok: true })
  })

  it('HEAD responde 200', async () => {
    const res = await pedir('HEAD')
    expect(res.status).toBe(200)
  })

  it.each(['POST', 'PUT', 'DELETE', 'PATCH'])('%s responde 405 con Allow', async (m) => {
    const res = await pedir(m)
    expect(res.status).toBe(405)
    expect(res.headers.get('Allow')).toBe('GET, HEAD')
    const cuerpo = await res.json()
    expect(typeof cuerpo.error).toBe('string')
  })

  it('no importa la base de datos', () => {
    const codigo = readFileSync(new URL('../../netlify/functions/salud.js', import.meta.url), 'utf8')
    expect(codigo).not.toMatch(/db\.js/)
    expect(codigo).not.toMatch(/mongodb/i)
  })
})
