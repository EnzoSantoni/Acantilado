import { spawnSync } from 'node:child_process'
import { cp, mkdtemp, rm, unlink } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { MongoClient } from 'mongodb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ErrorMigracion, migrar } from '../../scripts/migrar-a-base.mjs'
import { lugares } from '../../src/data/entregas.js'
import { textos } from '../../src/data/textos.js'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-migracion')
const RAIZ = path.resolve(import.meta.dirname, '..', '..')
const COLECCIONES = ['entregas', 'capitulos', 'lugares', 'portada']

beforeAll(base.iniciar, base.TIMEOUT_INICIO)
afterAll(base.cerrar)
beforeEach(base.limpiar)

const md = (n) => readFileSync(path.join(RAIZ, 'contenido', 'entrega-1', `capitulo-${n}.md`), 'utf8').replace(/\r\n/g, '\n')
const todo = async (db) => Object.fromEntries(
  await Promise.all(COLECCIONES.map(async (c) => [c, await db.collection(c).find().sort({ _id: 1 }).toArray()])),
)
const contar = async (db) => Object.fromEntries(
  await Promise.all(COLECCIONES.map(async (c) => [c, await db.collection(c).countDocuments()])),
)

// Devuelve una db cuya relectura de capítulos (la segunda consulta por número) trae el texto alterado.
function dbConDiferencia(db) {
  const llamadas = new Map()
  return new Proxy(db, {
    get(obj, prop) {
      if (prop !== 'collection') return typeof obj[prop] === 'function' ? obj[prop].bind(obj) : obj[prop]
      return (nombre) => {
        const col = obj.collection(nombre)
        if (nombre !== 'capitulos') return col
        return new Proxy(col, {
          get(c, p) {
            if (p !== 'findOne') return typeof c[p] === 'function' ? c[p].bind(c) : c[p]
            return async (filtro, ...resto) => {
              const doc = await c.findOne(filtro, ...resto)
              const n = (llamadas.get(filtro?.numero) ?? 0) + 1
              llamadas.set(filtro?.numero, n)
              if (doc && n >= 2) {
                return { ...doc, publicado: { ...doc.publicado, texto: doc.publicado.texto + ' x' } }
              }
              return doc
            }
          },
        })
      }
    },
  })
}

describe('migrar: entregas y capítulos', () => {
  it('deja la Entrega I publicada con sus 3 capítulos y II y III en borrador', async () => {
    await migrar(base.db)
    const es = await base.db.collection('entregas').find().sort({ numero: 1 }).toArray()
    expect(es).toHaveLength(3)
    expect(es[0]).toMatchObject({ numero: 1, estado: 'publicado' })
    expect(es[0].fecha.toISOString()).toBe('2026-12-19T03:00:00.000Z')
    expect(es[1]).toMatchObject({ numero: 2, estado: 'borrador', mesPrevisto: 'Febrero' })
    expect(es[2]).toMatchObject({ numero: 3, estado: 'borrador', mesPrevisto: 'Marzo' })

    const cs = await base.db.collection('capitulos').find().sort({ numero: 1 }).toArray()
    expect(cs.map((c) => c.numero)).toEqual([1, 2, 3])
    const titulos = [null, 'La luz puede susurrarte historias', null]
    cs.forEach((c, i) => {
      expect(c.estado).toBe('publicado')
      expect(c.entrega).toEqual(es[0]._id)
      expect(c.publicado.titulo).toBe(titulos[i])
      expect(c.borrador.titulo).toBe(titulos[i])
    })
  })

  it('el texto de cada capítulo (publicado y borrador) es idéntico al .md', async () => {
    await migrar(base.db)
    for (const n of [1, 2, 3]) {
      const c = await base.db.collection('capitulos').findOne({ numero: n })
      expect(c.publicado.texto).toBe(md(n))
      expect(c.borrador.texto).toBe(md(n))
    }
  })

  it('correrla dos veces no duplica nada', async () => {
    await migrar(base.db)
    const antes = await todo(base.db)
    const r = await migrar(base.db)
    expect(await todo(base.db)).toEqual(antes)
    expect(r.capitulos.creados).toBe(0)
    expect(r.capitulos.existentes).toBe(3)
  })

  it('con forzar reemplaza y conserva los _id', async () => {
    await migrar(base.db)
    const antes = await todo(base.db)
    await base.db.collection('capitulos').updateOne({ numero: 2 }, { $set: { 'publicado.texto': 'cambiado' } })
    await base.db.collection('lugares').deleteOne({ orden: 3 })
    await migrar(base.db, { forzar: true })
    const despues = await todo(base.db)
    expect(despues.entregas.map((d) => d._id)).toEqual(antes.entregas.map((d) => d._id))
    expect(despues.capitulos.map((d) => d._id)).toEqual(antes.capitulos.map((d) => d._id))
    expect(despues.lugares).toHaveLength(3)
    expect((await base.db.collection('capitulos').findOne({ numero: 2 })).publicado.texto).toBe(md(2))
  })
})

describe('migrar: fallas sin dejar nada a medias', () => {
  it('si un texto no coincide, falla con ErrorMigracion y la base queda vacía', async () => {
    await expect(migrar(dbConDiferencia(base.db))).rejects.toBeInstanceOf(ErrorMigracion)
    expect(await contar(base.db)).toEqual({ entregas: 0, capitulos: 0, lugares: 0, portada: 0 })
  })

  it('si ya había datos y con forzar no coincide, queda igual que antes', async () => {
    await migrar(base.db)
    await base.db.collection('capitulos').updateOne({ numero: 1 }, { $set: { 'publicado.texto': 'previo' } })
    const antes = await todo(base.db)
    await expect(migrar(dbConDiferencia(base.db), { forzar: true })).rejects.toBeInstanceOf(ErrorMigracion)
    expect(await todo(base.db)).toEqual(antes)
  })

  it('un .md faltante falla sin escribir nada', async () => {
    const tmp = await mkdtemp(path.join(os.tmpdir(), 'acantilado-migracion-'))
    try {
      await cp(path.join(RAIZ, 'src', 'data'), path.join(tmp, 'src', 'data'), { recursive: true })
      await cp(path.join(RAIZ, 'contenido'), path.join(tmp, 'contenido'), { recursive: true })
      await unlink(path.join(tmp, 'contenido', 'entrega-1', 'capitulo-2.md'))
      await expect(migrar(base.db, { raiz: tmp })).rejects.toBeInstanceOf(ErrorMigracion)
      expect(await contar(base.db)).toEqual({ entregas: 0, capitulos: 0, lugares: 0, portada: 0 })
    } finally {
      await rm(tmp, { recursive: true, force: true })
    }
  })
})

describe('migrar: lugares y portada', () => {
  it('los lugares quedan iguales a src/data, con orden 1..3', async () => {
    await migrar(base.db)
    const ls = await base.db.collection('lugares').find().sort({ orden: 1 }).toArray()
    expect(ls.map((l) => l.orden)).toEqual([1, 2, 3])
    ls.forEach((l, i) => {
      expect(l.lugar).toBe(lugares[i].lugar)
      expect(l.detalle ?? null).toBe(lugares[i].detalle ?? null)
      expect(l.fecha).toBe(lugares[i].fecha)
    })
  })

  it('los textos de la portada quedan iguales a src/data/textos.js', async () => {
    await migrar(base.db)
    const p = await base.db.collection('portada').findOne({ _id: 'portada' })
    expect(p).toMatchObject({
      lineaSuperior: textos.lineaSuperior,
      frase: textos.frase,
      concepto: textos.concepto,
      cajaTitulo: textos.instagramCaja.titulo,
      cajaParrafo: textos.instagramCaja.parrafo,
      calleIntro: textos.lugaresIntro,
      calleCierre: textos.lugaresCierre,
      pie: textos.pieDerechoAutor,
    })
    expect(p.calleIntro).toBe('*Acantilado* se reparte en mano. Estos son los lugares donde estuvo.')
  })
})

describe('script migrar-a-base como proceso', () => {
  it('sale 0 e imprime el nombre de la base sin el URI', async () => {
    const nombre = 'prueba-migracion-hijo'
    const uri = `${base.uri.replace(/\/$/, '')}/${nombre}`
    const r = spawnSync(process.execPath, [path.join(RAIZ, 'scripts', 'migrar-a-base.mjs')], {
      env: { ...process.env, MONGODB_URI: uri },
      encoding: 'utf8',
      timeout: 60_000,
    })
    expect(r.status).toBe(0)
    expect(r.stdout).toContain(nombre)
    expect(r.stdout + r.stderr).not.toContain(uri)
    expect(r.stdout + r.stderr).not.toContain('mongodb://')
    const cli = new MongoClient(uri)
    try {
      await cli.connect()
      expect(await cli.db().collection('capitulos').countDocuments()).toBe(3)
      await cli.db().dropDatabase()
    } finally {
      await cli.close()
    }
  })
})
