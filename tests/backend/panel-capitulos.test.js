import { ObjectId } from 'mongodb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { crearHandler as crearCrear, config as configCrear } from '../../netlify/functions/panel-entrega-capitulos.js'
import { crearHandler as crearOrden, config as configOrden } from '../../netlify/functions/panel-entrega-orden.js'
import { crearHandler as crearCap, config as configCap } from '../../netlify/functions/panel-capitulo.js'
import { crearHandler as crearBorrador, config as configBorrador } from '../../netlify/functions/panel-capitulo-borrador.js'
import { crearHandler as crearEstado, config as configEstado } from '../../netlify/functions/panel-capitulo-estado.js'
import {
  crearHandler as crearPublicar,
  config as configPublicar,
} from '../../netlify/functions/panel-capitulo-publicar-cambios.js'
import { crearHandler as crearVersiones, config as configVersiones } from '../../netlify/functions/panel-capitulo-versiones.js'
import { crearHandler as crearRestaurar, config as configRestaurar } from '../../netlify/functions/panel-capitulo-restaurar.js'
import { crearHandler as crearVersion, config as configVersion } from '../../netlify/functions/panel-capitulo-version.js'
import { armarCapitulo } from '../../netlify/functions/capitulo.js'
import { armarEntrega } from '../../netlify/functions/entrega.js'
import { armarPortada } from '../../netlify/functions/portada.js'
import { crearSesion } from '../../netlify/lib/sesion.js'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-panel-capitulos')
const ORIGEN = 'https://acantilado.test'
const INICIO = new Date('2026-06-01T12:00:00Z')
const MIN = 60 * 1000

let reloj = INICIO
const dep = { obtenerDb: async () => base.db, ahora: () => reloj }
const hCrear = crearCrear(dep)
const hOrden = crearOrden(dep)
const hCap = crearCap(dep)
const hBorrador = crearBorrador(dep)
const hEstado = crearEstado(dep)
const hPublicar = crearPublicar(dep)
const hVersiones = crearVersiones(dep)
const hRestaurar = crearRestaurar(dep)
const hVersion = crearVersion(dep)

let cookie
let entregaId

beforeAll(base.iniciar, base.TIMEOUT_INICIO)
afterAll(base.cerrar)
beforeEach(async () => {
  await base.limpiar()
  reloj = INICIO
  cookie = `sesion=${await crearSesion(base.db, INICIO)}`
  entregaId = await entregaPublicada(1)
})

async function entregaPublicada(numero, estado = 'publicado') {
  const _id = new ObjectId()
  await base.db.collection('entregas').insertOne({
    _id,
    numero,
    titulo: `Entrega ${numero}`,
    estado,
    publicarEn: null,
    fecha: new Date('2026-05-01T00:00:00Z'),
    cierre: [],
  })
  return String(_id)
}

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
const ctx = (id, v) => ({ params: { id: String(id), ...(v ? { v: String(v) } : {}) } })

const crear = (eid, cuerpo = {}, o) =>
  hCrear(pedido(`/api/panel/entregas/${eid}/capitulos`, 'POST', { cuerpo, ...o }), ctx(eid))
const ordenar = (eid, capitulos, o) =>
  hOrden(pedido(`/api/panel/entregas/${eid}/orden`, 'PUT', { cuerpo: { capitulos }, ...o }), ctx(eid))
const ver = (id, o) => hCap(pedido(`/api/panel/capitulos/${id}`, 'GET', o), ctx(id))
const borrar = (id, o) => hCap(pedido(`/api/panel/capitulos/${id}`, 'DELETE', o), ctx(id))
const guardar = (id, cuerpo, o) =>
  hBorrador(pedido(`/api/panel/capitulos/${id}/borrador`, 'PUT', { cuerpo, ...o }), ctx(id))
const estado = (id, cuerpo, o) =>
  hEstado(pedido(`/api/panel/capitulos/${id}/estado`, 'PUT', { cuerpo, ...o }), ctx(id))
const publicarCambios = (id, cuerpo = {}, o) =>
  hPublicar(pedido(`/api/panel/capitulos/${id}/publicar-cambios`, 'POST', { cuerpo, ...o }), ctx(id))
const versiones = (id, o) => hVersiones(pedido(`/api/panel/capitulos/${id}/versiones`, 'GET', o), ctx(id))
const unaVersion = (id, v, o) =>
  hVersion(pedido(`/api/panel/capitulos/${id}/versiones/${v}`, 'GET', o), ctx(id, v))
const restaurar = (id, v, o) =>
  hRestaurar(pedido(`/api/panel/capitulos/${id}/versiones/${v}/restaurar`, 'POST', { cuerpo: {}, ...o }), ctx(id, v))

async function nuevo(eid = entregaId, cuerpo = {}) {
  const r = await crear(eid, cuerpo)
  expect(r.status).toBe(201)
  return r.json()
}
const avanzar = (min) => {
  reloj = new Date(reloj.getTime() + min * MIN)
}
const publico = (n = 1, c = 1) => armarCapitulo(base.db, n, c, reloj)

describe('rutas', () => {
  it('config de las ocho funciones', () => {
    expect(configCrear.path).toBe('/api/panel/entregas/:id/capitulos')
    expect(configOrden.path).toBe('/api/panel/entregas/:id/orden')
    expect(configCap.path).toBe('/api/panel/capitulos/:id')
    expect(configBorrador.path).toBe('/api/panel/capitulos/:id/borrador')
    expect(configEstado.path).toBe('/api/panel/capitulos/:id/estado')
    expect(configPublicar.path).toBe('/api/panel/capitulos/:id/publicar-cambios')
    expect(configVersiones.path).toBe('/api/panel/capitulos/:id/versiones')
    expect(configRestaurar.path).toBe('/api/panel/capitulos/:id/versiones/:v/restaurar')
  })

  it('la ruta de una versión no choca con restaurar', () => {
    expect(configVersion.path).toBe('/api/panel/capitulos/:id/versiones/:v')
    const aRegex = (p) => new RegExp(`^${p.replace(/:[a-z]+/g, '[^/]+')}$`)
    const id = '507f1f77bcf86cd799439011'
    const ruta = `/api/panel/capitulos/${id}/versiones/${id}`
    expect(aRegex(configVersion.path).test(ruta)).toBe(true)
    expect(aRegex(configVersion.path).test(`${ruta}/restaurar`)).toBe(false)
    expect(aRegex(configRestaurar.path).test(ruta)).toBe(false)
    expect(aRegex(configRestaurar.path).test(`${ruta}/restaurar`)).toBe(true)
    expect(aRegex(configVersiones.path).test(ruta)).toBe(false)
  })
})

describe('sin sesión: 401 en todo', () => {
  it('sin cookie y con cookie inventada, sin escribir nada', async () => {
    const c = await nuevo()
    const vid = new ObjectId()
    for (const o of [{ c: null }, { c: 'sesion=inventada' }]) {
      const rs = [
        await crear(entregaId, {}, o),
        await ordenar(entregaId, [c.id], o),
        await ver(c.id, o),
        await borrar(c.id, o),
        await guardar(c.id, { titulo: 'x', texto: 'HACK' }, o),
        await estado(c.id, { estado: 'publicado' }, o),
        await publicarCambios(c.id, {}, o),
        await versiones(c.id, o),
        await restaurar(c.id, vid, o),
      ]
      for (const r of rs) {
        expect(r.status).toBe(401)
        expect(r.headers.get('cache-control')).toBe('no-store')
      }
    }
    expect(await base.db.collection('capitulos').countDocuments()).toBe(1)
    const doc = await base.db.collection('capitulos').findOne({})
    expect(doc.borrador.texto).toBe('')
    expect(doc.estado).toBe('borrador')
  })

  it('401 antes que 404 (la sesión va primero)', async () => {
    expect((await ver('basura', { c: null })).status).toBe(401)
    expect((await crear(new ObjectId(), {}, { c: null })).status).toBe(401)
  })
})

describe('crear capítulo', () => {
  it('nace borrador vacío, 201, número siguiente', async () => {
    const r = await crear(entregaId)
    expect(r.status).toBe(201)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const c1 = await r.json()
    expect(c1).toMatchObject({
      numero: 1,
      estado: 'borrador',
      estadoEfectivo: 'borrador',
      publicado: null,
      publicarEn: null,
      cambiosEn: null,
    })
    expect(c1.borrador).toMatchObject({ titulo: null, texto: '' })
    expect(c1.entrega.id).toBe(entregaId)
    expect(c1.id).toMatch(/^[0-9a-f]{24}$/)
    expect((await nuevo()).numero).toBe(2)
    expect((await nuevo()).numero).toBe(3)
  })

  it('una entrega sin capítulos sigue el máximo de todo el sitio', async () => {
    await nuevo()
    await nuevo()
    const otra = await entregaPublicada(2)
    expect((await nuevo(otra)).numero).toBe(3)
  })

  it('número explícito: ok; repetido 409; inválido 400', async () => {
    expect((await nuevo(entregaId, { numero: 7 })).numero).toBe(7)
    const r = await crear(entregaId, { numero: 7 })
    expect(r.status).toBe(409)
    expect((await r.json()).error).toBeTruthy()
    const otra = await entregaPublicada(2)
    expect((await crear(otra, { numero: 7 })).status).toBe(409)
    for (const numero of [0, -1, 1.5, '3', 10000]) {
      expect((await crear(entregaId, { numero })).status).toBe(400)
    }
    expect(await base.db.collection('capitulos').countDocuments()).toBe(1)
  })

  it('entrega inexistente o inválida: 404', async () => {
    expect((await crear(new ObjectId())).status).toBe(404)
    expect((await crear('basura')).status).toBe(404)
  })

  it('GET trae el capítulo; id inexistente 404', async () => {
    const c = await nuevo()
    const r = await ver(c.id)
    expect(r.status).toBe(200)
    expect((await r.json()).id).toBe(c.id)
    expect((await ver(new ObjectId())).status).toBe(404)
    expect((await ver('basura')).status).toBe(404)
  })
})

describe('ordenar', () => {
  it('reasigna los mismos números en el nuevo orden', async () => {
    const a = await nuevo()
    const b = await nuevo()
    const c = await nuevo()
    const r = await ordenar(entregaId, [c.id, a.id, b.id])
    expect(r.status).toBe(200)
    const lista = await r.json()
    expect(lista.map((x) => x.id)).toEqual([c.id, a.id, b.id])
    expect(lista.map((x) => x.numero)).toEqual([1, 2, 3])
    const docs = await base.db.collection('capitulos').find({}).toArray()
    expect(docs.map((d) => d.numero).sort()).toEqual([1, 2, 3])
    expect((await (await ver(c.id)).json()).numero).toBe(1)
    expect((await (await ver(a.id)).json()).numero).toBe(2)
    expect((await (await ver(b.id)).json()).numero).toBe(3)
  })

  it('se queda dentro del rango de su entrega y no toca otras', async () => {
    const e2 = await entregaPublicada(2)
    const a = await nuevo()
    const b = await nuevo()
    const x = await nuevo(e2)
    const y = await nuevo(e2)
    await ordenar(e2, [y.id, x.id])
    expect((await (await ver(y.id)).json()).numero).toBe(3)
    expect((await (await ver(x.id)).json()).numero).toBe(4)
    expect((await (await ver(a.id)).json()).numero).toBe(1)
    expect((await (await ver(b.id)).json()).numero).toBe(2)
  })

  it('400 con ids ajenos, faltantes, repetidos o mal formados', async () => {
    const e2 = await entregaPublicada(2)
    const a = await nuevo()
    const b = await nuevo()
    const ajeno = await nuevo(e2)
    for (const lista of [
      [a.id],
      [a.id, b.id, ajeno.id],
      [a.id, ajeno.id],
      [a.id, a.id],
      [a.id, String(new ObjectId())],
      [a.id, 'basura'],
    ]) {
      expect((await ordenar(entregaId, lista)).status).toBe(400)
    }
    expect((await hOrden(pedido(`/api/panel/entregas/${entregaId}/orden`, 'PUT', { cuerpo: {} }), ctx(entregaId))).status).toBe(400)
    expect((await ordenar(new ObjectId(), [])).status).toBe(404)
    const docs = await base.db.collection('capitulos').find({}).sort({ numero: 1 }).toArray()
    expect(docs.map((d) => d.numero)).toEqual([1, 2, 3])
    expect(String(docs[0]._id)).toBe(a.id)
  })
})

describe('autoguardado y lo que ve el lector', () => {
  it('el autoguardado no cambia lo publicado hasta "Publicar cambios"', async () => {
    const c = await nuevo()
    await guardar(c.id, { titulo: 'Uno', texto: 'Texto publicado.' })
    expect(await publico()).toBeNull()
    expect((await estado(c.id, { estado: 'publicado' })).status).toBe(200)
    expect(await publico()).toMatchObject({ titulo: 'Uno', texto: 'Texto publicado.' })

    avanzar(1)
    const g = await guardar(c.id, { titulo: 'Dos', texto: 'Texto nuevo.' })
    expect(g.status).toBe(200)
    expect(g.headers.get('cache-control')).toBe('no-store')
    expect(await publico()).toMatchObject({ titulo: 'Uno', texto: 'Texto publicado.' })
    const panel = await (await ver(c.id)).json()
    expect(panel.borrador).toMatchObject({ titulo: 'Dos', texto: 'Texto nuevo.' })
    expect(panel.publicado).toMatchObject({ titulo: 'Uno', texto: 'Texto publicado.' })

    const p = await publicarCambios(c.id)
    expect(p.status).toBe(200)
    expect(await publico()).toMatchObject({ titulo: 'Dos', texto: 'Texto nuevo.' })
  })

  it('el texto no se recorta ni se toca; título vacío es null', async () => {
    const c = await nuevo()
    const texto = '  *Cursiva*\n\n* * *\n\nOtra  línea.  \n'
    await guardar(c.id, { titulo: '   ', texto })
    const panel = await (await ver(c.id)).json()
    expect(panel.borrador.titulo).toBeNull()
    expect(panel.borrador.texto).toBe(texto)
  })

  it('validaciones del borrador', async () => {
    const c = await nuevo()
    expect((await guardar(c.id, { titulo: 'x'.repeat(201), texto: 'a' })).status).toBe(400)
    expect((await guardar(c.id, { titulo: 5, texto: 'a' })).status).toBe(400)
    expect((await guardar(c.id, { titulo: 'x' })).status).toBe(400)
    expect((await guardar(c.id, { titulo: 'x', texto: 7 })).status).toBe(400)
    expect((await guardar(c.id, { texto: 'a'.repeat(200 * 1024) })).status).toBeGreaterThanOrEqual(400)
    expect((await guardar(new ObjectId(), { texto: 'a' })).status).toBe(404)
    expect((await (await ver(c.id)).json()).borrador.texto).toBe('')
  })

  it('publicar cambios con `en` futura no cambia nada hasta la hora', async () => {
    const c = await nuevo()
    await guardar(c.id, { titulo: 'Uno', texto: 'Viejo.' })
    await estado(c.id, { estado: 'publicado' })
    avanzar(1)
    await guardar(c.id, { titulo: 'Uno', texto: 'Nuevo.' })
    // 2026-06-02T09:00 en Argentina = 12:00 UTC.
    const r = await publicarCambios(c.id, { en: '2026-06-02T09:00' })
    expect(r.status).toBe(200)
    expect((await r.json()).cambiosEn).toBe('2026-06-02T12:00:00.000Z')
    expect((await publico()).texto).toBe('Viejo.')

    reloj = new Date('2026-06-02T11:59:00Z')
    expect((await publico()).texto).toBe('Viejo.')
    reloj = new Date('2026-06-02T12:00:00Z')
    expect((await publico()).texto).toBe('Nuevo.')

    // Después de la hora, seguir escribiendo no se ve hasta el próximo "Publicar cambios".
    await guardar(c.id, { titulo: 'Uno', texto: 'Sigo escribiendo.' })
    expect((await publico()).texto).toBe('Nuevo.')
    await publicarCambios(c.id)
    expect((await publico()).texto).toBe('Sigo escribiendo.')
  })

  it('publicar cambios: fecha pasada o mal escrita 400; solo con capítulo publicado 409', async () => {
    const c = await nuevo()
    expect((await publicarCambios(c.id)).status).toBe(409)
    await guardar(c.id, { texto: 'a' })
    await estado(c.id, { estado: 'publicado' })
    for (const en of ['2026-05-01T10:00', 'mañana', '2026-13-01T10:00']) {
      expect((await publicarCambios(c.id, { en })).status).toBe(400)
    }
    await estado(c.id, { estado: 'pausado' })
    expect((await publicarCambios(c.id)).status).toBe(409)
    expect((await publicarCambios(new ObjectId())).status).toBe(404)
  })
})

describe('versiones', () => {
  it('autoguardados seguidos dentro de 5 minutos guardan una sola; pasados 5, otra', async () => {
    const c = await nuevo()
    await guardar(c.id, { titulo: 'T', texto: 'uno' })
    avanzar(1)
    await guardar(c.id, { titulo: 'T', texto: 'uno dos' })
    avanzar(2)
    await guardar(c.id, { titulo: 'T', texto: 'uno dos tres' })
    expect(await base.db.collection('versiones').countDocuments({ capitulo: new ObjectId(c.id) })).toBe(1)
    avanzar(5) // ya pasaron 8 minutos desde la primera
    await guardar(c.id, { titulo: 'T', texto: 'uno dos tres cuatro' })
    expect(await base.db.collection('versiones').countDocuments()).toBe(2)
    avanzar(10)
    await guardar(c.id, { titulo: 'T', texto: 'uno dos tres cuatro' }) // sin cambios
    expect(await base.db.collection('versiones').countDocuments()).toBe(2)
  })

  it('nunca más de 50 por capítulo, y se queda con las más nuevas', async () => {
    const c = await nuevo()
    const otro = await nuevo()
    await guardar(otro.id, { texto: 'del otro' })
    for (let i = 1; i <= 60; i++) {
      avanzar(6)
      await guardar(c.id, { titulo: null, texto: `texto ${i}` })
    }
    const lista = await (await versiones(c.id)).json()
    expect(lista).toHaveLength(50)
    expect(await base.db.collection('versiones').countDocuments({ capitulo: new ObjectId(otro.id) })).toBe(1)
    const textos = (await base.db.collection('versiones').find({ capitulo: new ObjectId(c.id) }).toArray()).map((v) => v.texto)
    expect(textos).toContain('texto 60')
    expect(textos).not.toContain('texto 1')
    expect(textos).not.toContain('texto 10')
    expect(textos).toContain('texto 11')
  }, 60_000)

  it('GET versiones: de la más nueva a la más vieja, con palabras y motivo', async () => {
    const c = await nuevo()
    await guardar(c.id, { texto: 'una dos' })
    avanzar(6)
    await guardar(c.id, { texto: 'una dos tres' })
    avanzar(6)
    await guardar(c.id, { texto: '  una dos tres cuatro  ' })
    const r = await versiones(c.id)
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const lista = await r.json()
    expect(lista.map((v) => v.palabras)).toEqual([4, 3, 2])
    expect(lista.map((v) => v.motivo)).toEqual(['autoguardado', 'autoguardado', 'autoguardado'])
    expect(lista[0].guardada > lista[1].guardada).toBe(true)
    expect(lista[0].id).toMatch(/^[0-9a-f]{24}$/)
    expect(JSON.stringify(lista)).not.toContain('"texto"')
    expect((await versiones(new ObjectId())).status).toBe(404)
  })

  it('GET de una versión: sesión primero, contenido completo y 404 en los casos malos', async () => {
    const a = await nuevo()
    const b = await nuevo()
    await guardar(a.id, { titulo: 'Título A', texto: 'Una *cursiva* y más.' })
    await guardar(b.id, { texto: 'de b' })
    const [va] = await (await versiones(a.id)).json()
    const [vb] = await (await versiones(b.id)).json()

    for (const c of [null, 'sesion=inventada']) {
      const r = await unaVersion(a.id, va.id, { c })
      expect(r.status).toBe(401)
      expect(r.headers.get('cache-control')).toBe('no-store')
    }
    // la sesión va antes que el 404
    expect((await unaVersion(a.id, 'basura', { c: null })).status).toBe(401)

    const r = await unaVersion(a.id, va.id)
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(await r.json()).toEqual({
      id: va.id,
      guardada: va.guardada,
      motivo: 'autoguardado',
      palabras: 4,
      titulo: 'Título A',
      texto: 'Una *cursiva* y más.',
    })
    const sinTitulo = await (await unaVersion(b.id, vb.id)).json()
    expect(sinTitulo.titulo).toBeNull()
    expect(sinTitulo.texto).toBe('de b')

    // inexistente, mal escrita, de otro capítulo o capítulo inexistente
    expect((await unaVersion(a.id, new ObjectId())).status).toBe(404)
    expect((await unaVersion(a.id, 'basura')).status).toBe(404)
    expect((await unaVersion(a.id, vb.id)).status).toBe(404)
    expect((await unaVersion(new ObjectId(), va.id)).status).toBe(404)
  })

  it('restaurar va al borrador, no a lo publicado, y guarda "restauracion"', async () => {
    const c = await nuevo()
    await guardar(c.id, { titulo: 'Viejo', texto: 'Texto viejo.' })
    await estado(c.id, { estado: 'publicado' })
    avanzar(6)
    await guardar(c.id, { titulo: 'Nuevo', texto: 'Texto nuevo.' })
    await publicarCambios(c.id)
    avanzar(6)
    await guardar(c.id, { titulo: 'Más nuevo', texto: 'Texto más nuevo.' })
    const lista = await (await versiones(c.id)).json()
    const vieja = lista[lista.length - 1]
    expect(vieja.palabras).toBe(2)

    avanzar(1)
    const r = await restaurar(c.id, vieja.id)
    expect(r.status).toBe(200)
    const panel = await r.json()
    expect(panel.borrador).toMatchObject({ titulo: 'Viejo', texto: 'Texto viejo.' })
    expect(panel.publicado).toMatchObject({ titulo: 'Nuevo', texto: 'Texto nuevo.' })
    expect(await publico()).toMatchObject({ titulo: 'Nuevo', texto: 'Texto nuevo.' })
    const despues = await (await versiones(c.id)).json()
    expect(despues[0].motivo).toBe('restauracion')
    expect(despues.length).toBe(lista.length + 1)
  })

  it('restaurar: versión ajena, inexistente o mal escrita 404', async () => {
    const a = await nuevo()
    const b = await nuevo()
    await guardar(b.id, { texto: 'de b' })
    const [vb] = await (await versiones(b.id)).json()
    expect((await restaurar(a.id, vb.id)).status).toBe(404)
    expect((await restaurar(a.id, new ObjectId())).status).toBe(404)
    expect((await restaurar(a.id, 'basura')).status).toBe(404)
    expect((await restaurar(new ObjectId(), vb.id)).status).toBe(404)
  })
})

describe('estados', () => {
  it('estado inválido 400; programado con fecha pasada, sin fecha o mal escrita 400 y no cambia', async () => {
    const c = await nuevo()
    expect((await estado(c.id, { estado: 'otro' })).status).toBe(400)
    expect((await estado(c.id, {})).status).toBe(400)
    for (const publicarEn of ['2026-05-01T10:00', '2026-06-01T09:00', undefined, 'mañana']) {
      expect((await estado(c.id, { estado: 'programado', publicarEn })).status).toBe(400)
    }
    const panel = await (await ver(c.id)).json()
    expect(panel.estado).toBe('borrador')
    expect(panel.publicado).toBeNull()
    expect((await estado(new ObjectId(), { estado: 'pausado' })).status).toBe(404)
  })

  it('programado que nunca se publicó: invisible hasta la fecha, y después sale con el último borrador', async () => {
    const c = await nuevo()
    await guardar(c.id, { titulo: 'Programado', texto: 'Primera versión.' })
    // 2026-06-05T10:00 en Argentina = 13:00 UTC.
    const r = await estado(c.id, { estado: 'programado', publicarEn: '2026-06-05T10:00' })
    expect(r.status).toBe(200)
    const panel = await r.json()
    expect(panel).toMatchObject({ estado: 'programado', estadoEfectivo: 'programado', publicarEn: '2026-06-05T13:00:00.000Z' })
    expect(JSON.stringify(panel.publicado ?? {})).not.toContain('programada')

    expect(await publico()).toBeNull()
    avanzar(30)
    await guardar(c.id, { titulo: 'Programado', texto: 'Última versión.' })
    expect(await publico()).toBeNull()

    reloj = new Date('2026-06-05T12:59:00Z')
    expect(await publico()).toBeNull()
    reloj = new Date('2026-06-05T13:00:00Z')
    const salido = await publico()
    expect(salido).toMatchObject({ titulo: 'Programado', texto: 'Última versión.' })
    expect(JSON.stringify(salido)).not.toContain('programada')
    expect(JSON.stringify(await armarEntrega(base.db, 1, reloj))).not.toContain('programada')
    expect(JSON.stringify(await armarPortada(base.db, reloj))).not.toContain('programada')
  })

  it('pasarlo a borrador antes de la fecha lo saca y nunca sale', async () => {
    const c = await nuevo()
    await guardar(c.id, { titulo: 'X', texto: 'No tiene que salir.' })
    await estado(c.id, { estado: 'programado', publicarEn: '2026-06-05T10:00' })
    const r = await estado(c.id, { estado: 'borrador' })
    expect(r.status).toBe(200)
    const panel = await r.json()
    expect(panel.estado).toBe('borrador')
    expect(panel.publicado).toBeNull()
    reloj = new Date('2026-06-06T00:00:00Z')
    expect(await publico()).toBeNull()
    expect(JSON.stringify(await armarEntrega(base.db, 1, reloj))).not.toContain('No tiene que salir')
    // y se puede borrar: nunca se publicó
    expect((await borrar(c.id)).status).toBe(204)
  })

  it('pasarlo a pausado antes de la fecha también lo saca', async () => {
    const c = await nuevo()
    await guardar(c.id, { texto: 'Secreto.' })
    await estado(c.id, { estado: 'programado', publicarEn: '2026-06-05T10:00' })
    await estado(c.id, { estado: 'pausado' })
    reloj = new Date('2026-06-06T00:00:00Z')
    expect(await publico()).toBeNull()
  })

  it('publicar ya: aparece con el borrador; pausar: desaparece; despejar vuelve', async () => {
    const c = await nuevo()
    await guardar(c.id, { titulo: 'P', texto: 'Hola.' })
    const e = await (await estado(c.id, { estado: 'publicado' })).json()
    expect(e).toMatchObject({ estado: 'publicado', estadoEfectivo: 'publicado', publicarEn: null })
    expect(e.publicado.fecha).toBe(INICIO.toISOString())
    expect(await publico()).toMatchObject({ texto: 'Hola.' })
    await estado(c.id, { estado: 'pausado' })
    expect(await publico()).toBeNull()
    await estado(c.id, { estado: 'publicado' })
    expect((await publico()).texto).toBe('Hola.')
  })

  it('un publicado que se pausa y se vuelve a publicar no pisa el texto publicado con el borrador', async () => {
    const c = await nuevo()
    await guardar(c.id, { texto: 'Publicado.' })
    await estado(c.id, { estado: 'publicado' })
    avanzar(1)
    await guardar(c.id, { texto: 'Borrador a medias.' })
    await estado(c.id, { estado: 'pausado' })
    await estado(c.id, { estado: 'publicado' })
    expect((await publico()).texto).toBe('Publicado.')
  })
})

describe('la API pública no filtra borradores ni marcas', () => {
  it('ni texto de un capítulo que no se puede leer, ni la marca `programada`', async () => {
    const e2 = await entregaPublicada(2, 'borrador')
    const pub = await nuevo()
    const prog = await nuevo()
    const borr = await nuevo()
    const paus = await nuevo()
    const enBorrador = await nuevo(e2)
    await guardar(pub.id, { titulo: 'TIT-PUB', texto: 'TXT-PUB' })
    await estado(pub.id, { estado: 'publicado' })
    await guardar(pub.id, { titulo: 'TIT-PUB-BORR', texto: 'TXT-PUB-BORR' })
    await guardar(prog.id, { titulo: 'TIT-PROG', texto: 'TXT-PROG' })
    await estado(prog.id, { estado: 'programado', publicarEn: '2026-06-05T10:00' })
    await guardar(borr.id, { titulo: 'TIT-BORR', texto: 'TXT-BORR' })
    await guardar(paus.id, { titulo: 'TIT-PAUS', texto: 'TXT-PAUS' })
    await estado(paus.id, { estado: 'pausado' })
    await guardar(enBorrador.id, { titulo: 'TIT-ENT', texto: 'TXT-ENT' })

    const volcado = JSON.stringify([
      await armarPortada(base.db, reloj),
      await armarEntrega(base.db, 1, reloj),
      await armarEntrega(base.db, 2, reloj),
      await armarCapitulo(base.db, 1, 1, reloj),
      await armarCapitulo(base.db, 1, 2, reloj),
      await armarCapitulo(base.db, 1, 3, reloj),
      await armarCapitulo(base.db, 1, 4, reloj),
      await armarCapitulo(base.db, 2, 5, reloj),
    ])
    expect(volcado).toContain('TXT-PUB')
    for (const s of ['TXT-PUB-BORR', 'TIT-PUB-BORR', 'TXT-PROG', 'TIT-PROG', 'TXT-BORR', 'TIT-BORR', 'TXT-PAUS', 'TIT-PAUS', 'TXT-ENT', 'TIT-ENT']) {
      expect(volcado, s).not.toContain(s)
    }
    expect(volcado).not.toContain('programada')
  })
})

describe('borrar', () => {
  it('publicado o programado: 409 (hay que pausarlo)', async () => {
    const a = await nuevo()
    const b = await nuevo()
    await guardar(a.id, { texto: 'a' })
    await estado(a.id, { estado: 'publicado' })
    await estado(b.id, { estado: 'programado', publicarEn: '2026-06-05T10:00' })
    expect((await borrar(a.id)).status).toBe(409)
    expect((await borrar(b.id)).status).toBe(409)
    expect(await base.db.collection('capitulos').countDocuments()).toBe(2)
    // pausado el programado (nunca se publicó) ya se puede
    await estado(b.id, { estado: 'pausado' })
    expect((await borrar(b.id)).status).toBe(204)
  })

  it('pausado sin comentarios: 204 y se van sus versiones, no las de otros', async () => {
    const a = await nuevo()
    const otro = await nuevo()
    await guardar(a.id, { texto: 'uno' })
    await estado(a.id, { estado: 'publicado' })
    await guardar(otro.id, { texto: 'otro' })
    await estado(a.id, { estado: 'pausado' })
    expect(await base.db.collection('versiones').countDocuments({ capitulo: new ObjectId(a.id) })).toBeGreaterThan(0)
    const r = await borrar(a.id)
    expect(r.status).toBe(204)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(await base.db.collection('versiones').countDocuments({ capitulo: new ObjectId(a.id) })).toBe(0)
    expect(await base.db.collection('versiones').countDocuments({ capitulo: new ObjectId(otro.id) })).toBe(1)
    expect((await ver(a.id)).status).toBe(404)
    expect((await ver(otro.id)).status).toBe(200)
  })

  it('con comentarios: 409 y no borra nada', async () => {
    const a = await nuevo()
    await guardar(a.id, { texto: 'uno' })
    await estado(a.id, { estado: 'publicado' })
    await estado(a.id, { estado: 'pausado' })
    await base.db.collection('comentarios').insertOne({
      capitulo: new ObjectId(a.id),
      nombre: 'Lector',
      texto: 'Muy bueno',
      estado: 'aprobado',
      creado: INICIO,
    })
    const r = await borrar(a.id)
    expect(r.status).toBe(409)
    expect((await r.json()).error).toBeTruthy()
    expect(await base.db.collection('capitulos').countDocuments()).toBe(1)
    expect(await base.db.collection('versiones').countDocuments()).toBeGreaterThan(0)
  })

  it('un borrador que nunca salió: 204; inexistente 404', async () => {
    const a = await nuevo()
    expect((await borrar(a.id)).status).toBe(204)
    expect((await borrar(a.id)).status).toBe(404)
    expect((await borrar('basura')).status).toBe(404)
  })
})

describe('CSRF y métodos', () => {
  it('sin Content-Type JSON: 400 y no escribe', async () => {
    const c = await nuevo()
    const o = { tipo: 'text/plain' }
    expect((await crear(entregaId, {}, o)).status).toBe(400)
    expect((await ordenar(entregaId, [c.id], o)).status).toBe(400)
    expect((await guardar(c.id, { texto: 'HACK' }, o)).status).toBe(400)
    expect((await estado(c.id, { estado: 'publicado' }, o)).status).toBe(400)
    expect((await publicarCambios(c.id, {}, o)).status).toBe(400)
    expect(await base.db.collection('capitulos').countDocuments()).toBe(1)
    const panel = await (await ver(c.id)).json()
    expect(panel.borrador.texto).toBe('')
    expect(panel.estado).toBe('borrador')
  })

  it('Origin ajeno: 403 y no escribe, incluido DELETE y restaurar', async () => {
    const c = await nuevo()
    await guardar(c.id, { texto: 'original' })
    const [v] = await (await versiones(c.id)).json()
    const o = { origen: 'https://malo.example' }
    expect((await crear(entregaId, {}, o)).status).toBe(403)
    expect((await ordenar(entregaId, [c.id], o)).status).toBe(403)
    expect((await guardar(c.id, { texto: 'HACK' }, o)).status).toBe(403)
    expect((await estado(c.id, { estado: 'publicado' }, o)).status).toBe(403)
    expect((await publicarCambios(c.id, {}, o)).status).toBe(403)
    expect((await restaurar(c.id, v.id, o)).status).toBe(403)
    expect((await borrar(c.id, o)).status).toBe(403)
    expect(await base.db.collection('capitulos').countDocuments()).toBe(1)
    const panel = await (await ver(c.id)).json()
    expect(panel.borrador.texto).toBe('original')
    expect(panel.estado).toBe('borrador')
    expect(await base.db.collection('versiones').countDocuments()).toBe(1)
  })

  it('cuerpo que no es JSON: 400', async () => {
    const c = await nuevo()
    const req = new Request(`${ORIGEN}/api/panel/capitulos/${c.id}/borrador`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Origin: ORIGEN, Cookie: cookie },
      body: '{no',
    })
    expect((await hBorrador(req, ctx(c.id))).status).toBe(400)
  })

  it('405 con Allow', async () => {
    const c = await nuevo()
    const v = new ObjectId()
    const casos = [
      [hCrear, `/api/panel/entregas/${entregaId}/capitulos`, 'GET', 'POST', ctx(entregaId)],
      [hOrden, `/api/panel/entregas/${entregaId}/orden`, 'POST', 'PUT', ctx(entregaId)],
      [hCap, `/api/panel/capitulos/${c.id}`, 'PUT', 'GET, DELETE', ctx(c.id)],
      [hBorrador, `/api/panel/capitulos/${c.id}/borrador`, 'POST', 'PUT', ctx(c.id)],
      [hBorrador, `/api/panel/capitulos/${c.id}/borrador`, 'GET', 'PUT', ctx(c.id)],
      [hEstado, `/api/panel/capitulos/${c.id}/estado`, 'GET', 'PUT', ctx(c.id)],
      [hPublicar, `/api/panel/capitulos/${c.id}/publicar-cambios`, 'PUT', 'POST', ctx(c.id)],
      [hVersiones, `/api/panel/capitulos/${c.id}/versiones`, 'POST', 'GET', ctx(c.id)],
      [hRestaurar, `/api/panel/capitulos/${c.id}/versiones/${v}/restaurar`, 'GET', 'POST', ctx(c.id, v)],
      [hVersion, `/api/panel/capitulos/${c.id}/versiones/${v}`, 'POST', 'GET', ctx(c.id, v)],
    ]
    for (const [h, ruta, metodo, allow, cx] of casos) {
      const r = await h(new Request(`${ORIGEN}${ruta}`, { method: metodo, headers: { Cookie: cookie } }), cx)
      expect(r.status, `${metodo} ${ruta}`).toBe(405)
      expect(r.headers.get('allow')).toBe(allow)
    }
  })
})
