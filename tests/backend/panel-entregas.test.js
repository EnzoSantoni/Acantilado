import { ObjectId } from 'mongodb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { crearHandler as crearEntregas, config as configEntregas } from '../../netlify/functions/panel-entregas.js'
import { crearHandler as crearEntrega, config as configEntrega } from '../../netlify/functions/panel-entrega.js'
import {
  crearHandler as crearEstado,
  config as configEstado,
} from '../../netlify/functions/panel-entrega-estado.js'
import { armarPortada } from '../../netlify/functions/portada.js'
import { crearSesion } from '../../netlify/lib/sesion.js'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-panel-entregas')
const ORIGEN = 'https://acantilado.test'
const AHORA = new Date('2026-06-01T12:00:00Z')
const PASADA = new Date('2026-05-01T00:00:00Z')

const dep = { obtenerDb: async () => base.db, ahora: () => AHORA }
const entregas = crearEntregas(dep)
const entrega = crearEntrega(dep)
const estado = crearEstado(dep)

let cookie

beforeAll(base.iniciar, base.TIMEOUT_INICIO)
afterAll(base.cerrar)
beforeEach(async () => {
  await base.limpiar()
  cookie = `sesion=${await crearSesion(base.db, AHORA)}`
})

function pedido(ruta, metodo, { cuerpo, c = cookie, origen = ORIGEN, tipo = 'application/json' } = {}) {
  const headers = {}
  if (tipo && metodo !== 'GET' && metodo !== 'DELETE') headers['Content-Type'] = tipo
  if (origen) headers.Origin = origen
  if (c) headers.Cookie = c
  return new Request(`${ORIGEN}${ruta}`, {
    method: metodo,
    headers,
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
}
const ctx = (id) => ({ params: { id: String(id) } })

const listar = (o) => entregas(pedido('/api/panel/entregas', 'GET', o))
const crear = (cuerpo, o) => entregas(pedido('/api/panel/entregas', 'POST', { cuerpo, ...o }))
const ver = (id, o) => entrega(pedido(`/api/panel/entregas/${id}`, 'GET', o), ctx(id))
const editar = (id, cuerpo, o) =>
  entrega(pedido(`/api/panel/entregas/${id}`, 'PUT', { cuerpo, ...o }), ctx(id))
const borrar = (id, o) => entrega(pedido(`/api/panel/entregas/${id}`, 'DELETE', o), ctx(id))
const cambiarEstado = (id, cuerpo, o) =>
  estado(pedido(`/api/panel/entregas/${id}/estado`, 'PUT', { cuerpo, ...o }), ctx(id))

async function nueva(numero = 1) {
  const r = await crear({ numero, titulo: `T${numero}` })
  return (await r.json()).id
}

async function capitulo(entregaId, num, est, extra = {}) {
  const _id = new ObjectId()
  await base.db.collection('capitulos').insertOne({
    _id,
    entrega: new ObjectId(entregaId),
    numero: num,
    estado: est,
    publicarEn: null,
    publicado: null,
    borrador: { titulo: `B${num}`, texto: 'x', actualizado: AHORA },
    ...extra,
  })
  return _id
}

describe('rutas', () => {
  it('config de las tres funciones', () => {
    expect(configEntregas.path).toBe('/api/panel/entregas')
    expect(configEntrega.path).toBe('/api/panel/entregas/:id')
    expect(configEstado.path).toBe('/api/panel/entregas/:id/estado')
  })
})

describe('sin sesión: 401 en todo', () => {
  it('sin cookie', async () => {
    const id = await nueva()
    const o = { c: null }
    const rs = [
      await listar(o),
      await crear({ numero: 2 }, o),
      await ver(id, o),
      await editar(id, { titulo: 'x' }, o),
      await borrar(id, o),
      await cambiarEstado(id, { estado: 'pausado' }, o),
    ]
    for (const r of rs) {
      expect(r.status).toBe(401)
      expect(r.headers.get('cache-control')).toBe('no-store')
    }
    expect(await base.db.collection('entregas').countDocuments()).toBe(1)
  })

  it('con sesión vencida o inventada', async () => {
    const id = await nueva()
    const venc = `sesion=${await crearSesion(base.db, new Date('2026-01-01T00:00:00Z'))}`
    for (const c of [venc, 'sesion=inventada']) {
      expect((await listar({ c })).status).toBe(401)
      expect((await ver(id, { c })).status).toBe(401)
      expect((await borrar(id, { c })).status).toBe(401)
      expect((await cambiarEstado(id, { estado: 'borrador' }, { c })).status).toBe(401)
    }
  })

  it('401 aun con id inválido (la sesión va primero)', async () => {
    expect((await ver('basura', { c: null })).status).toBe(401)
  })
})

describe('crear y listar', () => {
  it('POST nace borrador, 201, con no-store', async () => {
    const r = await crear({ numero: 1, titulo: 'Primera', mesPrevisto: 'Marzo' })
    expect(r.status).toBe(201)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const e = await r.json()
    expect(e).toMatchObject({
      numero: 1,
      titulo: 'Primera',
      estado: 'borrador',
      estadoEfectivo: 'borrador',
      publicarEn: null,
      fecha: null,
      cierre: [],
    })
    expect(e.id).toMatch(/^[0-9a-f]{24}$/)
  })

  it('número repetido: 409', async () => {
    await nueva(3)
    const r = await crear({ numero: 3 })
    expect(r.status).toBe(409)
    expect((await r.json()).error).toBeTruthy()
    expect(await base.db.collection('entregas').countDocuments()).toBe(1)
  })

  it('validaciones: número y largos', async () => {
    for (const numero of [0, 10000, 1.5, '1', null, undefined]) {
      expect((await crear({ numero })).status).toBe(400)
    }
    expect((await crear({ numero: 1, titulo: 'a'.repeat(201) })).status).toBe(400)
    expect((await crear({ numero: 1, mesPrevisto: 'a'.repeat(41) })).status).toBe(400)
    expect((await crear({ numero: 1, rango: 'a'.repeat(101) })).status).toBe(400)
    expect((await crear({ numero: 1, lectura: 'a'.repeat(101) })).status).toBe(400)
    expect((await crear({ numero: 1, colofon: 'a'.repeat(2001) })).status).toBe(400)
    expect((await crear({ numero: 1, cierre: ['una sola'] })).status).toBe(400)
    expect((await crear({ numero: 1, cierre: ['a', 'b'.repeat(501)] })).status).toBe(400)
    expect((await crear({ numero: 1, fecha: '2026-02-30' })).status).toBe(400)
    expect((await crear({ numero: 9999, titulo: 'a'.repeat(200), cierre: ['a', 'b'] })).status).toBe(201)
  })

  it('fecha en hora de Argentina se guarda en UTC', async () => {
    const r = await crear({ numero: 1, fecha: '2026-03-10' })
    expect((await r.json()).fecha).toBe('2026-03-10T03:00:00.000Z')
  })

  it('GET lista ordenada con publicados/total y estado guardado y efectivo', async () => {
    const b = await nueva(2)
    const a = await nueva(1)
    await capitulo(a, 1, 'publicado')
    await capitulo(a, 2, 'programado', { publicarEn: PASADA })
    await capitulo(a, 3, 'programado', { publicarEn: new Date('2026-07-01T00:00:00Z') })
    await capitulo(a, 4, 'borrador')
    await base.db
      .collection('entregas')
      .updateOne({ _id: new ObjectId(b) }, { $set: { estado: 'programado', publicarEn: PASADA } })
    const r = await listar()
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const l = await r.json()
    expect(l.map((e) => e.numero)).toEqual([1, 2])
    expect(l[0].capitulos).toEqual({ publicados: 2, total: 4 })
    expect(l[1].capitulos).toEqual({ publicados: 0, total: 0 })
    expect(l[1].estado).toBe('programado')
    expect(l[1].estadoEfectivo).toBe('publicado')
  })
})

describe('ver y editar', () => {
  it('GET trae la entrega con sus capítulos', async () => {
    const id = await nueva(1)
    await capitulo(id, 2, 'borrador')
    await capitulo(id, 1, 'programado', { publicarEn: PASADA })
    const e = await (await ver(id)).json()
    expect(e.id).toBe(id)
    expect(e.capitulos.map((c) => c.numero)).toEqual([1, 2])
    expect(e.capitulos[0]).toMatchObject({ titulo: 'B1', estado: 'programado', estadoEfectivo: 'publicado' })
    expect(e.capitulos[0].publicarEn).toBe(PASADA.toISOString())
  })

  it('GET trae `palabras` por capítulo (del borrador) y el total', async () => {
    const id = await nueva(1)
    await capitulo(id, 1, 'publicado', {
      publicado: { titulo: 'P', texto: 'uno dos tres cuatro cinco seis' },
      borrador: { titulo: 'B', texto: '  una dos tres  ', actualizado: AHORA },
    })
    await capitulo(id, 2, 'borrador', { borrador: { titulo: null, texto: 'a b', actualizado: AHORA } })
    await capitulo(id, 3, 'borrador', { borrador: { titulo: null, texto: '', actualizado: AHORA } })
    const e = await (await ver(id)).json()
    expect(e.capitulos.map((c) => c.palabras)).toEqual([3, 2, 0])
    expect(e.palabras).toBe(5)
    const vacia = await nueva(2)
    expect((await (await ver(vacia)).json()).palabras).toBe(0)
  })

  it('id inexistente o inválido: 404', async () => {
    expect((await ver(new ObjectId())).status).toBe(404)
    expect((await ver('basura')).status).toBe(404)
    expect((await editar('basura', { titulo: 'x' })).status).toBe(404)
    expect((await borrar('basura')).status).toBe(404)
    expect((await cambiarEstado('basura', { estado: 'pausado' })).status).toBe(404)
    expect((await editar(new ObjectId(), { titulo: 'x' })).status).toBe(404)
    expect((await cambiarEstado(new ObjectId(), { estado: 'pausado' })).status).toBe(404)
  })

  it('PUT cambia solo los campos que vienen', async () => {
    const id = await nueva(1)
    await editar(id, { rango: 'I a III', lectura: '10 min' })
    const r = await editar(id, { titulo: 'Nuevo', cierre: ['uno', 'dos'] })
    expect(r.status).toBe(200)
    const e = await r.json()
    expect(e).toMatchObject({ titulo: 'Nuevo', rango: 'I a III', lectura: '10 min', cierre: ['uno', 'dos'], numero: 1 })
  })

  it('PUT: vacío o campos desconocidos 400; texto vacío pasa a null', async () => {
    const id = await nueva(1)
    expect((await editar(id, {})).status).toBe(400)
    expect((await editar(id, { otra: 1 })).status).toBe(400)
    expect((await editar(id, { numero: 0 })).status).toBe(400)
    const e = await (await editar(id, { titulo: '  ' })).json()
    expect(e.titulo).toBeNull()
  })

  it('PUT con número repetido: 409; con su propio número: 200', async () => {
    const a = await nueva(1)
    await nueva(2)
    expect((await editar(a, { numero: 2 })).status).toBe(409)
    expect((await editar(a, { numero: 1 })).status).toBe(200)
    expect((await editar(a, { numero: 5 })).status).toBe(200)
  })
})

describe('estados', () => {
  it('programado con fecha pasada, sin fecha o mal escrita: 400 y no cambia', async () => {
    const id = await nueva(1)
    for (const publicarEn of ['2026-05-01T10:00', '2026-06-01T09:00', undefined, 'mañana', '2026-13-01T10:00']) {
      const r = await cambiarEstado(id, { estado: 'programado', publicarEn })
      expect(r.status).toBe(400)
    }
    expect((await (await ver(id)).json()).estado).toBe('borrador')
  })

  it('estado inválido: 400', async () => {
    const id = await nueva(1)
    expect((await cambiarEstado(id, { estado: 'otro' })).status).toBe(400)
    expect((await cambiarEstado(id, {})).status).toBe(400)
  })

  it('programado guarda publicarEn en UTC = hora Argentina + 3 h', async () => {
    const id = await nueva(1)
    const r = await cambiarEstado(id, { estado: 'programado', publicarEn: '2026-06-10T09:30' })
    expect(r.status).toBe(200)
    const e = await r.json()
    expect(e).toMatchObject({ estado: 'programado', estadoEfectivo: 'programado', publicarEn: '2026-06-10T12:30:00.000Z' })
    const doc = await base.db.collection('entregas').findOne({ _id: new ObjectId(id) })
    expect(doc.publicarEn.toISOString()).toBe('2026-06-10T12:30:00.000Z')
  })

  it('publicado sin fecha toma ahora; con fecha la conserva; pasar a otro estado limpia publicarEn', async () => {
    const a = await nueva(1)
    const e = await (await cambiarEstado(a, { estado: 'publicado' })).json()
    expect(e).toMatchObject({ estado: 'publicado', fecha: AHORA.toISOString(), publicarEn: null })

    const b = await nueva(2)
    await editar(b, { fecha: '2026-03-10' })
    await cambiarEstado(b, { estado: 'programado', publicarEn: '2026-06-10T09:30' })
    const e2 = await (await cambiarEstado(b, { estado: 'publicado' })).json()
    expect(e2.fecha).toBe('2026-03-10T03:00:00.000Z')
    expect(e2.publicarEn).toBeNull()
    const e3 = await (await cambiarEstado(b, { estado: 'pausado' })).json()
    expect(e3.estado).toBe('pausado')
  })
})

describe('borrar', () => {
  for (const est of ['publicado', 'programado', 'pausado']) {
    it(`capítulo ${est}: 409 y no borra nada`, async () => {
      const id = await nueva(1)
      await capitulo(id, 1, 'borrador')
      await capitulo(id, 2, est, { publicarEn: new Date('2026-07-01T00:00:00Z') })
      const r = await borrar(id)
      expect(r.status).toBe(409)
      expect(await base.db.collection('entregas').countDocuments()).toBe(1)
      expect(await base.db.collection('capitulos').countDocuments()).toBe(2)
    })
  }

  it('capítulo borrador que alguna vez se publicó: 409', async () => {
    const id = await nueva(1)
    await capitulo(id, 1, 'borrador', { publicado: { titulo: 't', texto: 'x', fecha: PASADA } })
    expect((await borrar(id)).status).toBe(409)
    expect(await base.db.collection('entregas').countDocuments()).toBe(1)
    expect(await base.db.collection('capitulos').countDocuments()).toBe(1)
  })

  it('solo borradores: 204 y se van capítulos y versiones, no los de otra entrega', async () => {
    const id = await nueva(1)
    const otra = await nueva(2)
    const c1 = await capitulo(id, 1, 'borrador')
    const c2 = await capitulo(id, 2, 'borrador')
    const co = await capitulo(otra, 1, 'borrador')
    await base.db.collection('versiones').insertMany([
      { capitulo: c1, texto: 'a', creada: AHORA },
      { capitulo: c2, texto: 'b', creada: AHORA },
      { capitulo: co, texto: 'c', creada: AHORA },
    ])
    const r = await borrar(id)
    expect(r.status).toBe(204)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(await base.db.collection('entregas').countDocuments({ _id: new ObjectId(id) })).toBe(0)
    expect(await base.db.collection('capitulos').countDocuments({ entrega: new ObjectId(id) })).toBe(0)
    expect(await base.db.collection('versiones').countDocuments()).toBe(1)
    expect(await base.db.collection('capitulos').countDocuments()).toBe(1)
    expect((await ver(id)).status).toBe(404)
  })

  it('entrega sin capítulos: 204', async () => {
    expect((await borrar(await nueva(1))).status).toBe(204)
  })
})

describe('CSRF y métodos', () => {
  it('sin Content-Type JSON: 400 y no escribe', async () => {
    const id = await nueva(1)
    const o = { tipo: 'text/plain' }
    expect((await crear({ numero: 2 }, o)).status).toBe(400)
    expect((await editar(id, { titulo: 'x' }, o)).status).toBe(400)
    expect((await cambiarEstado(id, { estado: 'pausado' }, o)).status).toBe(400)
    expect(await base.db.collection('entregas').countDocuments()).toBe(1)
    expect((await (await ver(id)).json()).estado).toBe('borrador')
  })

  it('Origin ajeno: 403 y no escribe, incluido DELETE', async () => {
    const id = await nueva(1)
    const o = { origen: 'https://malo.example' }
    expect((await crear({ numero: 2 }, o)).status).toBe(403)
    expect((await editar(id, { titulo: 'x' }, o)).status).toBe(403)
    expect((await cambiarEstado(id, { estado: 'pausado' }, o)).status).toBe(403)
    expect((await borrar(id, o)).status).toBe(403)
    expect(await base.db.collection('entregas').countDocuments()).toBe(1)
  })

  it('sin Origin pero con Content-Type: pasa (no es navegador)', async () => {
    expect((await crear({ numero: 7 }, { origen: null })).status).toBe(201)
  })

  it('cuerpo que no es JSON: 400', async () => {
    const req = new Request(`${ORIGEN}/api/panel/entregas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ORIGEN, Cookie: cookie },
      body: '{no',
    })
    expect((await entregas(req)).status).toBe(400)
  })

  it('405 con Allow', async () => {
    const id = await nueva(1)
    const casos = [
      [entregas, '/api/panel/entregas', 'PUT', 'GET, POST', undefined],
      [entregas, '/api/panel/entregas', 'DELETE', 'GET, POST', undefined],
      [entrega, `/api/panel/entregas/${id}`, 'POST', 'GET, PUT, DELETE', ctx(id)],
      [entrega, `/api/panel/entregas/${id}`, 'PATCH', 'GET, PUT, DELETE', ctx(id)],
      [estado, `/api/panel/entregas/${id}/estado`, 'GET', 'PUT', ctx(id)],
      [estado, `/api/panel/entregas/${id}/estado`, 'POST', 'PUT', ctx(id)],
      [estado, `/api/panel/entregas/${id}/estado`, 'DELETE', 'PUT', ctx(id)],
    ]
    for (const [h, ruta, metodo, allow, c] of casos) {
      const r = await h(new Request(`${ORIGEN}${ruta}`, { method: metodo, headers: { Cookie: cookie } }), c)
      expect(r.status, `${metodo} ${ruta}`).toBe(405)
      expect(r.headers.get('allow')).toBe(allow)
    }
  })
})

describe('se refleja en GET /api/portada', () => {
  const de = async (n) => (await armarPortada(base.db, AHORA)).entregas.find((e) => e.numero === n)

  it('publicar, pausar, programar y borrar cambian la portada', async () => {
    const id = await nueva(1)
    await editar(id, { titulo: 'Titulo visible', rango: 'I a III', lectura: '12 min' })
    expect((await de(1))?.estado).not.toBe('publicado')

    await cambiarEstado(id, { estado: 'publicado' })
    const e = await de(1)
    expect(e).toMatchObject({ estado: 'publicado', titulo: 'Titulo visible', rango: 'I a III', lectura: '12 min' })
    expect(e.fecha).toBe(AHORA.toISOString())

    await cambiarEstado(id, { estado: 'pausado' })
    expect((await de(1))?.estado).not.toBe('publicado')

    await cambiarEstado(id, { estado: 'programado', publicarEn: '2026-06-10T09:30' })
    expect((await de(1))?.estado).not.toBe('publicado')
    const despues = (await armarPortada(base.db, new Date('2026-06-10T12:30:00Z'))).entregas.find((x) => x.numero === 1)
    expect(despues.estado).toBe('publicado')

    await borrar(id)
    expect(await de(1)).toBeUndefined()
  })

  it('un borrador no filtra su lectura, su cierre ni su colofón', async () => {
    const id = await nueva(1)
    await editar(id, { lectura: 'LECTURA-SECRETA', cierre: ['CIERRE-A', 'CIERRE-B'], colofon: 'COLOFON-SECRETO' })
    const json = JSON.stringify(await armarPortada(base.db, AHORA))
    expect(json).not.toContain('LECTURA-SECRETA')
    expect(json).not.toContain('CIERRE-A')
    expect(json).not.toContain('COLOFON-SECRETO')
  })
})
