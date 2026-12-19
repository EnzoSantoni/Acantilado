import { ObjectId } from 'mongodb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { crearHandler as crearPortada, config as configPortada } from '../../netlify/functions/panel-portada.js'
import { crearHandler as crearLugares, config as configLugares } from '../../netlify/functions/panel-lugares.js'
import { crearHandler as crearLugar, config as configLugar } from '../../netlify/functions/panel-lugar.js'
import {
  crearHandler as crearOrden,
  config as configOrden,
} from '../../netlify/functions/panel-lugares-orden.js'
import { armarPortada } from '../../netlify/functions/portada.js'
import { crearSesion } from '../../netlify/lib/sesion.js'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-panel-portada')
const ORIGEN = 'https://acantilado.test'
const AHORA = new Date('2026-06-01T12:00:00Z')

const dep = { obtenerDb: async () => base.db, ahora: () => AHORA }
const hPortada = crearPortada(dep)
const hLugares = crearLugares(dep)
const hLugar = crearLugar(dep)
const hOrden = crearOrden(dep)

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

const verPortada = (o) => hPortada(pedido('/api/panel/portada', 'GET', o))
const guardarPortada = (cuerpo, o) => hPortada(pedido('/api/panel/portada', 'PUT', { cuerpo, ...o }))
const listar = (o) => hLugares(pedido('/api/panel/lugares', 'GET', o))
const agregar = (cuerpo, o) => hLugares(pedido('/api/panel/lugares', 'POST', { cuerpo, ...o }))
const editar = (id, cuerpo, o) =>
  hLugar(pedido(`/api/panel/lugares/${id}`, 'PUT', { cuerpo, ...o }), ctx(id))
const borrar = (id, o) => hLugar(pedido(`/api/panel/lugares/${id}`, 'DELETE', o), ctx(id))
const ordenar = (cuerpo, o) => hOrden(pedido('/api/panel/lugares/orden', 'PUT', { cuerpo, ...o }))

const TEXTOS = {
  lineaSuperior: 'Línea nueva',
  frase: 'Frase nueva',
  concepto: ['Primer párrafo', 'Segundo párrafo'],
  cajaTitulo: 'Caja título',
  cajaParrafo: 'Caja párrafo',
  calleIntro: 'Intro calle',
  calleCierre: 'Cierre calle',
  pie: 'Pie nuevo',
}

async function nuevo(lugar, extra = {}) {
  const r = await agregar({ lugar, fecha: 'Nov 2026', ...extra })
  expect(r.status).toBe(201)
  const l = await r.json()
  return l.find((x) => x.lugar === lugar).id
}
const nombres = async () => (await (await listar()).json()).map((l) => l.lugar)
const cantidad = () => base.db.collection('lugares').countDocuments()

describe('rutas', () => {
  it('config.path de las cuatro funciones; orden es un path fijo propio', () => {
    expect(configPortada.path).toBe('/api/panel/portada')
    expect(configLugares.path).toBe('/api/panel/lugares')
    expect(configLugar.path).toBe('/api/panel/lugares/:id')
    expect(configOrden.path).toBe('/api/panel/lugares/orden')
    expect(configOrden.path).not.toBe(configLugar.path)
    expect(configOrden.path).not.toContain(':')
  })

  it('panel-lugar excluye /api/panel/lugares/orden', () => {
    const ex = [configLugar.excludedPath].flat()
    expect(ex).toContain('/api/panel/lugares/orden')
  })

  it('si "orden" llegara a la función de un lugar: 404 y no toca nada', async () => {
    await nuevo('A')
    const r = await hLugar(pedido('/api/panel/lugares/orden', 'PUT', { cuerpo: { lugar: 'X', fecha: 'Y' } }), ctx('orden'))
    expect(r.status).toBe(404)
    expect(await nombres()).toEqual(['A'])
    expect((await borrar('orden')).status).toBe(404)
    expect(await cantidad()).toBe(1)
  })
})

describe('sin sesión: 401 en todo', () => {
  it('ningún endpoint responde y nada cambia', async () => {
    const id = await nuevo('A')
    const o = { c: null }
    const rs = [
      await verPortada(o),
      await guardarPortada(TEXTOS, o),
      await listar(o),
      await agregar({ lugar: 'B', fecha: 'x' }, o),
      await editar(id, { lugar: 'Z', fecha: 'x' }, o),
      await borrar(id, o),
      await ordenar({ lugares: [id] }, o),
    ]
    for (const r of rs) {
      expect(r.status).toBe(401)
      expect(r.headers.get('cache-control')).toBe('no-store')
    }
    expect(await nombres()).toEqual(['A'])
    expect(await base.db.collection('portada').countDocuments()).toBe(0)
  })

  it('sesión vencida o inventada', async () => {
    const venc = `sesion=${await crearSesion(base.db, new Date('2026-01-01T00:00:00Z'))}`
    for (const c of [venc, 'sesion=inventada']) {
      expect((await verPortada({ c })).status).toBe(401)
      expect((await listar({ c })).status).toBe(401)
      expect((await ordenar({ lugares: [] }, { c })).status).toBe(401)
    }
  })
})

describe('portada: textos', () => {
  it('GET sin nada guardado: campos null', async () => {
    const r = await verPortada()
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const p = await r.json()
    expect(p.lineaSuperior).toBeNull()
    expect(p.concepto).toBeNull()
    expect(p.actualizada).toBeNull()
  })

  it('PUT guarda (upsert), devuelve todo y GET lo ve', async () => {
    const r = await guardarPortada(TEXTOS)
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const p = await r.json()
    expect(p).toMatchObject(TEXTOS)
    expect(p.actualizada).toBe(AHORA.toISOString())
    expect(await (await verPortada()).json()).toMatchObject(TEXTOS)
  })

  it('cambia lo que devuelve armarPortada (GET /api/portada)', async () => {
    await guardarPortada(TEXTOS)
    expect((await armarPortada(base.db, AHORA)).textos).toEqual(TEXTOS)
    await guardarPortada({ ...TEXTOS, frase: 'Otra frase', concepto: ['Uno', 'Dos'] })
    const t = (await armarPortada(base.db, AHORA)).textos
    expect(t.frase).toBe('Otra frase')
    expect(t.concepto).toEqual(['Uno', 'Dos'])
    expect(t.pie).toBe('Pie nuevo')
    expect(await base.db.collection('portada').countDocuments()).toBe(1)
  })

  it('recorta espacios en los bordes', async () => {
    const p = await (await guardarPortada({ ...TEXTOS, frase: '  Con aire  ' })).json()
    expect(p.frase).toBe('Con aire')
  })

  it('falta un campo o está vacío: 400 y no cambia nada', async () => {
    await guardarPortada(TEXTOS)
    for (const campo of Object.keys(TEXTOS)) {
      const sin = { ...TEXTOS }
      delete sin[campo]
      const r = await guardarPortada(sin)
      expect(r.status, campo).toBe(400)
      expect((await r.json()).error).toBeTruthy()
    }
    for (const campo of Object.keys(TEXTOS).filter((c) => c !== 'concepto')) {
      expect((await guardarPortada({ ...TEXTOS, [campo]: '   ' })).status, campo).toBe(400)
      expect((await guardarPortada({ ...TEXTOS, [campo]: 5 })).status, campo).toBe(400)
    }
    expect((await armarPortada(base.db, AHORA)).textos).toEqual(TEXTOS)
  })

  it('PUT en base vacía con datos inválidos no crea el documento', async () => {
    expect((await guardarPortada({ frase: 'sola' })).status).toBe(400)
    expect(await base.db.collection('portada').countDocuments()).toBe(0)
  })

  it('concepto que no son 2 párrafos: 400', async () => {
    await guardarPortada(TEXTOS)
    for (const concepto of [[], ['uno'], ['a', 'b', 'c'], 'texto', null, ['a', ''], ['a', 3]]) {
      expect((await guardarPortada({ ...TEXTOS, concepto })).status).toBe(400)
    }
    expect((await armarPortada(base.db, AHORA)).textos.concepto).toEqual(TEXTOS.concepto)
  })

  it('largos: 300 en textos cortos, 2000 en párrafos', async () => {
    const corto = ['lineaSuperior', 'frase', 'cajaTitulo']
    const largo = ['cajaParrafo', 'calleIntro', 'calleCierre', 'pie']
    for (const c of corto) {
      expect((await guardarPortada({ ...TEXTOS, [c]: 'a'.repeat(301) })).status, c).toBe(400)
      expect((await guardarPortada({ ...TEXTOS, [c]: 'a'.repeat(300) })).status, c).toBe(200)
    }
    for (const c of largo) {
      expect((await guardarPortada({ ...TEXTOS, [c]: 'a'.repeat(2001) })).status, c).toBe(400)
      expect((await guardarPortada({ ...TEXTOS, [c]: 'a'.repeat(2000) })).status, c).toBe(200)
    }
    expect((await guardarPortada({ ...TEXTOS, concepto: ['a'.repeat(2001), 'b'] })).status).toBe(400)
    expect((await guardarPortada({ ...TEXTOS, concepto: ['a'.repeat(2000), 'b'] })).status).toBe(200)
  })
})

describe('lugares', () => {
  it('GET lista vacía', async () => {
    const r = await listar()
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(await r.json()).toEqual([])
  })

  it('POST: 201 con la lista, orden 1..n, id de 24 hex', async () => {
    const r = await agregar({ lugar: 'Palermo', detalle: 'QR', fecha: 'Nov 2026' })
    expect(r.status).toBe(201)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const l = await r.json()
    expect(l).toHaveLength(1)
    expect(l[0]).toMatchObject({ lugar: 'Palermo', detalle: 'QR', fecha: 'Nov 2026', orden: 1 })
    expect(l[0].id).toMatch(/^[0-9a-f]{24}$/)
    const l2 = await (await agregar({ lugar: 'Corrientes', fecha: 'Dic 2026' })).json()
    expect(l2.map((x) => [x.lugar, x.orden])).toEqual([
      ['Palermo', 1],
      ['Corrientes', 2],
    ])
  })

  it('sin detalle (ausente, vacío o espacios) sale con detalle null', async () => {
    await agregar({ lugar: 'A', fecha: 'x' })
    await agregar({ lugar: 'B', detalle: '', fecha: 'x' })
    await agregar({ lugar: 'C', detalle: '   ', fecha: 'x' })
    await agregar({ lugar: 'D', detalle: null, fecha: 'x' })
    const l = await (await listar()).json()
    expect(l.map((x) => x.detalle)).toEqual([null, null, null, null])
    const pub = (await armarPortada(base.db, AHORA)).lugares
    expect(pub).toHaveLength(4)
    for (const x of pub) expect(x.detalle).toBeNull()
    expect(pub[0]).toEqual({ lugar: 'A', detalle: null, fecha: 'x' })
  })

  it('validaciones de POST: 400 y no agrega', async () => {
    const malos = [
      {},
      { lugar: 'A' },
      { fecha: 'x' },
      { lugar: '', fecha: 'x' },
      { lugar: 'A', fecha: '  ' },
      { lugar: 5, fecha: 'x' },
      { lugar: 'A', fecha: 5 },
      { lugar: 'A', fecha: 'x', detalle: 5 },
      { lugar: 'a'.repeat(201), fecha: 'x' },
      { lugar: 'A', fecha: 'a'.repeat(51) },
      { lugar: 'A', fecha: 'x', detalle: 'a'.repeat(301) },
    ]
    for (const m of malos) expect((await agregar(m)).status, JSON.stringify(m).slice(0, 40)).toBe(400)
    expect(await cantidad()).toBe(0)
    expect((await agregar({ lugar: 'a'.repeat(200), fecha: 'b'.repeat(50), detalle: 'c'.repeat(300) })).status).toBe(201)
  })

  it('tope de 100: el 101 da 409 y no agrega', async () => {
    await base.db.collection('lugares').insertMany(
      Array.from({ length: 100 }, (_, i) => ({ lugar: `L${i}`, fecha: 'x', orden: i + 1 })),
    )
    const r = await agregar({ lugar: 'extra', fecha: 'x' })
    expect(r.status).toBe(409)
    expect((await r.json()).error).toBeTruthy()
    expect(await cantidad()).toBe(100)
  })

  it('editar: 200 con la lista; reemplaza lugar, detalle y fecha; no cambia el orden', async () => {
    const a = await nuevo('A', { detalle: 'det' })
    await nuevo('B')
    const r = await editar(a, { lugar: 'A2', fecha: 'Ene 2027' })
    expect(r.status).toBe(200)
    const l = await r.json()
    expect(l.map((x) => x.lugar)).toEqual(['A2', 'B'])
    expect(l[0]).toMatchObject({ id: a, detalle: null, fecha: 'Ene 2027', orden: 1 })
  })

  it('editar con datos inválidos: 400 y no cambia', async () => {
    const a = await nuevo('A')
    expect((await editar(a, { lugar: '', fecha: 'x' })).status).toBe(400)
    expect((await editar(a, { lugar: 'A' })).status).toBe(400)
    expect((await editar(a, { lugar: 'a'.repeat(201), fecha: 'x' })).status).toBe(400)
    expect(await nombres()).toEqual(['A'])
  })

  it('borrar: 200 con la lista sin el lugar', async () => {
    const a = await nuevo('A')
    const b = await nuevo('B')
    const r = await borrar(a)
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect((await r.json()).map((x) => x.id)).toEqual([b])
    expect(await cantidad()).toBe(1)
  })

  it('404: inexistente, inválido u "orden" como id; no toca nada', async () => {
    await nuevo('A')
    for (const id of [new ObjectId(), 'basura', 'orden']) {
      expect((await editar(id, { lugar: 'X', fecha: 'y' })).status, String(id)).toBe(404)
      expect((await borrar(id)).status, String(id)).toBe(404)
    }
    expect(await nombres()).toEqual(['A'])
  })

  it('agregar después de borrar no repite orden', async () => {
    const a = await nuevo('A')
    await nuevo('B')
    await borrar(a)
    const l = await (await agregar({ lugar: 'C', fecha: 'x' })).json()
    const ordenes = l.map((x) => x.orden)
    expect(new Set(ordenes).size).toBe(2)
    expect(l.map((x) => x.lugar)).toEqual(['B', 'C'])
  })
})

describe('ordenar lugares', () => {
  async function tres() {
    return [await nuevo('A'), await nuevo('B'), await nuevo('C')]
  }

  it('reordena, deja orden 1..n y armarPortada respeta ese orden', async () => {
    const [a, b, c] = await tres()
    const r = await ordenar({ lugares: [c, a, b] })
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const l = await r.json()
    expect(l.map((x) => [x.lugar, x.orden])).toEqual([
      ['C', 1],
      ['A', 2],
      ['B', 3],
    ])
    expect(await nombres()).toEqual(['C', 'A', 'B'])
    expect((await armarPortada(base.db, AHORA)).lugares.map((x) => x.lugar)).toEqual(['C', 'A', 'B'])
  })

  it('agregar, editar y borrar se reflejan en armarPortada en orden', async () => {
    const [a, b] = [await nuevo('A', { detalle: 'da' }), await nuevo('B')]
    await editar(b, { lugar: 'B2', detalle: 'db', fecha: 'f' })
    await nuevo('C')
    await borrar(a)
    expect((await armarPortada(base.db, AHORA)).lugares).toEqual([
      { lugar: 'B2', detalle: 'db', fecha: 'f' },
      { lugar: 'C', detalle: null, fecha: 'Nov 2026' },
    ])
  })

  it('ids faltantes, repetidos, ajenos o mal formados: 400 y no cambia el orden', async () => {
    const [a, b, c] = await tres()
    const ajeno = String(new ObjectId())
    const malos = [
      { lugares: [a, b] },
      { lugares: [a, b, c, c] },
      { lugares: [a, a, b] },
      { lugares: [a, b, ajeno] },
      { lugares: [a, b, c, ajeno] },
      { lugares: [] },
      { lugares: [a, b, 'basura'] },
      { lugares: 'abc' },
      { lugares: [a, b, 3] },
      {},
    ]
    for (const m of malos) {
      const r = await ordenar(m)
      expect(r.status, JSON.stringify(m)).toBe(400)
      expect((await r.json()).error).toBeTruthy()
    }
    expect(await nombres()).toEqual(['A', 'B', 'C'])
  })

  it('lista vacía con base vacía: 200', async () => {
    const r = await ordenar({ lugares: [] })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual([])
  })
})

describe('CSRF y métodos', () => {
  it('sin Content-Type JSON: 400 y no escribe', async () => {
    const id = await nuevo('A')
    const o = { tipo: 'text/plain' }
    expect((await guardarPortada(TEXTOS, o)).status).toBe(400)
    expect((await agregar({ lugar: 'B', fecha: 'x' }, o)).status).toBe(400)
    expect((await editar(id, { lugar: 'Z', fecha: 'x' }, o)).status).toBe(400)
    expect((await ordenar({ lugares: [id] }, o)).status).toBe(400)
    expect(await nombres()).toEqual(['A'])
    expect(await base.db.collection('portada').countDocuments()).toBe(0)
  })

  it('Origin ajeno: 403 y no escribe, incluido DELETE', async () => {
    const id = await nuevo('A')
    const o = { origen: 'https://malo.example' }
    expect((await guardarPortada(TEXTOS, o)).status).toBe(403)
    expect((await agregar({ lugar: 'B', fecha: 'x' }, o)).status).toBe(403)
    expect((await editar(id, { lugar: 'Z', fecha: 'x' }, o)).status).toBe(403)
    expect((await ordenar({ lugares: [id] }, o)).status).toBe(403)
    expect((await borrar(id, o)).status).toBe(403)
    expect(await nombres()).toEqual(['A'])
    expect(await base.db.collection('portada').countDocuments()).toBe(0)
  })

  it('cuerpo que no es JSON: 400', async () => {
    const req = new Request(`${ORIGEN}/api/panel/portada`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Origin: ORIGEN, Cookie: cookie },
      body: '{no',
    })
    expect((await hPortada(req)).status).toBe(400)
  })

  it('405 con Allow', async () => {
    const id = await nuevo('A')
    const casos = [
      [hPortada, '/api/panel/portada', 'POST', 'GET, PUT', undefined],
      [hPortada, '/api/panel/portada', 'DELETE', 'GET, PUT', undefined],
      [hLugares, '/api/panel/lugares', 'PUT', 'GET, POST', undefined],
      [hLugares, '/api/panel/lugares', 'DELETE', 'GET, POST', undefined],
      [hLugar, `/api/panel/lugares/${id}`, 'GET', 'PUT, DELETE', ctx(id)],
      [hLugar, `/api/panel/lugares/${id}`, 'POST', 'PUT, DELETE', ctx(id)],
      [hOrden, '/api/panel/lugares/orden', 'GET', 'PUT', undefined],
      [hOrden, '/api/panel/lugares/orden', 'POST', 'PUT', undefined],
      [hOrden, '/api/panel/lugares/orden', 'DELETE', 'PUT', undefined],
    ]
    for (const [h, ruta, metodo, allow, c] of casos) {
      const r = await h(new Request(`${ORIGEN}${ruta}`, { method: metodo, headers: { Cookie: cookie } }), c)
      expect(r.status, `${metodo} ${ruta}`).toBe(405)
      expect(r.headers.get('allow')).toBe(allow)
    }
  })
})
