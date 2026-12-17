import { ObjectId } from 'mongodb'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import entregaHandler, { armarEntrega, config } from '../../netlify/functions/entrega.js'
import { _resetear, _usarFabrica } from '../../netlify/lib/db.js'
import { versionVisible } from '../../netlify/lib/lectura.js'
import { migrar } from '../../scripts/migrar-a-base.mjs'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-entrega')
const AHORA = new Date('2026-06-01T12:00:00Z')
const PASADA = new Date('2026-05-01T00:00:00Z')
const FUTURA = new Date('2026-07-15T03:00:00Z')

beforeAll(base.iniciar, base.TIMEOUT_INICIO)
afterAll(async () => {
  _resetear()
  await base.cerrar()
})
beforeEach(async () => {
  await base.limpiar()
  await migrar(base.db)
})

async function agregarEntrega(numero, estado, extra = {}) {
  const _id = new ObjectId()
  await base.db.collection('entregas').insertOne({
    _id,
    numero,
    titulo: `Titulo entrega ${numero}`,
    estado,
    publicarEn: null,
    fecha: PASADA,
    cierre: [`CIERRE-${numero}`],
    colofon: `COLOFON-${numero}`,
    creada: AHORA,
    actualizada: AHORA,
    ...extra,
  })
  return _id
}

async function agregarCapitulo(entrega, numero, estado, marca, extra = {}) {
  const _id = new ObjectId()
  await base.db.collection('capitulos').insertOne({
    _id,
    entrega,
    numero,
    estado,
    publicarEn: null,
    publicado: { titulo: `TITULO-${marca}`, texto: `TEXTO-${marca}`, fecha: PASADA },
    borrador: { titulo: `BTITULO-${marca}`, texto: `BTEXTO-${marca}`, actualizado: AHORA },
    cambiosEn: null,
    creado: AHORA,
    actualizado: AHORA,
    ...extra,
  })
  return _id
}

describe('armarEntrega: Entrega I migrada', () => {
  it('sale con sus datos y 3 capítulos publicados sin texto', async () => {
    const r = await armarEntrega(base.db, 1, AHORA)
    expect(Object.keys(r).sort()).toEqual(['capitulos', 'cierre', 'colofon', 'fecha', 'numero', 'titulo'])
    expect(r.numero).toBe(1)
    expect(typeof r.titulo).toBe('string')
    expect(r.fecha).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/)
    expect(Array.isArray(r.cierre)).toBe(true)
    expect(r.cierre.length).toBeGreaterThan(0)
    expect(typeof r.colofon).toBe('string')
    expect(r.capitulos).toEqual([
      { numero: 1, titulo: null, estado: 'publicado' },
      { numero: 2, titulo: 'La luz puede susurrarte historias', estado: 'publicado' },
      { numero: 3, titulo: null, estado: 'publicado' },
    ])
    expect(JSON.stringify(r)).not.toContain('"texto"')
    const cap1 = await base.db.collection('capitulos').findOne({ numero: 1 })
    expect(JSON.stringify(r)).not.toContain(cap1.publicado.texto.slice(0, 60))
  })
})

describe('armarEntrega: estados de capítulos', () => {
  it('cada estado trae solo sus campos y nunca texto ni título ajeno', async () => {
    const e = await agregarEntrega(10, 'publicado')
    await agregarCapitulo(e, 1, 'publicado', 'PUB')
    await agregarCapitulo(e, 2, 'programado', 'PROG-PASADO', { publicarEn: PASADA })
    await agregarCapitulo(e, 3, 'programado', 'PROG-FUTURO', { publicarEn: FUTURA })
    await agregarCapitulo(e, 4, 'borrador', 'BORR')
    await agregarCapitulo(e, 5, 'pausado', 'PAUS')
    const r = await armarEntrega(base.db, 10, AHORA)
    expect(r.capitulos).toEqual([
      { numero: 1, titulo: 'TITULO-PUB', estado: 'publicado' },
      { numero: 2, titulo: 'TITULO-PROG-PASADO', estado: 'publicado' },
      { numero: 3, estado: 'programado', publicarEn: FUTURA.toISOString() },
      { numero: 4, estado: 'borrador' },
      { numero: 5, estado: 'pausado' },
    ])
    const json = JSON.stringify(r)
    for (const m of ['PROG-FUTURO', 'BORR', 'PAUS']) expect(json).not.toContain(m)
    expect(json).not.toContain('TEXTO-')
    expect(json).not.toContain('"texto"')
    expect(json).not.toContain('BTITULO')
  })

  it('cambiosEn pasado: el título es el del borrador; futuro: el publicado', async () => {
    const e = await agregarEntrega(11, 'publicado')
    await agregarCapitulo(e, 1, 'publicado', 'A', { cambiosEn: PASADA })
    await agregarCapitulo(e, 2, 'publicado', 'B', { cambiosEn: FUTURA })
    const r = await armarEntrega(base.db, 11, AHORA)
    expect(r.capitulos[0].titulo).toBe('BTITULO-A')
    expect(r.capitulos[1].titulo).toBe('TITULO-B')
    expect(JSON.stringify(r)).not.toContain('BTEXTO')
  })
})

describe('armarEntrega: entregas que no se leen', () => {
  it('borrador, pausada, programada a futuro, inexistente: null', async () => {
    await agregarEntrega(20, 'borrador')
    await agregarEntrega(21, 'pausado')
    await agregarEntrega(22, 'programado', { publicarEn: FUTURA })
    for (const n of [20, 21, 22, 999]) expect(await armarEntrega(base.db, n, AHORA)).toBeNull()
  })

  it('programada con fecha pasada se lee', async () => {
    await agregarEntrega(23, 'programado', { publicarEn: PASADA, fecha: null })
    const r = await armarEntrega(base.db, 23, AHORA)
    expect(r.numero).toBe(23)
    expect(r.fecha).toBe(PASADA.toISOString())
  })
})

describe('versionVisible', () => {
  const cap = (extra) => ({
    publicado: { titulo: 'P', texto: 'tp' },
    borrador: { titulo: 'B', texto: 'tb' },
    cambiosEn: null,
    ...extra,
  })
  it('sin cambiosEn: publicado', () => {
    expect(versionVisible(cap(), AHORA)).toEqual({ titulo: 'P', texto: 'tp' })
  })
  it('cambiosEn pasado: borrador', () => {
    expect(versionVisible(cap({ cambiosEn: PASADA }), AHORA)).toEqual({ titulo: 'B', texto: 'tb' })
  })
  it('cambiosEn futuro: publicado', () => {
    expect(versionVisible(cap({ cambiosEn: FUTURA }), AHORA)).toEqual({ titulo: 'P', texto: 'tp' })
  })
  it('nunca publicado: null', () => {
    expect(versionVisible(cap({ publicado: null }), AHORA)).toBeNull()
    expect(versionVisible(cap({ publicado: null, cambiosEn: FUTURA }), AHORA)).toBeNull()
    expect(versionVisible(null, AHORA)).toBeNull()
  })
  it('título ausente es null y texto ausente es cadena vacía', () => {
    expect(versionVisible({ publicado: {} }, AHORA)).toEqual({ titulo: null, texto: '' })
  })
})

describe('handler /api/entregas/:n', () => {
  const pedir = (n, method = 'GET') =>
    entregaHandler(new Request('https://x/api/entregas/' + n, { method }), { params: { n } })

  beforeEach(() => {
    process.env.MONGODB_URI = base.uri
    _usarFabrica(() => ({ connect: async () => {}, db: () => base.db }))
  })
  afterEach(() => _resetear())

  it('config.path', () => {
    expect(config.path).toBe('/api/entregas/:n')
  })

  it('GET 1 responde 200 JSON no-store', async () => {
    const res = await pedir('1')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^application\/json/)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    const c = await res.json()
    expect(c.numero).toBe(1)
    expect(c.capitulos).toHaveLength(3)
  })

  it('HEAD responde 200', async () => {
    expect((await pedir('1', 'HEAD')).status).toBe(200)
  })

  it.each(['POST', 'PUT', 'DELETE', 'PATCH'])('%s responde 405 con Allow', async (m) => {
    const res = await pedir('1', m)
    expect(res.status).toBe(405)
    expect(res.headers.get('Allow')).toBe('GET, HEAD')
  })

  it.each(['0', 'abc', '1.5', '-1', '', '01'])('n inválido %j responde 404', async (n) => {
    expect((await pedir(n)).status).toBe(404)
  })

  it('sin params responde 404', async () => {
    const res = await entregaHandler(new Request('https://x/api/entregas/'), {})
    expect(res.status).toBe(404)
  })

  it('entrega inexistente, borrador, pausada y programada a futuro: 404', async () => {
    await agregarEntrega(30, 'borrador')
    await agregarEntrega(31, 'pausado')
    await agregarEntrega(32, 'programado', { publicarEn: new Date(Date.now() + 86400000 * 30) })
    for (const n of ['99', '30', '31', '32']) expect((await pedir(n)).status).toBe(404)
  })

  it('programada con fecha pasada: 200', async () => {
    await agregarEntrega(33, 'programado', { publicarEn: PASADA })
    expect((await pedir('33')).status).toBe(200)
  })

  it('si la base falla, 500 sin detalles', async () => {
    _usarFabrica(() => ({
      connect: async () => {},
      db: () => ({
        collection: () => {
          throw new Error('SECRETO-DE-CONEXION mongodb+srv://u:p@host')
        },
      }),
    }))
    const res = await pedir('1')
    expect(res.status).toBe(500)
    const t = await res.text()
    expect(t).not.toContain('SECRETO')
    expect(t).not.toContain('mongodb')
  })
})
