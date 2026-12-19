import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

import App from '../src/App.jsx'
import { textos } from '../src/data/textos.js'
import { capituloI, esperarCarga, instalarApi, rutasEntregaI } from './ayuda/api-simulada.js'

const t = textos.comentarios
const ID = { 1: 'aaaaaaaaaaaaaaaaaaaaaaa1', 2: 'aaaaaaaaaaaaaaaaaaaaaaa2' }

const aprobado = (nombre, texto) => ({ nombre, texto, creado: '2026-12-20T10:00:00.000Z' })

// Rutas de la API simulada con comentarios por capítulo y respuesta configurable para el POST.
function montar({ c1 = [], c2 = [], post } = {}) {
  const rutas = {
    ...rutasEntregaI(),
    '/api/entregas/1/capitulos/1': { ...capituloI(1), id: ID[1], comentarios: c1 },
    '/api/entregas/1/capitulos/2': { ...capituloI(2), id: ID[2], comentarios: c2 },
  }
  const base = instalarApi(rutas)
  const envios = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (ruta, opciones) => {
      if (opciones?.method === 'POST') {
        envios.push({ ruta, opciones, cuerpo: JSON.parse(opciones.body) })
        return post ? post() : new Response('{"ok":true}', { status: 202 })
      }
      return base(ruta, opciones)
    }),
  )
  return envios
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

const respuesta = (estado, cuerpo) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } })

const escribir = (nombre, texto) => {
  fireEvent.change(screen.getByLabelText(t.nombre), { target: { value: nombre } })
  fireEvent.change(screen.getByLabelText(t.comentario), { target: { value: texto } })
}

beforeEach(() => {
  montar()
})

describe.each([
  ['/entrega/1', 1],
  ['/entrega/1/capitulo/2', 2],
])('comentarios en %s', (ruta, n) => {
  it('sin aprobados: no hay rótulo de lista ni items, pero el formulario sí', async () => {
    await renderEn(ruta)
    expect(screen.queryAllByRole('listitem').filter((li) => li.closest('section[aria-labelledby="comentarios-rotulo"]'))).toHaveLength(0)
    expect(screen.getByLabelText(t.nombre)).toBeTruthy()
    expect(screen.getByLabelText(t.comentario)).toBeTruthy()
    expect(screen.getByRole('button', { name: t.enviar })).toBeTruthy()
  })

  it('muestra solo los aprobados de ese capítulo', async () => {
    montar({ c1: [aprobado('Lía', 'Uno de cap1')], c2: [aprobado('Tomás', 'Dos de cap2')] })
    await renderEn(ruta)
    const propio = n === 1 ? ['Uno de cap1', 'Lía'] : ['Dos de cap2', 'Tomás']
    const ajeno = n === 1 ? 'Dos de cap2' : 'Uno de cap1'
    for (const x of propio) expect(screen.getByText(x)).toBeTruthy()
    expect(screen.queryByText(ajeno)).toBeNull()
  })

  it('un solo h1 y ningún link a /panel', async () => {
    const { container } = await renderEn(ruta)
    expect(container.querySelectorAll('h1')).toHaveLength(1)
    expect(container.querySelectorAll('a[href^="/panel"]')).toHaveLength(0)
  })

  it('manda POST /api/comentarios con {capitulo, nombre, texto, sitio} y avisa', async () => {
    const envios = montar()
    await renderEn(ruta)
    escribir('Lía', 'Qué lindo')
    fireEvent.click(screen.getByRole('button', { name: t.enviar }))
    expect(await screen.findByText(t.gracias)).toBeTruthy()
    expect(envios).toHaveLength(1)
    expect(envios[0].ruta).toBe('/api/comentarios')
    expect(envios[0].opciones.headers['Content-Type']).toBe('application/json')
    expect(envios[0].cuerpo).toEqual({ capitulo: ID[n], nombre: 'Lía', texto: 'Qué lindo', sitio: '' })
  })
})

describe('texto plano', () => {
  it('HTML y Markdown aparecen literales y se respetan los saltos de línea', async () => {
    const raro = '<b>hola</b> <script>x()</script> *cursiva*\nsegunda línea'
    montar({ c2: [aprobado('Ana', raro)] })
    const { container } = await renderEn('/entrega/1/capitulo/2')
    const p = screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === raro)
    expect(p.children).toHaveLength(0)
    expect(p.className).toContain('whitespace-pre-line')
    const seccion = container.querySelector('section[aria-labelledby="comentarios-rotulo"]')
    expect(seccion.querySelector('b')).toBeNull()
    expect(seccion.querySelector('script')).toBeNull()
    expect(seccion.querySelector('em')).toBeNull()
  })
})

describe('formulario', () => {
  it('textos exactos y límites', async () => {
    const { container } = await renderEn('/entrega/1/capitulo/2')
    expect(screen.getByText('Comentarios')).toBeTruthy()
    expect(screen.getByText('Dejale un comentario a Abril')).toBeTruthy()
    expect(screen.getByLabelText('Nombre o seudónimo').maxLength).toBe(60)
    expect(screen.getByLabelText('Comentario').maxLength).toBe(2000)
    const controles = container.querySelectorAll('section[aria-labelledby="comentarios-rotulo"] input[name="nombre"], textarea, button[type="submit"]')
    expect(controles.length).toBe(3)
    for (const c of controles) {
      expect(c.className).toContain('min-h-11')
      expect(c.className).not.toMatch(/rounded-(?!none)|shadow/)
    }
  })

  it('campo trampa fuera de pantalla, no enfocable y aria-hidden', async () => {
    const { container } = await renderEn('/entrega/1/capitulo/2')
    const trampa = container.querySelector('input[name="sitio"]')
    expect(trampa).toBeTruthy()
    expect(trampa.tabIndex).toBe(-1)
    expect(trampa.closest('[aria-hidden="true"]')).toBeTruthy()
    expect(trampa.closest('[aria-hidden="true"]').className).toMatch(/-left-\[/)
  })

  it('400 y 429 muestran el mensaje del servidor y conservan lo escrito', async () => {
    for (const [estado, msg] of [
      [400, 'Mensaje del servidor 400'],
      [429, 'Mensaje del servidor 429'],
    ]) {
      montar({ post: () => respuesta(estado, { error: msg }) })
      const { unmount } = await renderEn('/entrega/1/capitulo/2')
      escribir('Lía', 'Texto largo')
      fireEvent.click(screen.getByRole('button', { name: t.enviar }))
      expect((await screen.findByRole('alert')).textContent).toBe(msg)
      expect(screen.getByLabelText(t.nombre).value).toBe('Lía')
      expect(screen.getByLabelText(t.comentario).value).toBe('Texto largo')
      expect(screen.queryByText(t.gracias)).toBeNull()
      unmount()
    }
  })

  it('error de red muestra el texto genérico y conserva lo escrito', async () => {
    montar({
      post: () => {
        throw new TypeError('network')
      },
    })
    await renderEn('/entrega/1/capitulo/2')
    escribir('Lía', 'Hola')
    fireEvent.click(screen.getByRole('button', { name: t.enviar }))
    expect((await screen.findByRole('alert')).textContent).toBe('No se pudo mandar. Probá de nuevo en un rato.')
    expect(screen.getByLabelText(t.comentario).value).toBe('Hola')
  })

  it('mientras manda, el botón dice "Enviando…" y está deshabilitado', async () => {
    let soltar
    montar({ post: () => new Promise((r) => (soltar = () => r(new Response('{}', { status: 202 })))) })
    await renderEn('/entrega/1/capitulo/2')
    escribir('Lía', 'Hola')
    fireEvent.click(screen.getByRole('button', { name: t.enviar }))
    const boton = await screen.findByRole('button', { name: 'Enviando…' })
    expect(boton.disabled).toBe(true)
    soltar()
    await waitFor(() => expect(screen.getByText(t.gracias)).toBeTruthy())
  })
})
