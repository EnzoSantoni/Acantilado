import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

import App from '../src/App.jsx'
import { textos } from '../src/data/textos.js'
import { esperarCarga, instalarApi, rutasEntregaI } from './ayuda/api-simulada.js'

// Estadísticas y like enganchados en las páginas (paso 2.8, parte 2).
// Solo se falsean setInterval/clearInterval: la carga de la página usa los temporizadores reales.

let caja // lo que devuelve getBoundingClientRect() de un <article>
let avisos
let likes
let likeRespuesta

function preparar() {
  const base = instalarApi(rutasEntregaI())
  vi.stubGlobal(
    'fetch',
    vi.fn(async (ruta, opciones) => {
      if (ruta === '/api/estadisticas') {
        avisos.push(JSON.parse(opciones.body))
        return new Response('{"ok":true}', { status: 202 })
      }
      if (String(ruta).startsWith('/api/likes/')) {
        likes.push({ ruta, cuerpo: JSON.parse(opciones.body), metodo: opciones.method })
        return likeRespuesta()
      }
      return base(ruta, opciones)
    }),
  )
}

async function renderEn(ruta) {
  const r = render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
  await esperarCarga()
  return r
}

const pasar = (s) => vi.advanceTimersByTimeAsync(s * 1000)
const scroll = () => fireEvent.scroll(window)
const corazon = () => screen.getByRole('button', { name: textos.like.etiqueta })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  localStorage.clear()
  avisos = []
  likes = []
  likeRespuesta = () => new Response('{"ok":true}', { status: 200 })
  caja = { top: 0, height: 3000 }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    if (this.tagName === 'ARTICLE') {
      return { top: caja.top, bottom: caja.top + caja.height, height: caja.height, left: 0, right: 0, width: 0, x: 0, y: caja.top }
    }
    return { top: 0, bottom: 0, height: 0, left: 0, right: 0, width: 0, x: 0, y: 0 }
  })
  preparar()
})

afterEach(() => {
  delete document.visibilityState
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('portada', () => {
  it('cuenta una visita a los 10 s, no antes, y sin botón de like', async () => {
    await renderEn('/')
    await pasar(9)
    expect(avisos).toEqual([])
    await pasar(1)
    expect(avisos).toEqual([{ tipo: 'visita', destino: 'portada' }])
    expect(screen.queryByRole('button', { name: textos.like.etiqueta })).toBeNull()
    await pasar(60)
    expect(avisos).toHaveLength(1)
  })

  it('no cuenta la visita si la página está oculta', async () => {
    let vis = 'hidden'
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => vis })
    await renderEn('/')
    await pasar(60)
    expect(avisos).toEqual([])
    vis = 'visible'
    await pasar(10)
    expect(avisos).toEqual([{ tipo: 'visita', destino: 'portada' }])
  })

  it('no cuenta sin localStorage', async () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => {} })
    await renderEn('/')
    await pasar(60)
    expect(avisos).toEqual([])
  })

  it('un fallo de red no rompe la página', async () => {
    const base = fetch
    vi.stubGlobal('fetch', vi.fn(async (ruta, op) => {
      if (ruta === '/api/estadisticas') throw new TypeError('sin red')
      return base(ruta, op)
    }))
    await renderEn('/')
    await pasar(30)
    expect(screen.queryByText(textos.carga.error)).toBeNull()
    expect(localStorage.getItem('acantilado:contado')).toBeNull()
  })
})

describe('capítulo propio (/entrega/1/capitulo/2)', () => {
  it('visita a los 10 s, lectura a los 30 s con 25 % y marca de 25', async () => {
    await renderEn('/entrega/1/capitulo/2')
    await pasar(9)
    expect(avisos.filter((a) => a.tipo === 'visita')).toEqual([])
    await pasar(1)
    expect(avisos.filter((a) => a.tipo === 'visita')).toEqual([{ tipo: 'visita', destino: 'capitulo-2' }])
    await pasar(19)
    expect(avisos.filter((a) => a.tipo === 'lectura')).toEqual([])
    await pasar(1)
    expect(avisos.filter((a) => a.tipo === 'lectura')).toEqual([{ tipo: 'lectura', destino: 'capitulo-2' }])
    // top 0, alto 3000, pantalla 768: 26 %
    expect(avisos.filter((a) => a.tipo === 'avance')).toEqual([{ tipo: 'avance', destino: 'capitulo-2', porcentaje: 25 }])
  })

  it('sin bajar al 25 % no hay lectura; al hacer scroll sí y salen las marcas', async () => {
    caja = { top: 600, height: 6000 } // se ve el principio: ~3 %
    await renderEn('/entrega/1/capitulo/2')
    await pasar(60)
    expect(avisos.filter((a) => a.tipo === 'visita')).toHaveLength(1)
    expect(avisos.filter((a) => a.tipo === 'lectura')).toEqual([])
    expect(avisos.filter((a) => a.tipo === 'avance')).toEqual([])

    caja = { top: -3000, height: 6000 } // (768+3000)/6000 = 63 %
    scroll()
    await pasar(0)
    expect(avisos.filter((a) => a.tipo === 'lectura')).toEqual([{ tipo: 'lectura', destino: 'capitulo-2' }])
    expect(avisos.filter((a) => a.tipo === 'avance').map((a) => a.porcentaje)).toEqual([25, 50])

    caja = { top: -5300, height: 6000 } // 100 %
    scroll()
    await pasar(0)
    expect(avisos.filter((a) => a.tipo === 'avance').map((a) => a.porcentaje)).toEqual([25, 50, 75, 100])
    scroll()
    await pasar(0)
    expect(avisos.filter((a) => a.tipo === 'avance')).toHaveLength(4)
  })

  it('los avisos no llevan nada más que tipo, destino y porcentaje', async () => {
    await renderEn('/entrega/1/capitulo/2')
    await pasar(40)
    expect(avisos.length).toBeGreaterThan(0)
    for (const a of avisos) {
      expect(Object.keys(a).every((k) => ['tipo', 'destino', 'porcentaje'].includes(k))).toBe(true)
    }
    for (const [ruta, op] of fetch.mock.calls) {
      if (ruta === '/api/estadisticas') expect(op.credentials).toBe('omit')
    }
    const claves = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
    expect(claves).toEqual(['acantilado:contado'])
    const dato = JSON.parse(localStorage.getItem('acantilado:contado'))
    expect(Object.keys(dato).sort()).toEqual(['dia', 'marcas'])
    expect(dato.dia).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('no vuelve a contar si se recarga la página el mismo día', async () => {
    const primera = await renderEn('/entrega/1/capitulo/2')
    await pasar(40)
    const antes = avisos.length
    expect(antes).toBeGreaterThan(0)
    primera.unmount()
    await renderEn('/entrega/1/capitulo/2')
    await pasar(60)
    expect(avisos).toHaveLength(antes)
  })
})

describe('capítulo 1 en /entrega/1', () => {
  it('no cuenta mientras su <article> no entró en pantalla; cuenta cuando entra', async () => {
    caja = { top: 5000, height: 3000 }
    await renderEn('/entrega/1')
    await pasar(60)
    expect(avisos).toEqual([])
    caja = { top: -200, height: 3000 }
    scroll()
    await pasar(9)
    expect(avisos.filter((a) => a.tipo === 'visita')).toEqual([])
    await pasar(1)
    expect(avisos.filter((a) => a.tipo === 'visita')).toEqual([{ tipo: 'visita', destino: 'capitulo-1' }])
    await pasar(20)
    expect(avisos.filter((a) => a.tipo === 'lectura')).toEqual([{ tipo: 'lectura', destino: 'capitulo-1' }])
  })

  it('el <article> del capítulo 1 está dentro de la entrega y no cuenta la portada', async () => {
    const { container } = await renderEn('/entrega/1')
    expect(container.querySelector('article#cap1')).not.toBeNull()
    await pasar(30)
    expect(avisos.some((a) => a.destino === 'portada')).toBe(false)
  })
})

describe.each([
  ['/entrega/1', 'capitulo-1'],
  ['/entrega/1/capitulo/2', 'capitulo-2'],
])('botón de like en %s', (ruta, id) => {
  it('está antes de los comentarios, mide 44 px y no muestra ningún número', async () => {
    await renderEn(ruta)
    const b = corazon()
    expect(b).toHaveAttribute('aria-pressed', 'false')
    expect(b.className).toMatch(/h-11/)
    expect(b.className).toMatch(/w-11/)
    expect(b.textContent.trim()).toBe('')
    expect(b.parentElement.textContent.trim()).toBe('')
    expect(b.querySelector('svg')).not.toBeNull()
    const campo = screen.getByLabelText(textos.comentarios.comentario)
    expect(b.compareDocumentPosition(campo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('marcar suma, desmarcar resta, y recuerda el estado', async () => {
    const r = await renderEn(ruta)
    fireEvent.click(corazon())
    await waitFor(() => expect(corazon()).toHaveAttribute('aria-pressed', 'true'))
    await waitFor(() => expect(likes).toHaveLength(1))
    expect(likes[0]).toEqual({ ruta: `/api/likes/${id}`, metodo: 'PUT', cuerpo: { marcado: true } })
    await waitFor(() => expect(JSON.parse(localStorage.getItem('acantilado:likes'))).toEqual([id]))

    r.unmount()
    await renderEn(ruta)
    expect(corazon()).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(corazon())
    await waitFor(() => expect(likes).toHaveLength(2))
    expect(likes[1].cuerpo).toEqual({ marcado: false })
    await waitFor(() => expect(corazon()).toHaveAttribute('aria-pressed', 'false'))
    await waitFor(() => expect(JSON.parse(localStorage.getItem('acantilado:likes'))).toEqual([]))
  })

  it('si el pedido falla (500) vuelve atrás, sin avisos ni números', async () => {
    likeRespuesta = () => new Response('{}', { status: 500 })
    await renderEn(ruta)
    fireEvent.click(corazon())
    await waitFor(() => expect(likes).toHaveLength(1))
    await waitFor(() => expect(corazon()).toHaveAttribute('aria-pressed', 'false'))
    expect(localStorage.getItem('acantilado:likes')).toBeNull()
    expect(screen.queryByText(textos.carga.error)).toBeNull()
  })

  it('si la red cae vuelve atrás', async () => {
    likeRespuesta = () => { throw new TypeError('sin red') }
    await renderEn(ruta)
    fireEvent.click(corazon())
    await waitFor(() => expect(likes).toHaveLength(1))
    await waitFor(() => expect(corazon()).toHaveAttribute('aria-pressed', 'false'))
  })

  it('un like marcado en otro capítulo no marca éste', async () => {
    localStorage.setItem('acantilado:likes', JSON.stringify(['capitulo-3']))
    await renderEn(ruta)
    expect(corazon()).toHaveAttribute('aria-pressed', 'false')
  })
})
