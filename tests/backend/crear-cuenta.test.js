import { spawnSync } from 'node:child_process'
import { PassThrough } from 'node:stream'
import bcrypt from 'bcryptjs'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  crearCuentaInteractivo,
  cuentaExistente,
  guardarCuenta,
  validarContrasena,
  validarMail,
} from '../../scripts/crear-cuenta.mjs'
import { crearBaseMemoria } from './ayuda/base-memoria.js'

const base = crearBaseMemoria('prueba-cuenta')

beforeAll(base.iniciar, base.TIMEOUT_INICIO)
afterAll(base.cerrar)
beforeEach(() => base.limpiar())

const MAIL = 'Abril@Ejemplo.com '
const CLAVE = 'una-clave-larga-123'

const cuenta = () => base.db.collection('cuenta').find({}).toArray()

// Entrada y salida falsas: se escriben las líneas y se junta todo lo que sale.
function terminalFalsa(lineas) {
  const entrada = new PassThrough()
  const salida = new PassThrough()
  let texto = ''
  salida.on('data', (d) => (texto += d.toString()))
  entrada.end(lineas.map((l) => l + '\n').join(''))
  return { entrada, salida, texto: () => texto }
}

describe('validaciones', () => {
  it('el mail se devuelve en minúsculas y sin espacios', () => {
    expect(validarMail('  Abril@Ejemplo.COM ')).toBe('abril@ejemplo.com')
  })

  it('un mail inválido falla', () => {
    for (const malo of ['', 'abril', 'abril@', '@ejemplo.com', 'abril@ejemplo', 'a b@ejemplo.com', null]) {
      expect(() => validarMail(malo)).toThrow()
    }
  })

  it('la contraseña de 9 caracteres falla y la de 10 pasa', () => {
    expect(() => validarContrasena('123456789')).toThrow(/10/)
    expect(() => validarContrasena('1234567890')).not.toThrow()
  })

  it('la contraseña de más de 72 bytes falla', () => {
    expect(() => validarContrasena('a'.repeat(72))).not.toThrow()
    expect(() => validarContrasena('a'.repeat(73))).toThrow()
  })
})

describe('guardarCuenta', () => {
  it('guarda un hash bcrypt de costo 12 que valida, sin la contraseña en claro', async () => {
    const ahora = new Date('2026-05-01T10:00:00Z')
    await guardarCuenta(base.db, { mail: MAIL, contrasena: CLAVE }, ahora)
    const docs = await cuenta()
    expect(docs).toHaveLength(1)
    const doc = docs[0]
    expect(doc._id).toBe('abril')
    expect(doc.hash).toMatch(/^\$2[aby]\$12\$/)
    expect(await bcrypt.compare(CLAVE, doc.hash)).toBe(true)
    expect(await bcrypt.compare('otra-clave-larga', doc.hash)).toBe(false)
    expect(doc.intentosFallidos).toBe(0)
    expect(doc.bloqueadaHasta).toBeNull()
    expect(doc.actualizada).toEqual(ahora)
    expect(JSON.stringify(doc)).not.toContain(CLAVE)
    for (const valor of Object.values(doc)) expect(valor).not.toBe(CLAVE)
  })

  it('guarda el mail en minúsculas', async () => {
    const r = await guardarCuenta(base.db, { mail: MAIL, contrasena: CLAVE })
    expect(r.mail).toBe('abril@ejemplo.com')
    expect((await cuenta())[0].mail).toBe('abril@ejemplo.com')
    expect(await cuentaExistente(base.db)).toBe('abril@ejemplo.com')
  })

  it('no guarda nada con contraseña corta o mail inválido', async () => {
    await expect(guardarCuenta(base.db, { mail: MAIL, contrasena: '123456789' })).rejects.toThrow()
    await expect(guardarCuenta(base.db, { mail: 'nada', contrasena: CLAVE })).rejects.toThrow()
    expect(await cuenta()).toHaveLength(0)
    expect(await cuentaExistente(base.db)).toBeNull()
  })

  it('con contraseña de 10 caracteres guarda', async () => {
    await guardarCuenta(base.db, { mail: MAIL, contrasena: '1234567890' })
    expect(await cuenta()).toHaveLength(1)
  })

  it('reemplazar deja un solo documento, borra las sesiones y reinicia el bloqueo', async () => {
    await guardarCuenta(base.db, { mail: MAIL, contrasena: CLAVE })
    await base.db.collection('cuenta').updateOne(
      { _id: 'abril' },
      { $set: { intentosFallidos: 4, bloqueadaHasta: new Date() } },
    )
    await base.db.collection('sesiones').insertMany([{ _id: 'a' }, { _id: 'b' }])

    const r = await guardarCuenta(base.db, { mail: 'nueva@ejemplo.com', contrasena: 'otra-clave-larga' })
    expect(r.reemplazada).toBe(true)
    const docs = await cuenta()
    expect(docs).toHaveLength(1)
    expect(docs[0].mail).toBe('nueva@ejemplo.com')
    expect(docs[0].intentosFallidos).toBe(0)
    expect(docs[0].bloqueadaHasta).toBeNull()
    expect(await bcrypt.compare('otra-clave-larga', docs[0].hash)).toBe(true)
    expect(await base.db.collection('sesiones').countDocuments()).toBe(0)
  })
})

describe('crearCuentaInteractivo', () => {
  it('crea la cuenta y la salida nunca contiene la contraseña', async () => {
    const t = terminalFalsa([MAIL.trim(), CLAVE, CLAVE])
    const r = await crearCuentaInteractivo(base.db, t.entrada, t.salida)
    expect(r).toMatchObject({ mail: 'abril@ejemplo.com', reemplazada: false })
    const docs = await cuenta()
    expect(docs).toHaveLength(1)
    expect(await bcrypt.compare(CLAVE, docs[0].hash)).toBe(true)
    expect(t.texto()).not.toContain(CLAVE)
  })

  it('si las dos contraseñas no coinciden no guarda', async () => {
    const t = terminalFalsa([MAIL.trim(), CLAVE, CLAVE + 'x'])
    await expect(crearCuentaInteractivo(base.db, t.entrada, t.salida)).rejects.toThrow(/no son iguales/)
    expect(await cuenta()).toHaveLength(0)
    expect(t.texto()).not.toContain(CLAVE)
  })

  it('si ya existe y no se confirma devuelve null y no cambia nada', async () => {
    await guardarCuenta(base.db, { mail: MAIL, contrasena: CLAVE })
    await base.db.collection('sesiones').insertOne({ _id: 's' })
    const antes = (await cuenta())[0]

    const t = terminalFalsa(['otra@ejemplo.com', 'clave-nueva-larga', 'clave-nueva-larga', 'n'])
    const r = await crearCuentaInteractivo(base.db, t.entrada, t.salida)
    expect(r).toBeNull()
    expect((await cuenta())[0]).toEqual(antes)
    expect(await base.db.collection('sesiones').countDocuments()).toBe(1)
    expect(t.texto()).not.toContain('clave-nueva-larga')
  })

  it('si ya existe y se confirma, la reemplaza', async () => {
    await guardarCuenta(base.db, { mail: MAIL, contrasena: CLAVE })
    const t = terminalFalsa(['otra@ejemplo.com', 'clave-nueva-larga', 'clave-nueva-larga', 's'])
    const r = await crearCuentaInteractivo(base.db, t.entrada, t.salida)
    expect(r).toMatchObject({ mail: 'otra@ejemplo.com', reemplazada: true })
    const docs = await cuenta()
    expect(docs).toHaveLength(1)
    expect(await bcrypt.compare('clave-nueva-larga', docs[0].hash)).toBe(true)
  })

  it('con una contraseña corta falla sin guardar', async () => {
    const t = terminalFalsa([MAIL.trim(), 'corta', 'corta'])
    await expect(crearCuentaInteractivo(base.db, t.entrada, t.salida)).rejects.toThrow(/al menos 10/)
    expect(await cuenta()).toHaveLength(0)
  })
})

describe('el script como proceso', () => {
  const correr = (args, env, input = '') => {
    const entorno = { ...process.env, ...env }
    if (!('MONGODB_URI' in env)) delete entorno.MONGODB_URI
    return spawnSync(process.execPath, ['scripts/crear-cuenta.mjs', ...args], {
      cwd: process.cwd(),
      env: entorno,
      input,
      encoding: 'utf8',
      timeout: 60_000,
    })
  }

  it('sin MONGODB_URI sale 1 con un mensaje en español', () => {
    const r = correr([], {})
    expect(r.status).toBe(1)
    expect(r.stderr).toContain('Falta la variable de entorno MONGODB_URI')
  })

  it('con MONGODB_URI vacía también sale 1', () => {
    const r = correr([], { MONGODB_URI: '  ' })
    expect(r.status).toBe(1)
    expect(r.stderr).toContain('MONGODB_URI')
  })

  it('pasarle la contraseña por argumentos no la guarda', async () => {
    const uri = `${base.uri.replace(/\/$/, '')}/prueba-cuenta-hijo`
    const r = correr(['abril@ejemplo.com', CLAVE, `--contrasena=${CLAVE}`], { MONGODB_URI: uri }, '')
    expect(r.status).toBe(1)
    expect(r.stdout + r.stderr).not.toContain(CLAVE)
    const hijo = base.cliente.db('prueba-cuenta-hijo')
    expect(await hijo.collection('cuenta').countDocuments()).toBe(0)
  }, 90_000)
})
