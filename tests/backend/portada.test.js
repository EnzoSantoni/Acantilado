import { ObjectId } from 'mongodb'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import portadaHandler, { armarPortada, config } from '../../netlify/functions/portada.js'
import { _resetear, _usarFabrica } from '../../netlify/lib/db.js'
import { migrar } from '../../scripts/migrar-a-base.mjs'
import { textos } from '../../src/data/textos.js'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-portada')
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
    fecha: null,
    mesPrevisto: 'Marzo',
    rango: `RANGO-SECRETO-${numero}`,
    lectura: `LECTURA-SECRETA-${numero}`,
    cierre: [`CIERRE-SECRETO-${numero}`],
    colofon: `COLOFON-SECRETO-${numero}`,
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

async function agregarComentario(capitulo, nombre, creado, extra = {}) {
  await base.db.collection('comentarios').insertOne({
    capitulo,
    nombre,
    texto: `texto de ${nombre}`,
    estado: 'aprobado',
    destacado: true,
    creado,
    revisado: creado,
    ...extra,
  })
}

describe('armarPortada: forma', () => {
  it('trae textos, entregas, lugares y destacados', async () => {
    const r = await armarPortada(base.db, AHORA)
    expect(Object.keys(r).sort()).toEqual(['destacados', 'entregas', 'lugares', 'textos'])
    expect(Object.keys(r.textos).sort()).toEqual(
      ['cajaParrafo', 'cajaTitulo', 'calleCierre', 'calleIntro', 'concepto', 'frase', 'lineaSuperior', 'pie'].sort(),
    )
    expect(r.textos.calleIntro).toBe(textos.lugaresIntro)
    expect(r.destacados).toEqual([])
    const json = JSON.stringify(r)
    expect(json).not.toContain('"_id"')
    expect(json).not.toContain('actualizada')
  })

  it('la Entrega I publicada trae fecha, rango y lectura; II y III salen no-publicado', async () => {
    const r = await armarPortada(base.db, AHORA)
    const [e1, e2, e3] = r.entregas
    expect(e1.estado).toBe('publicado')
    expect(Object.keys(e1).sort()).toEqual(['estado', 'fecha', 'lectura', 'numero', 'rango', 'titulo'])
    expect(e1.fecha).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/)
    expect(e1.rango).toBeTruthy()
    expect(e1.lectura).toBeTruthy()
    for (const e of [e2, e3]) {
      expect(e.estado).toBe('no-publicado')
      expect(Object.keys(e).sort()).toEqual(['estado', 'mesPrevisto', 'numero', 'rango', 'titulo'])
    }
  })

  it('las entregas salen ordenadas por número y los lugares por orden', async () => {
    await agregarEntrega(9, 'borrador')
    await agregarEntrega(4, 'borrador')
    const r = await armarPortada(base.db, AHORA)
    const nums = r.entregas.map((e) => e.numero)
    expect(nums).toEqual([...nums].sort((a, b) => a - b))
    expect(r.lugares.length).toBeGreaterThan(0)
    expect(Object.keys(r.lugares[0]).sort()).toEqual(['detalle', 'fecha', 'lugar'])
    const orden = (await base.db.collection('lugares').find().sort({ orden: 1 }).toArray()).map((l) => l.lugar)
    expect(r.lugares.map((l) => l.lugar)).toEqual(orden)
  })
})

describe('armarPortada: estados', () => {
  it('programada con fecha pasada sale publicado, con rango y lectura', async () => {
    await agregarEntrega(5, 'programado', { publicarEn: PASADA, fecha: null })
    const e = (await armarPortada(base.db, AHORA)).entregas.find((x) => x.numero === 5)
    expect(e.estado).toBe('publicado')
    expect(e.rango).toBe('RANGO-SECRETO-5')
    expect(e.lectura).toBe('LECTURA-SECRETA-5')
    expect(e.fecha).toBe(PASADA.toISOString())
  })

  it('programada con fecha futura sale programado, solo con publicarEn', async () => {
    await agregarEntrega(5, 'programado', { publicarEn: FUTURA })
    const r = await armarPortada(base.db, AHORA)
    const e = r.entregas.find((x) => x.numero === 5)
    expect(e).toEqual({
      numero: 5,
      titulo: 'Titulo entrega 5',
      rango: 'RANGO-SECRETO-5',
      estado: 'programado',
      publicarEn: FUTURA.toISOString(),
    })
    const json = JSON.stringify(r)
    for (const s of ['LECTURA-SECRETA-5', 'CIERRE-SECRETO-5', 'COLOFON-SECRETO-5']) {
      expect(json).not.toContain(s)
    }
  })

  it.each(['borrador', 'pausado'])('%s sale no-publicado con mesPrevisto y nada más', async (estado) => {
    await agregarEntrega(6, estado)
    const r = await armarPortada(base.db, AHORA)
    const e = r.entregas.find((x) => x.numero === 6)
    expect(e).toEqual({
      numero: 6,
      titulo: 'Titulo entrega 6',
      rango: 'RANGO-SECRETO-6',
      estado: 'no-publicado',
      mesPrevisto: 'Marzo',
    })
    const json = JSON.stringify(r)
    for (const s of ['LECTURA-SECRETA-6', 'CIERRE-SECRETO-6', 'COLOFON-SECRETO-6']) {
      expect(json).not.toContain(s)
    }
    expect(json).not.toContain('pausado')
    expect(json).not.toContain('borrador')
  })
})

describe('armarPortada: nada de capítulos que no se pueden leer', () => {
  it('ningún texto ni título de capítulos no legibles aparece en la respuesta', async () => {
    const pub = await agregarEntrega(10, 'publicado', { fecha: PASADA })
    const bor = await agregarEntrega(11, 'borrador')
    const pau = await agregarEntrega(12, 'pausado')
    const pro = await agregarEntrega(13, 'programado', { publicarEn: FUTURA })
    const marcas = []
    const caps = [
      [pub, 'borrador', 'CAP-BORRADOR'],
      [pub, 'pausado', 'CAP-PAUSADO'],
      [pub, 'programado', 'CAP-PROGRAMADO', { publicarEn: FUTURA }],
      [bor, 'publicado', 'CAP-EN-ENTREGA-BORRADOR'],
      [pau, 'publicado', 'CAP-EN-ENTREGA-PAUSADA'],
      [pro, 'publicado', 'CAP-EN-ENTREGA-PROGRAMADA'],
    ]
    let n = 100
    for (const [ent, est, marca, extra] of caps) {
      const id = await agregarCapitulo(ent, n++, est, marca, extra)
      marcas.push(marca)
      await agregarComentario(id, `Com-${marca}`, AHORA)
    }
    const r = await armarPortada(base.db, AHORA)
    const json = JSON.stringify(r)
    for (const m of marcas) expect(json).not.toContain(m)
    expect(json).not.toContain('TEXTO-')
    expect(json).not.toContain('TITULO-')
    expect(r.destacados).toEqual([])
    // El texto real de los capítulos migrados tampoco viaja.
    const cap1 = await base.db.collection('capitulos').findOne({ numero: 1 })
    expect(json).not.toContain(cap1.publicado.texto.slice(0, 60))
  })
})

describe('armarPortada: destacados', () => {
  it('máximo 6, más recientes primero, con capitulo { numero, entrega }', async () => {
    const e1 = await base.db.collection('entregas').findOne({ numero: 1 })
    const cap = await base.db.collection('capitulos').findOne({ numero: 2 })
    for (let i = 1; i <= 8; i++) {
      await agregarComentario(cap._id, `Lector${i}`, new Date(Date.UTC(2026, 4, i)))
    }
    const r = await armarPortada(base.db, AHORA)
    expect(r.destacados).toHaveLength(6)
    expect(r.destacados[0]).toEqual({
      nombre: 'Lector8',
      texto: 'texto de Lector8',
      capitulo: { numero: 2, entrega: e1.numero, primero: false },
    })
    expect(r.destacados.map((d) => d.nombre)).toEqual(
      ['Lector8', 'Lector7', 'Lector6', 'Lector5', 'Lector4', 'Lector3'],
    )
  })

  it('solo aprobados y destacados', async () => {
    const cap = await base.db.collection('capitulos').findOne({ numero: 1 })
    await agregarComentario(cap._id, 'Bueno', AHORA)
    await agregarComentario(cap._id, 'NoDestacado', AHORA, { destacado: false })
    await agregarComentario(cap._id, 'Pendiente', AHORA, { estado: 'pendiente' })
    await agregarComentario(cap._id, 'Rechazado', AHORA, { estado: 'rechazado' })
    const r = await armarPortada(base.db, AHORA)
    expect(r.destacados.map((d) => d.nombre)).toEqual(['Bueno'])
  })

  it('los destacados de capítulos ilegibles no cuentan para el tope de 6', async () => {
    const pub = await base.db.collection('entregas').findOne({ numero: 1 })
    const oculto = await agregarCapitulo(pub._id, 50, 'pausado', 'OCULTO')
    const cap = await base.db.collection('capitulos').findOne({ numero: 3 })
    for (let i = 1; i <= 3; i++) await agregarComentario(oculto, `Oculto${i}`, new Date(Date.UTC(2026, 5, i)))
    for (let i = 1; i <= 2; i++) await agregarComentario(cap._id, `Visible${i}`, new Date(Date.UTC(2026, 4, i)))
    const r = await armarPortada(base.db, AHORA)
    expect(r.destacados.map((d) => d.nombre)).toEqual(['Visible2', 'Visible1'])
  })
})

describe('armarPortada: capitulo.primero', () => {
  const caps = (n) => base.db.collection('capitulos').findOne({ numero: n })

  it('true en el capítulo 1 y false en los demás de la entrega', async () => {
    await agregarComentario((await caps(1))._id, 'Uno', new Date(Date.UTC(2026, 4, 3)))
    await agregarComentario((await caps(2))._id, 'Dos', new Date(Date.UTC(2026, 4, 2)))
    await agregarComentario((await caps(3))._id, 'Tres', new Date(Date.UTC(2026, 4, 1)))
    const r = await armarPortada(base.db, AHORA)
    expect(r.destacados.map((d) => [d.nombre, d.capitulo.numero, d.capitulo.primero])).toEqual([
      ['Uno', 1, true],
      ['Dos', 2, false],
      ['Tres', 3, false],
    ])
  })

  it('con varias entregas, cada una tiene su propio primero', async () => {
    const e2 = await agregarEntrega(2, 'publicado', { publicarEn: PASADA, fecha: PASADA })
    const a = await agregarCapitulo(e2, 4, 'publicado', 'A')
    const b = await agregarCapitulo(e2, 5, 'publicado', 'B')
    await agregarComentario(a, 'EnA', new Date(Date.UTC(2026, 4, 6)))
    await agregarComentario(b, 'EnB', new Date(Date.UTC(2026, 4, 5)))
    await agregarComentario((await caps(1))._id, 'EnUno', new Date(Date.UTC(2026, 4, 4)))
    await agregarComentario((await caps(2))._id, 'EnDos', new Date(Date.UTC(2026, 4, 3)))
    const r = await armarPortada(base.db, AHORA)
    expect(r.destacados.map((d) => [d.nombre, d.capitulo.entrega, d.capitulo.numero, d.capitulo.primero])).toEqual([
      ['EnA', 2, 4, true],
      ['EnB', 2, 5, false],
      ['EnUno', 1, 1, true],
      ['EnDos', 1, 2, false],
    ])
  })

  // El sitio (Entrega.jsx y PaginaCapitulo.jsx) toma como "primero" el índice 0 de TODOS los capítulos
  // de GET /api/entregas/:n, legibles o no. Si ese no se puede leer, no hay #cap1 y los demás
  // siguen viviendo en /capitulo/:c: ninguno puede ser primero.
  it('si el capítulo más bajo no se puede leer, ningún otro es primero (como en el sitio)', async () => {
    await base.db.collection('capitulos').updateOne({ numero: 1 }, { $set: { estado: 'pausado' } })
    await agregarComentario((await caps(1))._id, 'Pausado', new Date(Date.UTC(2026, 4, 3)))
    await agregarComentario((await caps(2))._id, 'Dos', new Date(Date.UTC(2026, 4, 2)))
    const r = await armarPortada(base.db, AHORA)
    expect(r.destacados.map((d) => [d.nombre, d.capitulo.primero])).toEqual([['Dos', false]])
  })
})

describe('handler /api/portada', () => {
  beforeEach(() => {
    process.env.MONGODB_URI = base.uri
    _usarFabrica(() => ({ connect: async () => {}, db: () => base.db }))
  })
  afterEach(() => _resetear())

  it('config.path es /api/portada', () => {
    expect(config.path).toBe('/api/portada')
  })

  it('GET responde 200 JSON con Cache-Control no-store', async () => {
    const res = await portadaHandler(new Request('https://x/api/portada'))
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^application\/json/)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    const cuerpo = await res.json()
    expect(Object.keys(cuerpo).sort()).toEqual(['destacados', 'entregas', 'lugares', 'textos'])
    expect(cuerpo.entregas[0].estado).toBe('publicado')
  })

  it('HEAD responde 200', async () => {
    const res = await portadaHandler(new Request('https://x/api/portada', { method: 'HEAD' }))
    expect(res.status).toBe(200)
  })

  it.each(['POST', 'PUT', 'DELETE', 'PATCH'])('%s responde 405 con Allow', async (method) => {
    const res = await portadaHandler(new Request('https://x/api/portada', { method }))
    expect(res.status).toBe(405)
    expect(res.headers.get('Allow')).toBe('GET, HEAD')
    expect(typeof (await res.json()).error).toBe('string')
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
    const res = await portadaHandler(new Request('https://x/api/portada'))
    expect(res.status).toBe(500)
    const texto = await res.text()
    expect(texto).not.toContain('SECRETO')
    expect(texto).not.toContain('mongodb')
    expect(typeof JSON.parse(texto).error).toBe('string')
  })
})
