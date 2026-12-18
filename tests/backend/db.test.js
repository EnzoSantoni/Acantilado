import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { _resetear, _usarFabrica, getCliente, getDb } from '../../netlify/lib/db.js'

function clienteFalso({ falla = false } = {}) {
  return {
    connect: vi.fn(() => (falla ? Promise.reject(new Error('sin red')) : Promise.resolve())),
    db: vi.fn(() => ({ nombre: 'base' })),
  }
}

describe('db', () => {
  const uriOriginal = process.env.MONGODB_URI
  beforeEach(() => {
    process.env.MONGODB_URI = 'mongodb://falso/acantilado'
  })
  afterEach(() => {
    _resetear()
    if (uriOriginal === undefined) delete process.env.MONGODB_URI
    else process.env.MONGODB_URI = uriOriginal
  })

  it('crea la conexión una sola vez aunque se llame muchas veces', async () => {
    const c = clienteFalso()
    const fabrica = vi.fn(() => c)
    _usarFabrica(fabrica)
    await getCliente()
    await getCliente()
    await getDb()
    expect(fabrica).toHaveBeenCalledTimes(1)
    expect(c.connect).toHaveBeenCalledTimes(1)
  })

  it('crea la conexión una sola vez con llamadas simultáneas', async () => {
    const c = clienteFalso()
    const fabrica = vi.fn(() => c)
    _usarFabrica(fabrica)
    const resultados = await Promise.all([getCliente(), getCliente(), getDb(), getCliente()])
    expect(fabrica).toHaveBeenCalledTimes(1)
    expect(c.connect).toHaveBeenCalledTimes(1)
    expect(resultados[0]).toBe(c)
    expect(resultados[2]).toEqual({ nombre: 'base' })
  })

  it('pasa la URI a la fábrica', async () => {
    const fabrica = vi.fn(() => clienteFalso())
    _usarFabrica(fabrica)
    await getCliente()
    expect(fabrica).toHaveBeenCalledWith('mongodb://falso/acantilado')
  })

  it('da un error claro sin MONGODB_URI', () => {
    delete process.env.MONGODB_URI
    _usarFabrica(() => clienteFalso())
    expect(() => getCliente()).toThrow(/MONGODB_URI/)
  })

  it('si la conexión falla, la siguiente llamada reintenta', async () => {
    const malo = clienteFalso({ falla: true })
    const bueno = clienteFalso()
    const fabrica = vi.fn().mockReturnValueOnce(malo).mockReturnValueOnce(bueno)
    _usarFabrica(fabrica)
    await expect(getCliente()).rejects.toThrow('sin red')
    await Promise.resolve()
    await expect(getCliente()).resolves.toBe(bueno)
    expect(fabrica).toHaveBeenCalledTimes(2)
  })
})
