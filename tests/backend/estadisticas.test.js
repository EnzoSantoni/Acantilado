import { ObjectId } from 'mongodb'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { crearHandler as crearAviso, config as configAviso } from '../../netlify/functions/estadisticas.js'
import { crearHandler as crearLike, config as configLike } from '../../netlify/functions/likes.js'
import {
  crearHandler as crearPanel,
  config as configPanel,
} from '../../netlify/functions/panel-estadisticas.js'
import { crearHandler as crearPanelEntrega } from '../../netlify/functions/panel-entrega.js'
import { crearHandler as crearPanelCapitulo } from '../../netlify/functions/panel-capitulo.js'
import { armarCapitulo } from '../../netlify/functions/capitulo.js'
import { armarEntrega } from '../../netlify/functions/entrega.js'
import { armarPortada } from '../../netlify/functions/portada.js'
import { crearSesion } from '../../netlify/lib/sesion.js'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-estadisticas')
const ORIGEN = 'https://acantilado.test'
const AHORA = new Date('2026-06-01T12:00:00Z')
const PASADA = new Date('2026-05-01T00:00:00Z')
const SAL = 'sal-de-prueba'

let ahora = AHORA
const dep = { obtenerDb: async () => base.db, ahora: () => ahora }
const aviso = crearAviso(dep)
const like = crearLike(dep)
const panel = crearPanel(dep)
const panelEntrega = crearPanelEntrega(dep)
const panelCapitulo = crearPanelCapitulo(dep)

let cookie
let salOriginal
let ent
let cap1
let cap2
let capBorrador
let capOculto // capítulo de una entrega en borrador

beforeAll(base.iniciar, base.TIMEOUT_INICIO)
afterAll(base.cerrar)
beforeEach(async () => {
  salOriginal = process.env.SAL_LIMITES
  process.env.SAL_LIMITES = SAL
  ahora = AHORA
  await base.limpiar()
  cookie = `sesion=${await crearSesion(base.db, AHORA)}`
  ent = new ObjectId()
  await base.db.collection('entregas').insertOne({
    _id: ent,
    numero: 1,
    titulo: 'Primera',
    estado: 'publicado',
    publicarEn: null,
    publicado: PASADA,
  })
  const mk = async (entrega, numero, estado) => {
    const _id = new ObjectId()
    await base.db.collection('capitulos').insertOne({
      _id,
      entrega,
      numero,
      estado,
      publicarEn: null,
      publicado: estado === 'publicado' ? { titulo: `T${numero}`, texto: 'Texto.' } : null,
      borrador: { titulo: `T${numero}`, texto: 'Texto.', actualizado: PASADA },
    })
    return String(_id)
  }
  cap1 = await mk(ent, 1, 'publicado')
  cap2 = await mk(ent, 2, 'publicado')
  capBorrador = await mk(ent, 3, 'borrador')
  const ent2 = new ObjectId()
  await base.db.collection('entregas').insertOne({
    _id: ent2,
    numero: 2,
    titulo: 'Segunda',
    estado: 'borrador',
    publicarEn: null,
    publicado: null,
  })
  capOculto = await mk(ent2, 4, 'borrador')
})
afterEach(() => {
  if (salOriginal === undefined) delete process.env.SAL_LIMITES
  else process.env.SAL_LIMITES = salOriginal
})

function pedido(ruta, metodo, { cuerpo, c, origen = ORIGEN, tipo = 'application/json' } = {}) {
  const headers = {}
  if (tipo && metodo !== 'GET' && metodo !== 'DELETE') headers['Content-Type'] = tipo
  if (origen) headers.Origin = origen
  if (c) headers.Cookie = c
  return new Request(`${ORIGEN}${ruta}`, {
    method: metodo,
    headers,
    body: cuerpo === undefined ? undefined : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
  })
}

const avisar = (cuerpo, { ip = '1.1.1.1', ...o } = {}) =>
  aviso(pedido('/api/estadisticas', 'POST', { cuerpo, ...o }), { ip })
const marcar = (cap, cuerpo, { ip = '1.1.1.1', ...o } = {}) =>
  like(pedido(`/api/likes/${cap}`, 'PUT', { cuerpo, ...o }), { ip, params: { capitulo: String(cap) } })
const verPanel = (o = {}) => panel(pedido('/api/panel/estadisticas', 'GET', { c: cookie, ...o }))
const verEntrega = (id, o = {}) =>
  panelEntrega(pedido(`/api/panel/entregas/${id}`, 'GET', { c: cookie, ...o }), { params: { id: String(id) } })
const stats = () => base.db.collection('estadisticas').find({}).toArray()
const totalLikes = async (cap) =>
  (await base.db.collection('likes').findOne({ _id: new ObjectId(cap) }))?.total ?? 0

describe('rutas', () => {
  it('paths', () => {
    expect(configAviso.path).toBe('/api/estadisticas')
    expect(configLike.path).toBe('/api/likes/:capitulo')
    expect(configPanel.path).toBe('/api/panel/estadisticas')
  })
})

describe('POST /api/estadisticas', () => {
  it('visita a la portada suma en {portada, día} y responde 204 sin cuerpo, no-store', async () => {
    const r = await avisar({ tipo: 'visita', destino: 'portada' })
    expect(r.status).toBe(204)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(await r.text()).toBe('')
    await avisar({ tipo: 'visita', destino: 'portada' })
    const docs = await stats()
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ destino: 'portada', dia: '2026-06-01', visitas: 2 })
  })

  it('visita, lectura y avance de un capítulo suman en sus contadores', async () => {
    expect((await avisar({ tipo: 'visita', destino: cap1 })).status).toBe(204)
    await avisar({ tipo: 'lectura', destino: cap1 })
    await avisar({ tipo: 'lectura', destino: cap1 })
    for (const p of [25, 50, 75, 100]) await avisar({ tipo: 'avance', destino: cap1, porcentaje: p })
    await avisar({ tipo: 'avance', destino: cap1, porcentaje: 25 })
    const docs = await stats()
    expect(docs).toHaveLength(1)
    expect(String(docs[0].destino)).toBe(cap1)
    expect(docs[0]).toMatchObject({
      visitas: 1,
      lecturas: 2,
      avance25: 2,
      avance50: 1,
      avance75: 1,
      avance100: 1,
    })
  })

  it('el día es el de Argentina: 02:00 UTC cuenta para el día anterior; 04:00 UTC ya es el nuevo', async () => {
    ahora = new Date('2026-06-02T02:00:00Z')
    await avisar({ tipo: 'visita', destino: cap1 })
    ahora = new Date('2026-06-02T04:00:00Z')
    await avisar({ tipo: 'visita', destino: cap1 })
    const dias = (await stats()).map((d) => d.dia).sort()
    expect(dias).toEqual(['2026-06-01', '2026-06-02'])
  })

  it('suma por destino por separado', async () => {
    await avisar({ tipo: 'visita', destino: cap1 })
    await avisar({ tipo: 'visita', destino: cap2 })
    await avisar({ tipo: 'visita', destino: 'portada' })
    expect(await stats()).toHaveLength(3)
  })

  it.each([
    ['sin tipo', { destino: 'portada' }],
    ['tipo desconocido', { tipo: 'clic', destino: 'portada' }],
    ['sin destino', { tipo: 'visita' }],
    ['destino que no es id', { tipo: 'visita', destino: 'no-es-id' }],
    ['lectura a la portada', { tipo: 'lectura', destino: 'portada' }],
    ['avance a la portada', { tipo: 'avance', destino: 'portada', porcentaje: 25 }],
    ['avance sin porcentaje', { tipo: 'avance', destino: 'CAP1' }],
    ['avance con porcentaje 10', { tipo: 'avance', destino: 'CAP1', porcentaje: 10 }],
    ['porcentaje como texto', { tipo: 'avance', destino: 'CAP1', porcentaje: '25' }],
    ['destino numérico', { tipo: 'visita', destino: 5 }],
  ])('formato inválido (%s): 400 y no suma', async (_n, cuerpo) => {
    const c = JSON.parse(JSON.stringify(cuerpo).replace('CAP1', cap1))
    const r = await avisar(c)
    expect(r.status).toBe(400)
    expect(await stats()).toHaveLength(0)
  })

  it('capítulo que no se puede leer (borrador, entrega en borrador, inexistente): 204 sin sumar', async () => {
    for (const destino of [capBorrador, capOculto, String(new ObjectId())]) {
      const r = await avisar({ tipo: 'visita', destino })
      expect(r.status).toBe(204)
    }
    expect(await stats()).toHaveLength(0)
  })

  it('el cuerpo con campos extra responde 204 y no los guarda', async () => {
    await avisar({ tipo: 'visita', destino: cap1, lector: 'abc-123', id: 'xyz', ip: '9.9.9.9' })
    const [d] = await stats()
    expect(Object.keys(d).sort()).toEqual(
      ['_id', 'avance100', 'avance25', 'avance50', 'avance75', 'destino', 'dia', 'lecturas', 'visitas'].sort(),
    )
    expect(JSON.stringify(d)).not.toMatch(/abc-123|xyz|9\.9\.9\.9/)
  })

  it('pedidos: 405, tipo, origen, JSON roto', async () => {
    const get = await aviso(pedido('/api/estadisticas', 'GET'), { ip: '1.1.1.1' })
    expect(get.status).toBe(405)
    expect(get.headers.get('allow')).toBe('POST')
    expect((await avisar({ tipo: 'visita', destino: 'portada' }, { tipo: 'text/plain' })).status).toBe(400)
    expect((await avisar({ tipo: 'visita', destino: 'portada' }, { origen: 'https://malo.test' })).status).toBe(403)
    expect((await avisar('{no json')).status).toBe(400)
    expect((await avisar('[]')).status).toBe(400)
    expect(await stats()).toHaveLength(0)
  })
})

describe('límite de avisos', () => {
  it('pasado el máximo (120), responde 204 sin sumar; otra IP suma', async () => {
    for (let i = 0; i < 120; i++) {
      expect((await avisar({ tipo: 'visita', destino: 'portada' })).status).toBe(204)
    }
    const r = await avisar({ tipo: 'visita', destino: 'portada' })
    expect(r.status).toBe(204)
    expect((await stats())[0].visitas).toBe(120)
    // Los likes comparten el límite.
    expect((await marcar(cap1, { marcado: true })).status).toBe(204)
    expect(await totalLikes(cap1)).toBe(0)
    // Otra IP.
    await avisar({ tipo: 'visita', destino: 'portada' }, { ip: '2.2.2.2' })
    expect((await stats())[0].visitas).toBe(121)
    // Pasada la ventana, vuelve a sumar.
    ahora = new Date(AHORA.getTime() + 11 * 60 * 1000)
    await avisar({ tipo: 'visita', destino: 'portada' })
    expect((await stats())[0].visitas).toBe(122)
  }, 60000)

  it('no se guarda ninguna IP ni nada que identifique en ninguna colección', async () => {
    await avisar({ tipo: 'visita', destino: cap1, lector: 'abc-123' }, { ip: '203.0.113.77' })
    await marcar(cap1, { marcado: true, lector: 'abc-123' }, { ip: '203.0.113.77' })
    const vuelco = []
    for (const { name } of await base.db.listCollections().toArray()) {
      vuelco.push(JSON.stringify(await base.db.collection(name).find({}).toArray()))
    }
    const todo = vuelco.join('\n')
    expect(todo).not.toContain('203.0.113.77')
    expect(todo).not.toContain('abc-123')
    // Lo único que deja el límite es un hash con fecha.
    const lim = await base.db.collection('limites').find({}).toArray()
    expect(lim.length).toBeGreaterThan(0)
    for (const l of lim) expect(Object.keys(l).sort()).toEqual(['_id', 'clave', 'creado'])
    expect((await base.db.collection('likes').findOne({})).total).toBe(1)
    expect(Object.keys(await base.db.collection('likes').findOne({})).sort()).toEqual(['_id', 'total'])
  })
})

describe('PUT /api/likes/:capitulo', () => {
  it('marcar suma, desmarcar resta, nunca baja de cero', async () => {
    const r = await marcar(cap1, { marcado: true })
    expect(r.status).toBe(204)
    expect(r.headers.get('cache-control')).toBe('no-store')
    await marcar(cap1, { marcado: true }, { ip: '2.2.2.2' })
    expect(await totalLikes(cap1)).toBe(2)
    await marcar(cap1, { marcado: false })
    expect(await totalLikes(cap1)).toBe(1)
    await marcar(cap1, { marcado: false })
    await marcar(cap1, { marcado: false })
    await marcar(cap1, { marcado: false })
    expect(await totalLikes(cap1)).toBe(0)
    expect(await totalLikes(cap2)).toBe(0)
  })

  it('desmarcar sin likes previos: 204 y queda en cero', async () => {
    expect((await marcar(cap2, { marcado: false })).status).toBe(204)
    expect(await totalLikes(cap2)).toBe(0)
  })

  it('204 sin tocar nada: id inválido, capítulo inexistente, borrador, entrega en borrador', async () => {
    for (const cap of ['no-es-id', String(new ObjectId()), capBorrador, capOculto]) {
      for (const marcado of [true, false]) {
        expect((await marcar(cap, { marcado }, { ip: '9.9.9.9' })).status, cap).toBe(204)
      }
    }
    expect(await base.db.collection('likes').countDocuments({})).toBe(0)
  })

  it('400: marcado ausente o que no es booleano', async () => {
    expect((await marcar(cap1, {})).status).toBe(400)
    expect((await marcar(cap1, { marcado: 'si' })).status).toBe(400)
    expect((await marcar(cap1, { marcado: 1 })).status).toBe(400)
  })

  it('pedidos: 405, tipo, origen, JSON roto', async () => {
    const get = await like(pedido(`/api/likes/${cap1}`, 'GET'), { ip: '1.1.1.1', params: { capitulo: cap1 } })
    expect(get.status).toBe(405)
    expect(get.headers.get('allow')).toBe('PUT')
    expect((await marcar(cap1, { marcado: true }, { tipo: 'text/plain' })).status).toBe(400)
    expect((await marcar(cap1, { marcado: true }, { origen: 'https://malo.test' })).status).toBe(403)
    expect((await marcar(cap1, '{no json')).status).toBe(400)
    expect(await totalLikes(cap1)).toBe(0)
  })
})

describe('GET /api/panel/estadisticas', () => {
  it('401 sin sesión o con sesión falsa', async () => {
    expect((await verPanel({ c: null })).status).toBe(401)
    expect((await verPanel({ c: 'sesion=falsa' })).status).toBe(401)
  })

  it('405 con otro método, no-store', async () => {
    const r = await panel(pedido('/api/panel/estadisticas', 'POST', { cuerpo: {}, c: cookie }))
    expect(r.status).toBe(405)
    const ok = await verPanel()
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('no-store')
  })

  it('sin datos: todo en cero y todos los capítulos listados en orden', async () => {
    const j = await (await verPanel()).json()
    expect(j.totales).toMatchObject({ visitas: 0, visitasPortada: 0, visitasCapitulos: 0, lecturas: 0, likes: 0 })
    expect(j.capitulos.map((c) => c.numero)).toEqual([1, 2, 3, 4])
    for (const c of j.capitulos) {
      expect(c).toMatchObject({ visitas: 0, lecturas: 0, likes: 0, avance: { 25: 0, 50: 0, 75: 0, 100: 0 } })
    }
    expect(j.capitulos[0]).toMatchObject({ id: cap1, entrega: 1 })
    expect(j.capitulos[3]).toMatchObject({ id: capOculto, entrega: 2 })
  })

  it('totales y por capítulo coinciden con lo sumado (varios días)', async () => {
    await avisar({ tipo: 'visita', destino: 'portada' })
    await avisar({ tipo: 'visita', destino: 'portada' })
    await avisar({ tipo: 'visita', destino: cap1 })
    await avisar({ tipo: 'lectura', destino: cap1 })
    await avisar({ tipo: 'avance', destino: cap1, porcentaje: 50 })
    await marcar(cap1, { marcado: true })
    ahora = new Date('2026-06-03T15:00:00Z')
    await avisar({ tipo: 'visita', destino: cap1 })
    await avisar({ tipo: 'visita', destino: cap2 })
    await avisar({ tipo: 'lectura', destino: cap2 })
    await avisar({ tipo: 'avance', destino: cap2, porcentaje: 100 })
    await marcar(cap2, { marcado: true })
    await marcar(cap2, { marcado: true }, { ip: '3.3.3.3' })

    const j = await (await verPanel()).json()
    expect(j.totales).toEqual({
      visitas: 5,
      visitasPortada: 2,
      visitasCapitulos: 3,
      lecturas: 2,
      likes: 3,
    })
    expect(j.capitulos[0]).toMatchObject({
      id: cap1,
      visitas: 2,
      lecturas: 1,
      likes: 1,
      avance: { 25: 0, 50: 1, 75: 0, 100: 0 },
    })
    expect(j.capitulos[1]).toMatchObject({
      id: cap2,
      visitas: 1,
      lecturas: 1,
      likes: 2,
      avance: { 25: 0, 50: 0, 75: 0, 100: 1 },
    })
    expect(j.capitulos[2]).toMatchObject({ visitas: 0, lecturas: 0, likes: 0 })
  })
})

describe('GET /api/panel/entregas/:id', () => {
  it('trae visitas, lecturas, likes y avance por capítulo; sin datos, ceros', async () => {
    await avisar({ tipo: 'visita', destino: cap1 })
    await avisar({ tipo: 'lectura', destino: cap1 })
    await avisar({ tipo: 'avance', destino: cap1, porcentaje: 75 })
    await marcar(cap1, { marcado: true })
    const r = await verEntrega(ent)
    expect(r.status).toBe(200)
    const j = await r.json()
    const por = Object.fromEntries(j.capitulos.map((c) => [c.numero, c]))
    expect(por[1]).toMatchObject({ visitas: 1, lecturas: 1, likes: 1, avance: { 25: 0, 50: 0, 75: 1, 100: 0 } })
    expect(por[2]).toMatchObject({ visitas: 0, lecturas: 0, likes: 0, avance: { 25: 0, 50: 0, 75: 0, 100: 0 } })
    expect(por[3]).toMatchObject({ visitas: 0, lecturas: 0, likes: 0 })
  })
})

describe('borrar elimina las estadísticas', () => {
  it('borrar un capítulo borra sus estadísticas y likes y no toca los de otros', async () => {
    // Los de un borrador se siembran directo, porque la API pública no suma en borradores.
    const id = new ObjectId(capBorrador)
    await base.db.collection('estadisticas').insertOne({
      destino: id,
      dia: '2026-05-31',
      visitas: 3,
      lecturas: 1,
      avance25: 0,
      avance50: 0,
      avance75: 0,
      avance100: 0,
    })
    await base.db.collection('likes').insertOne({ _id: id, total: 2 })
    await avisar({ tipo: 'visita', destino: cap1 })
    await marcar(cap1, { marcado: true })

    const r = await panelCapitulo(pedido(`/api/panel/capitulos/${capBorrador}`, 'DELETE', { c: cookie }), {
      params: { id: capBorrador },
    })
    expect(r.status).toBe(204)
    expect(await base.db.collection('estadisticas').countDocuments({ destino: id })).toBe(0)
    expect(await base.db.collection('likes').countDocuments({ _id: id })).toBe(0)
    expect(await stats()).toHaveLength(1)
    expect(await totalLikes(cap1)).toBe(1)
  })

  it('borrar una entrega (en borrador) borra las de sus capítulos y no toca las de otras', async () => {
    const oculto = new ObjectId(capOculto)
    await base.db.collection('estadisticas').insertOne({
      destino: oculto,
      dia: '2026-05-31',
      visitas: 1,
      lecturas: 0,
      avance25: 0,
      avance50: 0,
      avance75: 0,
      avance100: 0,
    })
    await base.db.collection('likes').insertOne({ _id: oculto, total: 1 })
    await avisar({ tipo: 'visita', destino: cap2 })
    await marcar(cap2, { marcado: true })
    const ent2 = (await base.db.collection('capitulos').findOne({ _id: oculto })).entrega

    const r = await panelEntrega(pedido(`/api/panel/entregas/${ent2}`, 'DELETE', { c: cookie }), {
      params: { id: String(ent2) },
    })
    expect(r.status).toBe(204)
    expect(await base.db.collection('estadisticas').countDocuments({ destino: oculto })).toBe(0)
    expect(await base.db.collection('likes').countDocuments({ _id: oculto })).toBe(0)
    expect(await stats()).toHaveLength(1)
    expect(await totalLikes(cap2)).toBe(1)
  })
})

describe('la API pública no expone números', () => {
  it('armarCapitulo, armarPortada y armarEntrega no traen likes, visitas ni lecturas', async () => {
    await avisar({ tipo: 'visita', destino: cap1 })
    await avisar({ tipo: 'visita', destino: 'portada' })
    await avisar({ tipo: 'lectura', destino: cap1 })
    await avisar({ tipo: 'avance', destino: cap1, porcentaje: 25 })
    await marcar(cap1, { marcado: true })
    const salidas = [
      await armarCapitulo(base.db, 1, 1, AHORA),
      await armarPortada(base.db, AHORA),
      await armarEntrega(base.db, 1, AHORA),
    ]
    for (const s of salidas) {
      const json = JSON.stringify(s)
      expect(json).not.toMatch(/"(likes?|visitas|lecturas|avance\d*|total)"/)
    }
  })
})
