import { createHash } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import contrasenaHandler, {
  config as configContrasena,
  crearHandler as crearHandlerContrasena,
} from '../../netlify/functions/panel-contrasena.js'
import sesionHandler, {
  config as configSesion,
  crearHandler as crearHandlerSesion,
} from '../../netlify/functions/panel-sesion.js'
import { exigirSesion } from '../../netlify/lib/sesion.js'
import { guardarCuenta } from '../../scripts/crear-cuenta.mjs'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-panel-sesion')

const MAIL = 'abril@ejemplo.com'
const CLAVE = 'una-clave-larga-123'
const SAL = 'sal-de-prueba-0123456789abcdef'
const ORIGEN = 'https://acantilado.test'
const URL_SESION = `${ORIGEN}/api/panel/sesion`
const URL_CONTRASENA = `${ORIGEN}/api/panel/contrasena`
const T0 = new Date('2026-06-01T12:00:00Z')

let ahora = T0
const sesion = crearHandlerSesion({ obtenerDb: async () => base.db, ahora: () => ahora })
const contrasena = crearHandlerContrasena({ obtenerDb: async () => base.db, ahora: () => ahora })

let hashOriginal
let salOriginal

beforeAll(async () => {
  await base.iniciar()
  await guardarCuenta(base.db, { mail: MAIL, contrasena: CLAVE }, T0)
  hashOriginal = (await base.db.collection('cuenta').findOne({ _id: 'abril' })).hash
}, base.TIMEOUT_INICIO)
afterAll(base.cerrar)

beforeEach(async () => {
  salOriginal = process.env.SAL_LIMITES
  process.env.SAL_LIMITES = SAL
  ahora = T0
  await base.db.collection('sesiones').deleteMany({})
  await base.db.collection('limites').deleteMany({})
  await base.db
    .collection('cuenta')
    .updateOne({ _id: 'abril' }, { $set: { hash: hashOriginal, intentosFallidos: 0, bloqueadaHasta: null } })
})
afterEach(() => {
  if (salOriginal === undefined) delete process.env.SAL_LIMITES
  else process.env.SAL_LIMITES = salOriginal
})

const sha = (t) => createHash('sha256').update(t).digest('hex')

function pedido(url, metodo, { cuerpo, cookie, origen = ORIGEN, tipo = 'application/json' } = {}) {
  const headers = {}
  if (tipo) headers['Content-Type'] = tipo
  if (origen) headers.Origin = origen
  if (cookie) headers.Cookie = cookie
  return new Request(url, {
    method: metodo,
    headers,
    body: cuerpo === undefined ? undefined : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
  })
}

const entrar = (cuerpo, { ip = '1.1.1.1', ...opc } = {}) =>
  sesion(pedido(URL_SESION, 'POST', { cuerpo, ...opc }), { ip })
const login = (c = CLAVE, m = MAIL, opc) => entrar({ mail: m, contrasena: c }, opc)
const quien = (cookie) =>
  sesion(pedido(URL_SESION, 'GET', { cookie, tipo: null, origen: null }), { ip: '1.1.1.1' })
const salir = (cookie) => sesion(pedido(URL_SESION, 'DELETE', { cookie, tipo: null }), { ip: '1.1.1.1' })
const cambiar = (cuerpo, cookie, opc) =>
  contrasena(pedido(URL_CONTRASENA, 'PUT', { cuerpo, cookie, ...opc }), { ip: '1.1.1.1' })

const cookieDe = (res) => res.headers.get('set-cookie').split(';')[0]
const tokenDe = (res) => cookieDe(res).split('=')[1]

async function iniciarSesion(opc) {
  const res = await login(CLAVE, MAIL, opc)
  expect(res.status).toBe(204)
  return cookieDe(res)
}

describe('rutas', () => {
  it('config.path de cada función', () => {
    expect(configSesion.path).toBe('/api/panel/sesion')
    expect(configContrasena.path).toBe('/api/panel/contrasena')
  })
  it('los handlers por defecto existen', () => {
    expect(typeof sesionHandler).toBe('function')
    expect(typeof contrasenaHandler).toBe('function')
  })
})

describe('POST /api/panel/sesion con la contraseña buena', () => {
  it('204 y cookie HttpOnly; Secure; SameSite=Strict; Path=/api/panel; Max-Age=604800', async () => {
    const res = await login()
    expect(res.status).toBe(204)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('set-cookie')).toMatch(
      /^sesion=[0-9a-f]{64}; HttpOnly; Secure; SameSite=Strict; Path=\/api\/panel; Max-Age=604800$/,
    )
  })

  it('en la base queda solo el hash SHA-256 del token, nunca el token', async () => {
    const res = await login()
    const token = tokenDe(res)
    const docs = await base.db.collection('sesiones').find({}).toArray()
    expect(docs).toHaveLength(1)
    expect(docs[0]._id).toBe(sha(token))
    expect(JSON.stringify(docs)).not.toContain(token)
    expect(docs[0].venceEl.getTime() - docs[0].creada.getTime()).toBe(7 * 24 * 3600 * 1000)
  })

  it('el mail se acepta con mayúsculas y espacios', async () => {
    expect((await login(CLAVE, '  Abril@Ejemplo.COM ')).status).toBe(204)
  })

  it('un acierto pone el contador de fallos en 0', async () => {
    for (let i = 0; i < 3; i++) await login('mala-mala-mala', MAIL, { ip: `9.9.9.${i}` })
    expect((await base.db.collection('cuenta').findOne({ _id: 'abril' })).intentosFallidos).toBe(3)
    expect((await login(CLAVE, MAIL, { ip: '9.9.9.9' })).status).toBe(204)
    expect((await base.db.collection('cuenta').findOne({ _id: 'abril' })).intentosFallidos).toBe(0)
  })
})

describe('contraseña mala y bloqueo', () => {
  it('401 con el mismo mensaje sea el mail o la contraseña', async () => {
    const mala = await login('contrasena-equivocada')
    const otroMail = await login(CLAVE, 'otra@ejemplo.com')
    const sinForma = await login(CLAVE, 'no-es-un-mail')
    for (const r of [mala, otroMail, sinForma]) expect(r.status).toBe(401)
    const cuerpos = await Promise.all([mala, otroMail, sinForma].map((r) => r.json()))
    expect(cuerpos[0]).toEqual({ error: 'El mail o la contraseña no coinciden.' })
    expect(cuerpos[1]).toEqual(cuerpos[0])
    expect(cuerpos[2]).toEqual(cuerpos[0])
    expect(mala.headers.get('set-cookie')).toBeNull()
    expect(await base.db.collection('sesiones').countDocuments()).toBe(0)
  })

  it('al quinto fallo seguido, 423; 15 minutos no deja entrar ni con la buena; después vuelve a dejar', async () => {
    for (let i = 1; i <= 4; i++) {
      expect((await login('mala-mala-mala', MAIL, { ip: `2.2.2.${i}` })).status).toBe(401)
    }
    const quinto = await login('mala-mala-mala', MAIL, { ip: '2.2.2.5' })
    expect(quinto.status).toBe(423)
    expect(quinto.headers.get('set-cookie')).toBeNull()

    const bloqueada = await base.db.collection('cuenta').findOne({ _id: 'abril' })
    expect(bloqueada.bloqueadaHasta.getTime()).toBe(T0.getTime() + 15 * 60 * 1000)

    ahora = new Date(T0.getTime() + 14 * 60 * 1000)
    const buena = await login(CLAVE, MAIL, { ip: '2.2.2.6' })
    expect(buena.status).toBe(423)
    expect(buena.headers.get('set-cookie')).toBeNull()

    ahora = new Date(T0.getTime() + 15 * 60 * 1000 + 1000)
    expect((await login(CLAVE, MAIL, { ip: '2.2.2.7' })).status).toBe(204)
  })

  it('mientras está bloqueada no se gasta el límite de intentos', async () => {
    await base.db
      .collection('cuenta')
      .updateOne({ _id: 'abril' }, { $set: { bloqueadaHasta: new Date(T0.getTime() + 15 * 60 * 1000) } })
    for (let i = 0; i < 8; i++) expect((await login('x-x-x-x-x-x')).status).toBe(423)
    expect(await base.db.collection('limites').countDocuments()).toBe(0)
  })
})

describe('límite por IP', () => {
  it('el 6.º intento en 10 minutos desde la misma IP da 429; otra IP no', async () => {
    // Con aciertos, para no activar el bloqueo de la cuenta.
    for (let i = 0; i < 5; i++) expect((await login(CLAVE, MAIL, { ip: '3.3.3.3' })).status).toBe(204)
    const sexto = await login(CLAVE, MAIL, { ip: '3.3.3.3' })
    expect(sexto.status).toBe(429)
    expect(sexto.headers.get('set-cookie')).toBeNull()
    expect((await login(CLAVE, MAIL, { ip: '4.4.4.4' })).status).toBe(204)
  })

  it('pasados los 10 minutos vuelve a dejar', async () => {
    for (let i = 0; i < 5; i++) await login(CLAVE, MAIL, { ip: '3.3.3.3' })
    expect((await login(CLAVE, MAIL, { ip: '3.3.3.3' })).status).toBe(429)
    ahora = new Date(T0.getTime() + 10 * 60 * 1000 + 1000)
    expect((await login(CLAVE, MAIL, { ip: '3.3.3.3' })).status).toBe(204)
  })

  it('la colección limites no contiene la IP en ningún campo', async () => {
    await login(CLAVE, MAIL, { ip: '203.0.113.77' })
    await login('mala-mala-mala', MAIL, { ip: '203.0.113.78' })
    const docs = await base.db.collection('limites').find({}).toArray()
    expect(docs.length).toBeGreaterThan(0)
    expect(JSON.stringify(docs)).not.toContain('203.0.113')
    for (const d of docs) expect(d.clave).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('GET /api/panel/sesion', () => {
  it('sin cookie, con cookie inventada o con una vencida: 401', async () => {
    expect((await quien()).status).toBe(401)
    expect((await quien(`sesion=${'a'.repeat(64)}`)).status).toBe(401)
    const cookie = await iniciarSesion()
    ahora = new Date(T0.getTime() + 7 * 24 * 3600 * 1000 + 1000)
    expect((await quien(cookie)).status).toBe(401)
  })

  it('con sesión devuelve { mail } y no-store', async () => {
    const cookie = await iniciarSesion()
    const res = await quien(cookie)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ mail: MAIL })
  })

  it('exigirSesion devuelve { sesion } o { respuesta } 401', async () => {
    const cookie = await iniciarSesion()
    const buena = await exigirSesion(new Request(URL_SESION, { headers: { Cookie: cookie } }), base.db, ahora)
    expect(buena.sesion).toBeTruthy()
    expect(buena.respuesta).toBeUndefined()
    const mala = await exigirSesion(new Request(URL_SESION), base.db, ahora)
    expect(mala.respuesta.status).toBe(401)
  })
})

describe('DELETE /api/panel/sesion', () => {
  it('borra la sesión actual, manda la cookie vencida y después GET da 401', async () => {
    const cookie = await iniciarSesion()
    const otra = await iniciarSesion({ ip: '5.5.5.5' })
    const res = await salir(cookie)
    expect(res.status).toBe(204)
    expect(res.headers.get('set-cookie')).toBe(
      'sesion=; HttpOnly; Secure; SameSite=Strict; Path=/api/panel; Max-Age=0',
    )
    expect((await quien(cookie)).status).toBe(401)
    expect((await quien(otra)).status).toBe(200)
  })

  it('sin sesión da 401', async () => {
    expect((await salir()).status).toBe(401)
  })
})

describe('PUT /api/panel/contrasena', () => {
  const NUEVA = 'otra-clave-bien-larga-456'

  it('sin sesión: 401', async () => {
    expect((await cambiar({ actual: CLAVE, nueva: NUEVA })).status).toBe(401)
  })

  it('con la actual mala: 401 y la sesión sigue', async () => {
    const cookie = await iniciarSesion()
    const res = await cambiar({ actual: 'no-es-la-actual', nueva: NUEVA }, cookie)
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'La contraseña actual no es correcta.' })
    expect((await quien(cookie)).status).toBe(200)
  })

  it('con una nueva de 9 caracteres: 400 y nada cambia', async () => {
    const cookie = await iniciarSesion()
    const res = await cambiar({ actual: CLAVE, nueva: '123456789' }, cookie)
    expect(res.status).toBe(400)
    const cuenta = await base.db.collection('cuenta').findOne({ _id: 'abril' })
    expect(cuenta.hash).toBe(hashOriginal)
  })

  it('una nueva de más de 72 bytes: 400', async () => {
    const cookie = await iniciarSesion()
    expect((await cambiar({ actual: CLAVE, nueva: 'a'.repeat(73) }, cookie)).status).toBe(400)
  })

  it('bien: 204, la nueva valida con bcrypt y la vieja no; las demás sesiones se borran y la actual sigue', async () => {
    const cookie = await iniciarSesion()
    const otra1 = await iniciarSesion({ ip: '6.6.6.6' })
    const otra2 = await iniciarSesion({ ip: '7.7.7.7' })
    const res = await cambiar({ actual: CLAVE, nueva: NUEVA }, cookie)
    expect(res.status).toBe(204)
    const cuenta = await base.db.collection('cuenta').findOne({ _id: 'abril' })
    expect(await bcrypt.compare(NUEVA, cuenta.hash)).toBe(true)
    expect(await bcrypt.compare(CLAVE, cuenta.hash)).toBe(false)
    expect((await quien(cookie)).status).toBe(200)
    expect((await quien(otra1)).status).toBe(401)
    expect((await quien(otra2)).status).toBe(401)
    expect(await base.db.collection('sesiones').countDocuments()).toBe(1)
  })

  it('también controla el Content-Type y el Origin', async () => {
    const cookie = await iniciarSesion()
    const cuerpo = { actual: CLAVE, nueva: NUEVA }
    expect((await cambiar(cuerpo, cookie, { tipo: 'text/plain' })).status).toBe(400)
    expect((await cambiar(cuerpo, cookie, { origen: 'https://malo.test' })).status).toBe(403)
  })

  it('405 en otros métodos', async () => {
    const res = await contrasena(new Request(URL_CONTRASENA, { method: 'POST' }), {})
    expect(res.status).toBe(405)
  })
})

describe('CSRF y cuerpo', () => {
  it('POST sin Content-Type JSON: 400', async () => {
    const texto = JSON.stringify({ mail: MAIL, contrasena: CLAVE })
    expect((await entrar(texto, { tipo: 'text/plain' })).status).toBe(400)
    expect((await entrar(texto, { tipo: null })).status).toBe(400)
  })

  it('con Origin ajeno: 403 y no crea sesión', async () => {
    const res = await login(CLAVE, MAIL, { origen: 'https://malo.test' })
    expect(res.status).toBe(403)
    expect(await base.db.collection('sesiones').countDocuments()).toBe(0)
  })

  it('DELETE con Origin ajeno: 403 y la sesión sigue', async () => {
    const cookie = await iniciarSesion()
    const res = await sesion(
      pedido(URL_SESION, 'DELETE', { cookie, tipo: null, origen: 'https://malo.test' }),
      {},
    )
    expect(res.status).toBe(403)
    expect((await quien(cookie)).status).toBe(200)
  })

  it('cuerpo de más de 200 KB: 413', async () => {
    const res = await entrar({ mail: MAIL, contrasena: CLAVE, relleno: 'x'.repeat(201 * 1024) })
    expect(res.status).toBe(413)
  })

  it('JSON inválido: 400', async () => {
    expect((await entrar('{no es json')).status).toBe(400)
  })

  it('cuerpo que no es un objeto, o con campos que no son texto: 400', async () => {
    expect((await entrar('[1,2]')).status).toBe(400)
    expect((await entrar({ mail: 1, contrasena: 2 })).status).toBe(400)
    expect((await entrar({})).status).toBe(400)
  })
})

describe('generales', () => {
  it('la contraseña nunca queda en claro en ninguna colección', async () => {
    const cookie = await iniciarSesion()
    await login('mala-mala-mala', MAIL, { ip: '8.8.8.8' })
    await cambiar({ actual: CLAVE, nueva: 'clave-nueva-secreta-789' }, cookie)
    const todo = []
    for (const { name } of await base.db.listCollections().toArray()) {
      todo.push(...(await base.db.collection(name).find({}).toArray()))
    }
    const texto = JSON.stringify(todo)
    for (const secreta of [CLAVE, 'mala-mala-mala', 'clave-nueva-secreta-789']) {
      expect(texto).not.toContain(secreta)
    }
  })

  it('las respuestas llevan Cache-Control: no-store y los errores son JSON', async () => {
    const mala = await login('mala-mala-mala')
    const respuestas = [mala, await quien(), await salir(), await login(CLAVE, MAIL, { ip: '1.2.3.4' })]
    for (const r of respuestas) expect(r.headers.get('cache-control')).toBe('no-store')
    expect(mala.headers.get('content-type')).toMatch(/^application\/json/)
  })

  it('405 con Allow en otros métodos de /api/panel/sesion', async () => {
    for (const m of ['PUT', 'PATCH']) {
      const res = await sesion(new Request(URL_SESION, { method: m }), {})
      expect(res.status).toBe(405)
      expect(res.headers.get('allow')).toBe('POST, GET, DELETE')
    }
  })

  it('sin SAL_LIMITES: 500 genérico, sin detalles', async () => {
    delete process.env.SAL_LIMITES
    const res = await login()
    expect(res.status).toBe(500)
    const texto = await res.text()
    expect(texto).not.toMatch(/SAL_LIMITES/)
    expect(JSON.parse(texto)).toEqual({ error: expect.any(String) })
  })
})
