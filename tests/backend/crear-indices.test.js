import { spawnSync } from 'node:child_process'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { INDICES, crearIndices } from '../../scripts/crear-indices.mjs'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-indices')

beforeAll(base.iniciar, base.TIMEOUT_INICIO)
afterAll(base.cerrar)

const indicesDe = async (col) => base.db.collection(col).indexes()

describe('crearIndices', () => {
  it('exporta INDICES con las colecciones esperadas', () => {
    for (const c of ['entregas', 'capitulos', 'estadisticas', 'sesiones', 'limites']) {
      expect(INDICES).toHaveProperty(c)
    }
  })

  it('crea índices únicos y un duplicado falla', async () => {
    await crearIndices(base.db)

    await base.db.collection('entregas').insertOne({ numero: 1 })
    await expect(base.db.collection('entregas').insertOne({ numero: 1 })).rejects.toMatchObject({ code: 11000 })

    await base.db.collection('capitulos').insertOne({ numero: 1 })
    await expect(base.db.collection('capitulos').insertOne({ numero: 1 })).rejects.toMatchObject({ code: 11000 })

    await base.db.collection('estadisticas').insertOne({ destino: 'portada', dia: '2026-01-01' })
    await expect(
      base.db.collection('estadisticas').insertOne({ destino: 'portada', dia: '2026-01-01' }),
    ).rejects.toMatchObject({ code: 11000 })
    // Otro día no choca.
    await base.db.collection('estadisticas').insertOne({ destino: 'portada', dia: '2026-01-02' })
  })

  it('los índices únicos figuran como unique', async () => {
    const e = (await indicesDe('entregas')).find((i) => i.key.numero === 1)
    const c = (await indicesDe('capitulos')).find((i) => i.key.numero === 1 && !i.key.entrega)
    const s = (await indicesDe('estadisticas')).find((i) => i.key.destino === 1 && i.key.dia === 1)
    expect(e.unique).toBe(true)
    expect(c.unique).toBe(true)
    expect(s.unique).toBe(true)
  })

  it('crea los TTL de sesiones y límites', async () => {
    const s = (await indicesDe('sesiones')).find((i) => i.key.venceEl === 1)
    const l = (await indicesDe('limites')).find((i) => i.key.creado === 1)
    expect(s.expireAfterSeconds).toBe(0)
    expect(l.expireAfterSeconds).toBe(600)
  })

  it('correrlo dos veces no falla ni duplica índices', async () => {
    const antes = {}
    for (const c of Object.keys(INDICES)) antes[c] = (await indicesDe(c)).map((i) => i.name).sort()
    await expect(crearIndices(base.db)).resolves.toBeDefined()
    await expect(crearIndices(base.db)).resolves.toBeDefined()
    for (const c of Object.keys(INDICES)) {
      const despues = (await indicesDe(c)).map((i) => i.name).sort()
      expect(despues).toEqual(antes[c])
      // _id_ + los declarados
      expect(despues).toHaveLength(INDICES[c].length + 1)
    }
  })
})

describe('script sin MONGODB_URI', () => {
  it('sale con código 1 y un mensaje en español, sin imprimir URI', () => {
    const env = { ...process.env }
    delete env.MONGODB_URI
    const r = spawnSync(process.execPath, ['scripts/crear-indices.mjs'], { env, encoding: 'utf8', timeout: 30_000 })
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/MONGODB_URI/)
    expect(r.stderr).toMatch(/Falta/)
    expect(r.stdout + r.stderr).not.toMatch(/mongodb(\+srv)?:\/\//)
  })

  it('con un URI, imprime solo el nombre de la base y no el URI', () => {
    const env = { ...process.env, MONGODB_URI: `${base.uri}db-visible` }
    const r = spawnSync(process.execPath, ['scripts/crear-indices.mjs'], { env, encoding: 'utf8', timeout: 60_000 })
    expect(r.status).toBe(0)
    expect(r.stdout).toContain('db-visible')
    expect(r.stdout + r.stderr).not.toMatch(/mongodb(\+srv)?:\/\//)
    expect(r.stdout + r.stderr).not.toContain('127.0.0.1')
  })

  it('con un URI mal formado sale con 1, mensaje en español, sin traza ni URI', () => {
    const env = { ...process.env, MONGODB_URI: `${base.uri}db-visible?x=1` }
    const r = spawnSync(process.execPath, ['scripts/crear-indices.mjs'], { env, encoding: 'utf8', timeout: 60_000 })
    const salida = r.stdout + r.stderr
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/No se pudieron crear los índices/)
    expect(salida).not.toContain('at ')
    expect(salida).not.toMatch(/mongodb(\+srv)?:\/\//)
    expect(salida).not.toContain('127.0.0.1')
  })
})
