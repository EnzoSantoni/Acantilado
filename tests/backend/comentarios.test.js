import { ObjectId } from 'mongodb'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { crearHandler as crearPublico, config as configPublico } from '../../netlify/functions/comentarios.js'
import {
  crearHandler as crearLista,
  config as configLista,
} from '../../netlify/functions/panel-comentarios.js'
import {
  crearHandler as crearModerar,
  config as configModerar,
} from '../../netlify/functions/panel-comentario.js'
import { armarCapitulo } from '../../netlify/functions/capitulo.js'
import { armarPortada } from '../../netlify/functions/portada.js'
import { tieneMalasPalabras } from '../../netlify/lib/malas-palabras.js'
import { crearSesion } from '../../netlify/lib/sesion.js'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-comentarios')
const ORIGEN = 'https://acantilado.test'
const AHORA = new Date('2026-06-01T12:00:00Z')
const PASADA = new Date('2026-05-01T00:00:00Z')
const SAL = 'sal-de-prueba'

const MSG_INVALIDO = 'Revisá el nombre y el comentario: no pueden quedar vacíos ni ser tan largos.'
const MSG_PALABRAS = 'Tu comentario tiene palabras que no se publican. Revisalo y probá de nuevo.'
const MSG_MUCHOS = 'Mandaste varios comentarios seguidos. Probá de nuevo en unos minutos.'
const MSG_GENERICO = 'No se pudo mandar. Probá de nuevo en un rato.'

let ahora = AHORA
const dep = { obtenerDb: async () => base.db, ahora: () => ahora }
const publico = crearPublico(dep)
const lista = crearLista(dep)
const moderar = crearModerar(dep)

let cookie
let salOriginal
let cap1
let cap2
let capBorrador

beforeAll(base.iniciar, base.TIMEOUT_INICIO)
afterAll(base.cerrar)
beforeEach(async () => {
  salOriginal = process.env.SAL_LIMITES
  process.env.SAL_LIMITES = SAL
  ahora = AHORA
  await base.limpiar()
  cookie = `sesion=${await crearSesion(base.db, AHORA)}`
  const ent = new ObjectId()
  await base.db.collection('entregas').insertOne({
    _id: ent,
    numero: 1,
    titulo: 'Primera',
    estado: 'publicado',
    publicarEn: null,
    publicado: PASADA,
  })
  const mk = async (numero, estado) => {
    const _id = new ObjectId()
    await base.db.collection('capitulos').insertOne({
      _id,
      entrega: ent,
      numero,
      estado,
      publicarEn: null,
      publicado: estado === 'publicado' ? { titulo: `T${numero}`, texto: 'Texto.' } : null,
      borrador: { titulo: `T${numero}`, texto: 'Texto.', actualizado: PASADA },
    })
    return String(_id)
  }
  cap1 = await mk(1, 'publicado')
  cap2 = await mk(2, 'publicado')
  capBorrador = await mk(3, 'borrador')
})
afterEach(() => {
  if (salOriginal === undefined) delete process.env.SAL_LIMITES
  else process.env.SAL_LIMITES = salOriginal
})

function pedido(ruta, metodo, { cuerpo, c, origen = ORIGEN, tipo = 'application/json' } = {}) {
  const headers = {}
  if (tipo && metodo !== 'GET') headers['Content-Type'] = tipo
  if (origen) headers.Origin = origen
  if (c) headers.Cookie = c
  return new Request(`${ORIGEN}${ruta}`, {
    method: metodo,
    headers,
    body: cuerpo === undefined ? undefined : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
  })
}

const valido = (extra = {}) => ({ capitulo: cap1, nombre: 'Lucía', texto: 'Me gustó mucho.', sitio: '', ...extra })
const mandar = (cuerpo, { ip = '1.1.1.1', ...o } = {}) =>
  publico(pedido('/api/comentarios', 'POST', { cuerpo, ...o }), { ip })
const listar = (estado, o = {}) =>
  lista(pedido(`/api/panel/comentarios${estado ? `?estado=${estado}` : ''}`, 'GET', { c: cookie, ...o }))
const cambiar = (id, cuerpo, o = {}) =>
  moderar(pedido(`/api/panel/comentarios/${id}`, 'PUT', { cuerpo, c: cookie, ...o }), {
    params: { id: String(id) },
  })
const cuantos = () => base.db.collection('comentarios').countDocuments({})

async function insertar(extra) {
  const r = await base.db.collection('comentarios').insertOne({
    capitulo: new ObjectId(cap1),
    nombre: 'N',
    texto: 'T',
    estado: 'pendiente',
    destacado: false,
    creado: AHORA,
    ...extra,
  })
  return String(r.insertedId)
}

describe('rutas', () => {
  it('paths', () => {
    expect(configPublico.path).toBe('/api/comentarios')
    expect(configLista.path).toBe('/api/panel/comentarios')
    expect(configModerar.path).toBe('/api/panel/comentarios/:id')
  })
})

describe('malas palabras (filtro)', () => {
  it.each(['PUTA', 'Pelotudo', 'putaaaa', 'p.u.t.a'.replace(/\./g, ''), 'hijo de puta', 'FORRO', 'cabrón', 'Maricón'])(
    'frena %s',
    (t) => expect(tieneMalasPalabras(t)).toBe(true),
  )
  it.each(['computadora', 'concha de mar', 'disputa', 'reputación', 'Hola, qué lindo capítulo', ''])(
    'no frena %s',
    (t) => expect(tieneMalasPalabras(t)).toBe(false),
  )
})

describe('POST /api/comentarios', () => {
  it('nace pendiente, no destacado, y responde 202', async () => {
    const r = await mandar(valido())
    expect(r.status).toBe(202)
    expect(await r.json()).toEqual({ estado: 'pendiente' })
    expect(r.headers.get('cache-control')).toBe('no-store')
    const d = await base.db.collection('comentarios').findOne({})
    expect(d).toMatchObject({ nombre: 'Lucía', texto: 'Me gustó mucho.', estado: 'pendiente', destacado: false })
    expect(String(d.capitulo)).toBe(cap1)
  })

  it('pendiente: no se ve en armarCapitulo ni en armarPortada hasta aprobarlo; aprobado sale en su capítulo', async () => {
    await mandar(valido())
    await mandar(valido({ capitulo: cap2, nombre: 'Otro', texto: 'Del dos.' }), { ip: '2.2.2.2' })
    expect((await armarCapitulo(base.db, 1, 1, AHORA)).comentarios).toEqual([])
    expect((await armarPortada(base.db, AHORA)).destacados).toEqual([])

    const id = String((await base.db.collection('comentarios').findOne({ nombre: 'Lucía' }))._id)
    expect((await cambiar(id, { estado: 'aprobado' })).status).toBe(200)

    const c1 = await armarCapitulo(base.db, 1, 1, AHORA)
    expect(c1.comentarios.map((k) => [k.nombre, k.texto])).toEqual([['Lucía', 'Me gustó mucho.']])
    expect((await armarCapitulo(base.db, 1, 2, AHORA)).comentarios).toEqual([])
    expect((await armarPortada(base.db, AHORA)).destacados).toEqual([])
  })

  it('destacado sale en la portada, como mucho 6, los más recientes primero', async () => {
    for (let i = 1; i <= 8; i++) {
      await insertar({
        nombre: `N${i}`,
        estado: 'aprobado',
        destacado: true,
        creado: new Date(PASADA.getTime() + i * 1000),
      })
    }
    await insertar({ nombre: 'Aprobado sin destacar', estado: 'aprobado' })
    const { destacados } = await armarPortada(base.db, AHORA)
    expect(destacados).toHaveLength(6)
    expect(destacados.map((d) => d.nombre)).toEqual(['N8', 'N7', 'N6', 'N5', 'N4', 'N3'])
    expect(destacados[0].capitulo).toEqual({ numero: 1, entrega: 1, primero: true })
  })

  it('campo trampa lleno: 202 y no guarda', async () => {
    const r = await mandar(valido({ sitio: 'http://spam' }))
    expect(r.status).toBe(202)
    expect(await cuantos()).toBe(0)
    expect(await base.db.collection('limites').countDocuments({})).toBe(0)
  })

  it.each([
    ['PUTA', 'texto'],
    ['pelotudo', 'texto'],
    ['putaaaa', 'texto'],
    ['Eres un FORRO total', 'texto'],
    ['pelótudo', 'texto'],
    ['PUTA', 'nombre'],
    ['Cabrón', 'nombre'],
  ])('malas palabras (%s en %s): 400 con el mensaje', async (palabra, campo) => {
    const r = await mandar(valido({ [campo]: palabra }))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ error: MSG_PALABRAS })
    expect(await cuantos()).toBe(0)
  })

  it.each(['computadora', 'concha de mar', 'disputa'])('no frena "%s"', async (t) => {
    const r = await mandar(valido({ texto: `Qué linda ${t}` }), { ip: `7.7.7.${t.length}` })
    expect(r.status).toBe(202)
    expect(await cuantos()).toBe(1)
  })

  it('largos: 400 con el mensaje de datos inválidos', async () => {
    const casos = [
      { nombre: '' },
      { nombre: '   ' },
      { nombre: 'a'.repeat(61) },
      { texto: '' },
      { texto: ' \n ' },
      { texto: 'a'.repeat(2001) },
      { nombre: 5 },
      { texto: null },
      { capitulo: undefined },
      { capitulo: 'no-es-id' },
    ]
    for (const [i, extra] of casos.entries()) {
      const r = await mandar(valido(extra), { ip: `3.3.3.${i}` })
      expect(r.status, JSON.stringify(extra)).toBe(400)
      expect((await r.json()).error).toBe(MSG_INVALIDO)
    }
    expect(await cuantos()).toBe(0)
    // los inválidos no gastan cupo
    expect(await base.db.collection('limites').countDocuments({})).toBe(0)
  })

  it('largos límite válidos (60 y 2000; emoji cuenta 1)', async () => {
    expect((await mandar(valido({ nombre: 'a'.repeat(60), texto: 'b'.repeat(2000) }), { ip: '4.4.4.1' })).status).toBe(202)
    expect((await mandar(valido({ nombre: '😀'.repeat(60), texto: '😀'.repeat(2000) }), { ip: '4.4.4.2' })).status).toBe(202)
    expect((await mandar(valido({ nombre: '😀'.repeat(61) }), { ip: '4.4.4.3' })).status).toBe(400)
    expect(await cuantos()).toBe(2)
  })

  it('recorta espacios de los bordes', async () => {
    await mandar(valido({ nombre: '  Ana  ', texto: '\n hola \n' }))
    expect(await base.db.collection('comentarios').findOne({})).toMatchObject({ nombre: 'Ana', texto: 'hola' })
  })

  it('capítulo no legible o inexistente: 400 genérico', async () => {
    for (const [i, capitulo] of [capBorrador, String(new ObjectId())].entries()) {
      const r = await mandar(valido({ capitulo }), { ip: `5.5.5.${i}` })
      expect(r.status).toBe(400)
      expect((await r.json()).error).toBe(MSG_GENERICO)
    }
    await base.db.collection('entregas').updateOne({}, { $set: { estado: 'borrador' } })
    expect((await mandar(valido(), { ip: '5.5.5.9' })).status).toBe(400)
    expect(await cuantos()).toBe(0)
  })

  it('límite de 3 cada 10 minutos por IP: el cuarto 429, otra IP pasa, y vuelve a los 10 minutos', async () => {
    for (let i = 0; i < 3; i++) expect((await mandar(valido())).status).toBe(202)
    const r = await mandar(valido())
    expect(r.status).toBe(429)
    expect((await r.json()).error).toBe(MSG_MUCHOS)
    expect((await mandar(valido(), { ip: '8.8.8.8' })).status).toBe(202)
    expect(await cuantos()).toBe(4)
    ahora = new Date(AHORA.getTime() + 10 * 60 * 1000 + 1000)
    expect((await mandar(valido())).status).toBe(202)
  })

  it('solo los válidos gastan cupo', async () => {
    for (let i = 0; i < 5; i++) await mandar(valido({ nombre: '' }))
    await mandar(valido({ texto: 'puta' }))
    for (let i = 0; i < 3; i++) expect((await mandar(valido())).status).toBe(202)
    expect((await mandar(valido())).status).toBe(429)
  })

  it('50 pendientes en un capítulo: 429; otro capítulo sigue andando', async () => {
    await base.db.collection('comentarios').insertMany(
      Array.from({ length: 50 }, () => ({
        capitulo: new ObjectId(cap1),
        nombre: 'x',
        texto: 'y',
        estado: 'pendiente',
        destacado: false,
        creado: AHORA,
      })),
    )
    const r = await mandar(valido())
    expect(r.status).toBe(429)
    expect((await r.json()).error).toBe(MSG_MUCHOS)
    expect((await mandar(valido({ capitulo: cap2 }))).status).toBe(202)
  })

  it('50 pendientes: los aprobados no cuentan', async () => {
    await base.db.collection('comentarios').insertMany(
      Array.from({ length: 50 }, () => ({
        capitulo: new ObjectId(cap1),
        nombre: 'x',
        texto: 'y',
        estado: 'aprobado',
        destacado: false,
        creado: AHORA,
      })),
    )
    expect((await mandar(valido())).status).toBe(202)
  })

  it('no guarda ninguna IP en ninguna colección', async () => {
    const ip = '203.0.113.77'
    await mandar(valido(), { ip })
    await mandar(valido({ sitio: 'x' }), { ip })
    const colecciones = await base.db.listCollections().toArray()
    for (const { name } of colecciones) {
      const docs = await base.db.collection(name).find({}).toArray()
      expect(JSON.stringify(docs), name).not.toContain(ip)
    }
    expect(await base.db.collection('limites').countDocuments({})).toBe(1)
  })

  it('se guarda tal cual (sin HTML transformado) y la API pública lo devuelve como texto', async () => {
    const texto = '<script>alert(1)</script> & <b>negrita</b> **md**\nsegunda línea'
    const nombre = '<i>Ana</i> & "Co"'
    expect((await mandar(valido({ nombre, texto }))).status).toBe(202)
    const d = await base.db.collection('comentarios').findOne({})
    expect(d.texto).toBe(texto)
    expect(d.nombre).toBe(nombre)
    await base.db.collection('comentarios').updateOne({}, { $set: { estado: 'aprobado' } })
    const c = await armarCapitulo(base.db, 1, 1, AHORA)
    expect(c.comentarios[0]).toMatchObject({ nombre, texto })
  })

  it('validaciones de pedido: método, tipo, origen, JSON', async () => {
    const get = await publico(pedido('/api/comentarios', 'GET'), { ip: '1.1.1.1' })
    expect(get.status).toBe(405)
    expect(get.headers.get('allow')).toBe('POST')
    expect((await mandar(valido(), { tipo: 'text/plain' })).status).toBe(400)
    expect((await mandar(valido(), { origen: 'https://malo.test' })).status).toBe(403)
    expect((await mandar('{no json')).status).toBe(400)
    expect((await mandar('[]')).status).toBe(400)
    expect(await cuantos()).toBe(0)
  })

  it('sin SAL_LIMITES: 500 genérico sin detalles', async () => {
    delete process.env.SAL_LIMITES
    const r = await mandar(valido())
    expect(r.status).toBe(500)
    expect(JSON.stringify(await r.json())).not.toMatch(/SAL_LIMITES/)
  })
})

describe('moderación: sin sesión', () => {
  it('GET y PUT dan 401', async () => {
    const id = await insertar()
    expect((await listar('pendiente', { c: null })).status).toBe(401)
    expect((await cambiar(id, { estado: 'aprobado' }, { c: null })).status).toBe(401)
    expect((await cambiar(id, { estado: 'aprobado' }, { c: 'sesion=falsa' })).status).toBe(401)
    expect((await base.db.collection('comentarios').findOne({})).estado).toBe('pendiente')
  })
})

describe('GET /api/panel/comentarios', () => {
  it('por defecto pendientes, del más viejo al más nuevo, con el capítulo', async () => {
    const t = (m) => new Date(PASADA.getTime() + m * 60000)
    await insertar({ nombre: 'B', creado: t(2) })
    await insertar({ nombre: 'A', creado: t(1) })
    await insertar({ nombre: 'C', creado: t(3) })
    await insertar({ nombre: 'Aprob', estado: 'aprobado', creado: t(4) })
    const r = await listar()
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const l = await r.json()
    expect(l.map((c) => c.nombre)).toEqual(['A', 'B', 'C'])
    expect(l[0]).toMatchObject({
      texto: 'T',
      estado: 'pendiente',
      destacado: false,
      creado: t(1).toISOString(),
      capitulo: { numero: 1, entrega: 1 },
    })
    expect(typeof l[0].id).toBe('string')
    expect(l[0].ip).toBeUndefined()
  })

  it('aprobados y rechazados, del más nuevo al más viejo', async () => {
    const t = (m) => new Date(PASADA.getTime() + m * 60000)
    await insertar({ nombre: 'a1', estado: 'aprobado', creado: t(1) })
    await insertar({ nombre: 'a2', estado: 'aprobado', creado: t(2) })
    await insertar({ nombre: 'r1', estado: 'rechazado', creado: t(1) })
    await insertar({ nombre: 'r2', estado: 'rechazado', creado: t(2) })
    expect((await (await listar('aprobado')).json()).map((c) => c.nombre)).toEqual(['a2', 'a1'])
    expect((await (await listar('rechazado')).json()).map((c) => c.nombre)).toEqual(['r2', 'r1'])
  })

  it('X-Pendientes trae el total de pendientes, sea cual sea la lista', async () => {
    await insertar()
    await insertar()
    await insertar({ estado: 'aprobado' })
    for (const e of [undefined, 'pendiente', 'aprobado', 'rechazado']) {
      expect((await listar(e)).headers.get('x-pendientes')).toBe('2')
    }
  })

  it('sin comentarios: lista vacía y X-Pendientes 0', async () => {
    const r = await listar()
    expect(await r.json()).toEqual([])
    expect(r.headers.get('x-pendientes')).toBe('0')
  })

  it('estado inválido: 400; método no permitido: 405', async () => {
    expect((await listar('otro')).status).toBe(400)
    const r = await lista(pedido('/api/panel/comentarios', 'POST', { cuerpo: {}, c: cookie }))
    expect(r.status).toBe(405)
  })
})

describe('PUT /api/panel/comentarios/:id', () => {
  it('aprobar y rechazar', async () => {
    const id = await insertar()
    let r = await cambiar(id, { estado: 'aprobado' })
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(await r.json()).toMatchObject({ id, estado: 'aprobado', destacado: false, capitulo: { numero: 1, entrega: 1 } })
    r = await cambiar(id, { estado: 'rechazado' })
    expect((await r.json()).estado).toBe('rechazado')
    r = await cambiar(id, { estado: 'aprobado' })
    expect((await r.json()).estado).toBe('aprobado')
    expect((await base.db.collection('comentarios').findOne({})).estado).toBe('aprobado')
  })

  it('destacar solo aprobados (400 si no)', async () => {
    const id = await insertar()
    expect((await cambiar(id, { destacado: true })).status).toBe(400)
    expect((await cambiar(id, { estado: 'rechazado', destacado: true })).status).toBe(400)
    expect((await base.db.collection('comentarios').findOne({})).destacado).toBe(false)
    expect((await (await cambiar(id, { estado: 'aprobado', destacado: true })).json())).toMatchObject({
      estado: 'aprobado',
      destacado: true,
    })
    expect((await armarPortada(base.db, AHORA)).destacados).toHaveLength(1)
    const sacar = await cambiar(id, { destacado: false })
    expect((await sacar.json()).destacado).toBe(false)
    expect((await armarPortada(base.db, AHORA)).destacados).toHaveLength(0)
  })

  it('pasar a rechazado o pendiente saca el destacado', async () => {
    const a = await insertar({ estado: 'aprobado', destacado: true })
    const b = await insertar({ estado: 'aprobado', destacado: true })
    expect((await (await cambiar(a, { estado: 'rechazado' })).json())).toMatchObject({ estado: 'rechazado', destacado: false })
    expect((await (await cambiar(b, { estado: 'pendiente' })).json())).toMatchObject({ estado: 'pendiente', destacado: false })
    expect((await armarPortada(base.db, AHORA)).destacados).toEqual([])
  })

  it('cambiar solo el estado de un aprobado destacado a aprobado conserva el destacado', async () => {
    const a = await insertar({ estado: 'aprobado', destacado: true })
    expect((await (await cambiar(a, { estado: 'aprobado' })).json()).destacado).toBe(true)
  })

  it('cuerpo inválido: 400', async () => {
    const id = await insertar()
    expect((await cambiar(id, {})).status).toBe(400)
    expect((await cambiar(id, { estado: 'borrado' })).status).toBe(400)
    expect((await cambiar(id, { destacado: 'si' })).status).toBe(400)
    expect((await cambiar(id, '{no json')).status).toBe(400)
  })

  it('id inválido o inexistente: 404', async () => {
    expect((await cambiar('no-es-id', { estado: 'aprobado' })).status).toBe(404)
    expect((await cambiar(String(new ObjectId()), { estado: 'aprobado' })).status).toBe(404)
  })

  it('CSRF y método', async () => {
    const id = await insertar()
    expect((await cambiar(id, { estado: 'aprobado' }, { origen: 'https://malo.test' })).status).toBe(403)
    expect((await cambiar(id, { estado: 'aprobado' }, { tipo: 'text/plain' })).status).toBe(400)
    expect((await base.db.collection('comentarios').findOne({})).estado).toBe('pendiente')
    const r = await moderar(pedido(`/api/panel/comentarios/${id}`, 'DELETE', { c: cookie }), { params: { id } })
    expect(r.status).toBe(405)
    expect(r.headers.get('allow')).toBe('PUT')
  })
})
