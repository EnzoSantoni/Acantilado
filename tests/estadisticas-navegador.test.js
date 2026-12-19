import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { crearSeguimiento } from '../src/estadisticas/seguimiento.js'
import { CLAVE_CONTADO, CLAVE_LIKES, almacenamiento, crearMarcas, diaArgentina } from '../src/estadisticas/marcas.js'
import { enviarAviso, enviarLike } from '../src/estadisticas/red.js'
import { estaMarcado, guardarLike, leerLikes } from '../src/estadisticas/likes.js'

// Lógica de las estadísticas en el navegador (paso 2.8, parte 2), con temporizadores falsos.

let ahora // fecha simulada (ms)
const hoy = () => diaArgentina(new Date(ahora))

function montar({ destino = 'portada', esCapitulo = false, visible = () => true, avisar, storage = localStorage } = {}) {
  const enviados = []
  const aviso = avisar ?? (async (a) => { enviados.push(a); return true })
  const marcas = crearMarcas({ storage, hoy })
  const seg = crearSeguimiento({
    destino,
    esCapitulo,
    marcas,
    visible,
    avisar: avisar ? async (a) => { enviados.push(a); return avisar(a) } : aviso,
  })
  return { seg, enviados, marcas }
}

const pasar = (s) => vi.advanceTimersByTimeAsync(s * 1000)
const tipos = (enviados, tipo) => enviados.filter((a) => a.tipo === tipo)

beforeEach(() => {
  vi.useFakeTimers()
  ahora = Date.parse('2026-12-18T15:00:00Z')
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('día de Argentina', () => {
  it('02:00 UTC todavía es el día anterior; 03:00 UTC ya es el nuevo', () => {
    expect(diaArgentina(new Date('2026-12-18T02:00:00Z'))).toBe('2026-12-17')
    expect(diaArgentina(new Date('2026-12-18T02:59:59Z'))).toBe('2026-12-17')
    expect(diaArgentina(new Date('2026-12-18T03:00:00Z'))).toBe('2026-12-18')
  })
})

describe('visita y lectura', () => {
  it('la visita cuenta a los 10 s y no antes', async () => {
    const { enviados } = montar()
    await pasar(9)
    expect(enviados).toHaveLength(0)
    await pasar(1)
    expect(enviados).toEqual([{ tipo: 'visita', destino: 'portada' }])
    await pasar(120)
    expect(enviados).toHaveLength(1)
  })

  it('la lectura cuenta a los 30 s si además bajó al 25 %, y no antes', async () => {
    const { seg, enviados } = montar({ destino: 'capitulo-2', esCapitulo: true })
    seg.avance(25)
    await pasar(29)
    expect(tipos(enviados, 'lectura')).toHaveLength(0)
    await pasar(1)
    expect(tipos(enviados, 'lectura')).toEqual([{ tipo: 'lectura', destino: 'capitulo-2' }])
  })

  it('no cuenta lectura si no bajó al 25 %, pero sí apenas baja', async () => {
    const { seg, enviados } = montar({ destino: 'capitulo-2', esCapitulo: true })
    seg.avance(24)
    await pasar(100)
    expect(tipos(enviados, 'lectura')).toHaveLength(0)
    seg.avance(25)
    await pasar(1)
    expect(tipos(enviados, 'lectura')).toHaveLength(1)
  })

  it('con la página oculta el tiempo no corre', async () => {
    let visible = false
    const { enviados } = montar({ visible: () => visible })
    await pasar(100)
    expect(enviados).toHaveLength(0)
    visible = true
    await pasar(9)
    expect(enviados).toHaveLength(0)
    await pasar(1)
    expect(enviados).toHaveLength(1)
  })

  it('el tiempo oculto no se suma al tiempo visible', async () => {
    let visible = true
    const { enviados } = montar({ visible: () => visible })
    await pasar(6)
    visible = false
    await pasar(60)
    visible = true
    await pasar(3)
    expect(enviados).toHaveLength(0)
    await pasar(1)
    expect(enviados).toHaveLength(1)
  })
})

describe('una vez por navegador, destino y día', () => {
  it('no vuelve a contar el mismo destino el mismo día, ni en otra carga de la página', async () => {
    const a = montar()
    await pasar(10)
    a.seg.detener()
    expect(a.enviados).toHaveLength(1)
    const b = montar()
    await pasar(60)
    expect(b.enviados).toHaveLength(0)
  })

  it('otro destino sí cuenta', async () => {
    const a = montar({ destino: 'portada' })
    await pasar(10)
    a.seg.detener()
    const b = montar({ destino: 'capitulo-1', esCapitulo: true })
    await pasar(10)
    expect(b.enviados).toEqual([{ tipo: 'visita', destino: 'capitulo-1' }])
  })

  it('al otro día vuelve a contar (el día cambia a las 03:00 UTC)', async () => {
    ahora = Date.parse('2026-12-18T04:00:00Z') // 01:00 del 18 en Argentina
    const a = montar()
    await pasar(10)
    a.seg.detener()
    expect(a.enviados).toHaveLength(1)

    ahora = Date.parse('2026-12-19T02:00:00Z') // 23:00 del 18 en Argentina: todavía el mismo día
    const b = montar()
    await pasar(20)
    expect(b.enviados).toHaveLength(0)
    b.seg.detener()

    ahora = Date.parse('2026-12-19T03:00:00Z') // 00:00 del 19 en Argentina
    const c = montar()
    await pasar(10)
    expect(c.enviados).toEqual([{ tipo: 'visita', destino: 'portada' }])
  })

  it('un aviso en vuelo no se duplica por avances repetidos', async () => {
    const { seg, enviados } = montar({ destino: 'capitulo-1', esCapitulo: true, avisar: () => new Promise(() => {}) })
    seg.avance(25)
    seg.avance(25)
    seg.avance(26)
    expect(tipos(enviados, 'avance')).toHaveLength(1)
  })
})

describe('marcas de avance', () => {
  it('25, 50, 75 y 100 %: una vez cada una', async () => {
    const { seg, enviados } = montar({ destino: 'capitulo-3', esCapitulo: true })
    const avances = () => tipos(enviados, 'avance').map((a) => a.porcentaje)
    seg.avance(10)
    await pasar(0)
    expect(avances()).toEqual([])
    seg.avance(30)
    await pasar(0)
    expect(avances()).toEqual([25])
    seg.avance(30)
    seg.avance(49)
    await pasar(0)
    expect(avances()).toEqual([25])
    seg.avance(60)
    await pasar(0)
    expect(avances()).toEqual([25, 50])
    seg.avance(100)
    await pasar(0)
    expect(avances()).toEqual([25, 50, 75, 100])
    seg.avance(100)
    seg.avance(10)
    await pasar(0)
    expect(avances()).toEqual([25, 50, 75, 100])
    expect(tipos(enviados, 'avance')[0]).toEqual({ tipo: 'avance', destino: 'capitulo-3', porcentaje: 25 })
  })

  it('subir y bajar no repite marcas; el máximo es el que vale', async () => {
    const { seg, enviados } = montar({ destino: 'capitulo-3', esCapitulo: true })
    seg.avance(80)
    seg.avance(20)
    seg.avance(80)
    await pasar(0)
    expect(tipos(enviados, 'avance').map((a) => a.porcentaje)).toEqual([25, 50, 75])
  })

  it('la portada no manda avances', async () => {
    const { seg, enviados } = montar({ destino: 'portada', esCapitulo: false })
    seg.avance(100)
    await pasar(0)
    expect(tipos(enviados, 'avance')).toHaveLength(0)
  })

  it('las marcas también valen una vez por día', async () => {
    const a = montar({ destino: 'capitulo-3', esCapitulo: true })
    a.seg.avance(100)
    await pasar(0)
    a.seg.detener()
    expect(a.enviados).toHaveLength(4)
    const b = montar({ destino: 'capitulo-3', esCapitulo: true })
    b.seg.avance(100)
    await pasar(0)
    expect(b.enviados).toHaveLength(0)
    b.seg.detener()
    ahora += 24 * 3600 * 1000
    const c = montar({ destino: 'capitulo-3', esCapitulo: true })
    c.seg.avance(100)
    await pasar(0)
    expect(c.enviados).toHaveLength(4)
  })
})

describe('fallos de red y sin localStorage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('enviarAviso y enviarLike fallan en silencio (red caída y respuesta de error)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('sin red') }))
    await expect(enviarAviso({ tipo: 'visita', destino: 'portada' })).resolves.toBe(false)
    await expect(enviarLike('capitulo-1', true)).resolves.toBe(false)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })))
    await expect(enviarAviso({ tipo: 'visita', destino: 'portada' })).resolves.toBe(false)
    await expect(enviarLike('capitulo-1', true)).resolves.toBe(false)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"ok":true}', { status: 202 })))
    await expect(enviarAviso({ tipo: 'visita', destino: 'portada' })).resolves.toBe(true)
  })

  it('si el aviso falla no se guarda la marca ni se rompe nada, y no se reintenta en la misma página', async () => {
    const intentos = []
    const { enviados } = montar({ avisar: async (a) => { intentos.push(a); return false } })
    await pasar(60)
    expect(enviados).toHaveLength(1)
    expect(localStorage.getItem(CLAVE_CONTADO)).toBeNull()
  })

  it('si avisar tira un error, tampoco se rompe', async () => {
    const { enviados } = montar({ avisar: async () => { throw new Error('boom') } })
    await pasar(30)
    expect(enviados).toHaveLength(1)
    expect(localStorage.getItem(CLAVE_CONTADO)).toBeNull()
  })

  it('sin localStorage no cuenta nada', async () => {
    const marcas = crearMarcas({ storage: null, hoy })
    expect(marcas.disponible).toBe(false)
    const avisar = vi.fn(async () => true)
    const seg = crearSeguimiento({ destino: 'capitulo-1', esCapitulo: true, marcas, avisar, visible: () => true })
    seg.avance(100)
    await pasar(60)
    expect(avisar).not.toHaveBeenCalled()
  })

  it('si localStorage tira error al usarse, almacenamiento() da null y no cuenta', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('bloqueado') },
      setItem: () => { throw new Error('bloqueado') },
      removeItem: () => {},
    })
    expect(almacenamiento()).toBeNull()
    expect(crearMarcas().disponible).toBe(false)
    expect(leerLikes()).toEqual([])
    expect(() => guardarLike('capitulo-1', true)).not.toThrow()
  })
})

describe('qué viaja y qué se guarda', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('el aviso manda solo {tipo, destino, porcentaje?}, sin cookies ni identificadores', async () => {
    const fetchEspia = vi.fn(async () => new Response('{"ok":true}', { status: 202 }))
    vi.stubGlobal('fetch', fetchEspia)
    await enviarAviso({ tipo: 'visita', destino: 'portada' })
    await enviarAviso({ tipo: 'avance', destino: 'capitulo-2', porcentaje: 50 })

    const [ruta, opciones] = fetchEspia.mock.calls[0]
    expect(ruta).toBe('/api/estadisticas')
    expect(opciones.method).toBe('POST')
    expect(opciones.credentials).toBe('omit')
    expect(opciones.referrerPolicy).toBe('no-referrer')
    expect(Object.keys(opciones.headers)).toEqual(['Content-Type'])
    expect(JSON.parse(opciones.body)).toEqual({ tipo: 'visita', destino: 'portada' })
    expect(Object.keys(JSON.parse(opciones.body)).sort()).toEqual(['destino', 'tipo'])
    expect(JSON.parse(fetchEspia.mock.calls[1][1].body)).toEqual({ tipo: 'avance', destino: 'capitulo-2', porcentaje: 50 })
    expect(Object.keys(JSON.parse(fetchEspia.mock.calls[1][1].body)).sort()).toEqual(['destino', 'porcentaje', 'tipo'])
  })

  it('el seguimiento completo manda solo cuerpos con claves permitidas', async () => {
    const fetchEspia = vi.fn(async () => new Response('{"ok":true}', { status: 202 }))
    vi.stubGlobal('fetch', fetchEspia)
    const marcas = crearMarcas({ storage: localStorage, hoy })
    const seg = crearSeguimiento({
      destino: 'capitulo-2',
      esCapitulo: true,
      marcas,
      avisar: enviarAviso,
      visible: () => true,
    })
    seg.avance(100)
    await pasar(40)
    expect(fetchEspia.mock.calls.length).toBe(6) // visita + lectura + 4 avances
    for (const [, op] of fetchEspia.mock.calls) {
      const cuerpo = JSON.parse(op.body)
      expect(Object.keys(cuerpo).every((k) => ['tipo', 'destino', 'porcentaje'].includes(k))).toBe(true)
      expect(op.credentials).toBe('omit')
    }
  })

  it('el like manda PUT {marcado} a /api/likes/:capitulo, sin cookies', async () => {
    const fetchEspia = vi.fn(async () => new Response('{"ok":true}', { status: 200 }))
    vi.stubGlobal('fetch', fetchEspia)
    await enviarLike('capitulo-2', true)
    await enviarLike('capitulo-2', false)
    expect(fetchEspia.mock.calls[0][0]).toBe('/api/likes/capitulo-2')
    expect(fetchEspia.mock.calls[0][1].method).toBe('PUT')
    expect(fetchEspia.mock.calls[0][1].credentials).toBe('omit')
    expect(JSON.parse(fetchEspia.mock.calls[0][1].body)).toEqual({ marcado: true })
    expect(JSON.parse(fetchEspia.mock.calls[1][1].body)).toEqual({ marcado: false })
  })

  it('localStorage guarda solo qué se contó y qué día', async () => {
    const { seg } = montar({ destino: 'capitulo-2', esCapitulo: true })
    seg.avance(30)
    await pasar(30)
    const claves = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
    expect(claves).toEqual([CLAVE_CONTADO])
    const dato = JSON.parse(localStorage.getItem(CLAVE_CONTADO))
    expect(Object.keys(dato).sort()).toEqual(['dia', 'marcas'])
    expect(dato.dia).toBe('2026-12-18')
    expect(dato.marcas.slice().sort()).toEqual(
      ['avance:capitulo-2:25', 'lectura:capitulo-2', 'visita:capitulo-2'].sort(),
    )
  })

  it('los likes se guardan como lista de ids de capítulo y recuerdan el estado', () => {
    expect(estaMarcado('capitulo-1')).toBe(false)
    guardarLike('capitulo-1', true)
    guardarLike('capitulo-2', true)
    guardarLike('capitulo-1', true)
    expect(JSON.parse(localStorage.getItem(CLAVE_LIKES))).toEqual(['capitulo-2', 'capitulo-1'])
    expect(estaMarcado('capitulo-1')).toBe(true)
    guardarLike('capitulo-1', false)
    expect(estaMarcado('capitulo-1')).toBe(false)
    expect(leerLikes()).toEqual(['capitulo-2'])
  })

  it('un dato roto en localStorage no rompe: se empieza de cero', async () => {
    localStorage.setItem(CLAVE_CONTADO, '{no es json')
    localStorage.setItem(CLAVE_LIKES, 'tampoco')
    expect(leerLikes()).toEqual([])
    const { enviados } = montar()
    await pasar(10)
    expect(enviados).toHaveLength(1)
  })
})
