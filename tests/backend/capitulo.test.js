import { readFileSync } from 'node:fs'
import { ObjectId } from 'mongodb'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import capituloHandler, { armarCapitulo, config } from '../../netlify/functions/capitulo.js'
import { _resetear, _usarFabrica } from '../../netlify/lib/db.js'
import { migrar } from '../../scripts/migrar-a-base.mjs'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-capitulo')
const AHORA = new Date('2026-06-01T12:00:00Z')
const PASADA = new Date('2026-05-01T00:00:00Z')
const FUTURA = new Date('2026-07-15T03:00:00Z')

const md = (n) =>
  readFileSync(new URL(`../../contenido/entrega-1/capitulo-${n}.md`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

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

async function agregarComentario(capitulo, estado, marca, creado) {
  await base.db.collection('comentarios').insertOne({
    _id: new ObjectId(),
    capitulo,
    estado,
    nombre: `NOMBRE-${marca}`,
    texto: `COMENTARIO-${marca}`,
    creado,
  })
}

describe('armarCapitulo: Entrega I migrada', () => {
  it('capítulo 2: texto idéntico al .md, título, id string, siguiente publicado', async () => {
    const r = await armarCapitulo(base.db, 1, 2, AHORA)
    expect(Object.keys(r).sort()).toEqual(
      ['comentarios', 'esUltimo', 'id', 'numero', 'siguiente', 'texto', 'titulo'],
    )
    expect(r.numero).toBe(2)
    expect(r.titulo).toBe('La luz puede susurrarte historias')
    expect(r.texto).toBe(md(2))
    expect(typeof r.id).toBe('string')
    const doc = await base.db.collection('capitulos').findOne({ numero: 2 })
    expect(r.id).toBe(String(doc._id))
    expect(r.esUltimo).toBe(false)
    expect(r.siguiente).toEqual({ numero: 3, estado: 'publicado' })
    expect(r.comentarios).toEqual([])
  })

  it('capítulo 1: título null y texto del .md', async () => {
    const r = await armarCapitulo(base.db, 1, 1, AHORA)
    expect(r.titulo).toBeNull()
    expect(r.texto).toBe(md(1))
    expect(r.siguiente).toEqual({ numero: 2, estado: 'publicado' })
  })

  it('capítulo 3: es el último y no tiene siguiente', async () => {
    const r = await armarCapitulo(base.db, 1, 3, AHORA)
    expect(r.texto).toBe(md(3))
    expect(r.esUltimo).toBe(true)
    expect(r.siguiente).toBeNull()
  })
})

describe('armarCapitulo: el siguiente', () => {
  it('programado a futuro: numero, estado y publicarEn, sin título ni texto', async () => {
    const e = await agregarEntrega(10, 'publicado')
    await agregarCapitulo(e, 1, 'publicado', 'UNO')
    await agregarCapitulo(e, 2, 'programado', 'SIG-FUT', { publicarEn: FUTURA })
    const r = await armarCapitulo(base.db, 10, 1, AHORA)
    expect(r.esUltimo).toBe(false)
    expect(r.siguiente).toEqual({ numero: 2, estado: 'programado', publicarEn: FUTURA.toISOString() })
    expect(JSON.stringify(r)).not.toContain('SIG-FUT')
  })

  it('programado con fecha pasada cuenta como publicado', async () => {
    const e = await agregarEntrega(11, 'publicado')
    await agregarCapitulo(e, 1, 'publicado', 'UNO')
    await agregarCapitulo(e, 2, 'programado', 'SIG-PAS', { publicarEn: PASADA })
    const r = await armarCapitulo(base.db, 11, 1, AHORA)
    expect(r.siguiente).toEqual({ numero: 2, estado: 'publicado' })
    expect(JSON.stringify(r)).not.toContain('SIG-PAS')
  })

  it.each(['borrador', 'pausado'])('siguiente en %s: solo numero y estado', async (estado) => {
    const e = await agregarEntrega(12, 'publicado')
    await agregarCapitulo(e, 1, 'publicado', 'UNO')
    await agregarCapitulo(e, 2, estado, 'SIG-OCULTO')
    const r = await armarCapitulo(base.db, 12, 1, AHORA)
    expect(r.siguiente).toEqual({ numero: 2, estado })
    expect(JSON.stringify(r)).not.toContain('SIG-OCULTO')
  })

  it('ningún texto ni título de capítulos que no se pueden leer aparece', async () => {
    const e = await agregarEntrega(13, 'publicado')
    await agregarCapitulo(e, 1, 'publicado', 'LEIBLE')
    await agregarCapitulo(e, 2, 'programado', 'M-PROG', { publicarEn: FUTURA })
    await agregarCapitulo(e, 3, 'borrador', 'M-BORR')
    await agregarCapitulo(e, 4, 'pausado', 'M-PAUS')
    const json = JSON.stringify(await armarCapitulo(base.db, 13, 1, AHORA))
    for (const m of ['M-PROG', 'M-BORR', 'M-PAUS']) expect(json).not.toContain(m)
    expect(json).toContain('TEXTO-LEIBLE')
  })
})

describe('armarCapitulo: lo que no se puede leer', () => {
  it('borrador, pausado y programado a futuro: null', async () => {
    const e = await agregarEntrega(20, 'publicado')
    await agregarCapitulo(e, 1, 'borrador', 'A')
    await agregarCapitulo(e, 2, 'pausado', 'B')
    await agregarCapitulo(e, 3, 'programado', 'C', { publicarEn: FUTURA })
    for (const c of [1, 2, 3]) expect(await armarCapitulo(base.db, 20, c, AHORA)).toBeNull()
  })

  it('programado con fecha pasada se lee', async () => {
    const e = await agregarEntrega(21, 'publicado')
    await agregarCapitulo(e, 1, 'programado', 'P', { publicarEn: PASADA })
    const r = await armarCapitulo(base.db, 21, 1, AHORA)
    expect(r.texto).toBe('TEXTO-P')
  })

  it('capítulo publicado de una entrega no publicada: null', async () => {
    const e1 = await agregarEntrega(22, 'borrador')
    const e2 = await agregarEntrega(23, 'pausado')
    const e3 = await agregarEntrega(24, 'programado', { publicarEn: FUTURA })
    for (const [e, n] of [[e1, 22], [e2, 23], [e3, 24]]) {
      await agregarCapitulo(e, 1, 'publicado', `X${n}`)
      expect(await armarCapitulo(base.db, n, 1, AHORA)).toBeNull()
    }
  })

  it('capítulo de otra entrega: null', async () => {
    const e = await agregarEntrega(25, 'publicado')
    await agregarCapitulo(e, 1, 'publicado', 'SOLO-UNO')
    expect(await armarCapitulo(base.db, 25, 2, AHORA)).toBeNull()
    expect(await armarCapitulo(base.db, 25, 3, AHORA)).toBeNull()
    expect((await armarCapitulo(base.db, 25, 1, AHORA)).texto).toBe('TEXTO-SOLO-UNO')
  })

  it('n o c inválidos o inexistentes: null', async () => {
    expect(await armarCapitulo(base.db, 99, 1, AHORA)).toBeNull()
    expect(await armarCapitulo(base.db, 1, 99, AHORA)).toBeNull()
    expect(await armarCapitulo(base.db, 1, 0, AHORA)).toBeNull()
    expect(await armarCapitulo(base.db, 1, 1.5, AHORA)).toBeNull()
    expect(await armarCapitulo(base.db, 1, '2', AHORA)).toBeNull()
    expect(await armarCapitulo(base.db, 1, null, AHORA)).toBeNull()
    expect(await armarCapitulo(base.db, 'x', 1, AHORA)).toBeNull()
  })
})

describe('armarCapitulo: cambiosEn', () => {
  it('pasado sirve título y texto del borrador; futuro, los publicados', async () => {
    const e = await agregarEntrega(30, 'publicado')
    await agregarCapitulo(e, 1, 'publicado', 'A', { cambiosEn: PASADA })
    await agregarCapitulo(e, 2, 'publicado', 'B', { cambiosEn: FUTURA })
    const a = await armarCapitulo(base.db, 30, 1, AHORA)
    expect(a.titulo).toBe('BTITULO-A')
    expect(a.texto).toBe('BTEXTO-A')
    const b = await armarCapitulo(base.db, 30, 2, AHORA)
    expect(b.titulo).toBe('TITULO-B')
    expect(b.texto).toBe('TEXTO-B')
    expect(JSON.stringify(b)).not.toContain('BTEXTO')
  })
})

describe('armarCapitulo: comentarios', () => {
  it('solo aprobados de ese capítulo, del más viejo al más nuevo, sin _id ni estado', async () => {
    const e = await agregarEntrega(40, 'publicado')
    const c1 = await agregarCapitulo(e, 1, 'publicado', 'UNO')
    const c2 = await agregarCapitulo(e, 2, 'publicado', 'DOS')
    const d = (dia) => new Date(`2026-05-${dia}T10:00:00Z`)
    await agregarComentario(c1, 'aprobado', 'NUEVO', d('20'))
    await agregarComentario(c1, 'pendiente', 'PENDIENTE', d('11'))
    await agregarComentario(c1, 'aprobado', 'VIEJO', d('10'))
    await agregarComentario(c1, 'rechazado', 'RECHAZADO', d('12'))
    await agregarComentario(c2, 'aprobado', 'OTRO-CAP', d('13'))
    await agregarComentario(c1, 'aprobado', 'MEDIO', d('15'))
    const r = await armarCapitulo(base.db, 40, 1, AHORA)
    expect(r.comentarios).toEqual([
      { nombre: 'NOMBRE-VIEJO', texto: 'COMENTARIO-VIEJO', creado: d('10').toISOString() },
      { nombre: 'NOMBRE-MEDIO', texto: 'COMENTARIO-MEDIO', creado: d('15').toISOString() },
      { nombre: 'NOMBRE-NUEVO', texto: 'COMENTARIO-NUEVO', creado: d('20').toISOString() },
    ])
    for (const k of r.comentarios) expect(Object.keys(k).sort()).toEqual(['creado', 'nombre', 'texto'])
    const json = JSON.stringify(r)
    for (const m of ['PENDIENTE', 'RECHAZADO', 'OTRO-CAP']) expect(json).not.toContain(m)
    const r2 = await armarCapitulo(base.db, 40, 2, AHORA)
    expect(r2.comentarios.map((k) => k.texto)).toEqual(['COMENTARIO-OTRO-CAP'])
  })
})

describe('handler /api/entregas/:n/capitulos/:c', () => {
  const pedir = (n, c, method = 'GET') =>
    capituloHandler(new Request(`https://x/api/entregas/${n}/capitulos/${c}`, { method }), {
      params: { n, c },
    })

  beforeEach(() => {
    process.env.MONGODB_URI = base.uri
    _usarFabrica(() => ({ connect: async () => {}, db: () => base.db }))
  })
  afterEach(() => _resetear())

  it('config.path', () => {
    expect(config.path).toBe('/api/entregas/:n/capitulos/:c')
  })

  it('GET 1/2 responde 200 JSON no-store con el texto del .md', async () => {
    const res = await pedir('1', '2')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^application\/json/)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    const c = await res.json()
    expect(c.numero).toBe(2)
    expect(c.texto).toBe(md(2))
    expect(c.siguiente).toEqual({ numero: 3, estado: 'publicado' })
  })

  it('HEAD responde 200', async () => {
    expect((await pedir('1', '1', 'HEAD')).status).toBe(200)
  })

  it.each(['POST', 'PUT', 'DELETE', 'PATCH'])('%s responde 405 con Allow', async (m) => {
    const res = await pedir('1', '1', m)
    expect(res.status).toBe(405)
    expect(res.headers.get('Allow')).toBe('GET, HEAD')
  })

  it.each([
    ['0', '1'],
    ['1', '0'],
    ['abc', '1'],
    ['1', 'abc'],
    ['1', '1.5'],
    ['1', '-1'],
    ['1', ''],
    ['', '1'],
    ['1', '01'],
    ['99', '1'],
    ['1', '99'],
  ])('n=%j c=%j responde 404', async (n, c) => {
    expect((await pedir(n, c)).status).toBe(404)
  })

  it('sin params responde 404', async () => {
    const res = await capituloHandler(new Request('https://x/api/entregas/1/capitulos/1'), {})
    expect(res.status).toBe(404)
  })

  it('capítulo borrador, pausado y programado a futuro: 404; programado pasado: 200', async () => {
    const e = await agregarEntrega(50, 'publicado')
    await agregarCapitulo(e, 1, 'borrador', 'A')
    await agregarCapitulo(e, 2, 'pausado', 'B')
    await agregarCapitulo(e, 3, 'programado', 'C', { publicarEn: new Date(Date.now() + 86400000 * 30) })
    await agregarCapitulo(e, 4, 'programado', 'D', { publicarEn: PASADA })
    for (const c of ['1', '2', '3']) expect((await pedir('50', c)).status).toBe(404)
    expect((await pedir('50', '4')).status).toBe(200)
  })

  it('capítulo publicado de una entrega no publicada: 404', async () => {
    const e = await agregarEntrega(51, 'borrador')
    await agregarCapitulo(e, 1, 'publicado', 'A')
    expect((await pedir('51', '1')).status).toBe(404)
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
    const res = await pedir('1', '1')
    expect(res.status).toBe(500)
    const t = await res.text()
    expect(t).not.toContain('SECRETO')
    expect(t).not.toContain('mongodb')
  })
})
