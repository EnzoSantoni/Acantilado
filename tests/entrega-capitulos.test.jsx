import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import App from '../src/App.jsx'
import { capituloI, esperarCarga, instalarApi, rutasEntregaI } from './ayuda/api-simulada.js'

beforeEach(() => {
  instalarApi()
})

// Cambia el texto que la API simulada devuelve para el capítulo 1.
function conTextoCap1(texto) {
  instalarApi({ ...rutasEntregaI(), '/api/entregas/1/capitulos/1': { ...capituloI(1), texto } })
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

const md = [1, 2, 3].map((n) =>
  readFileSync(join('contenido', 'entrega-1', `capitulo-${n}.md`), 'utf8').replace(
    /\r\n?/g,
    '\n',
  ),
)

const cuentaSeparadores = (t) => t.split('\n').filter((l) => l.trim() === '***').length

function fragmento(t, desdeInicio) {
  const lineas = t
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && l !== '***' && !/[*_`<>#[\]]/.test(l))
  const l = desdeInicio ? lineas[0] : lineas[lineas.length - 1]
  return desdeInicio ? l.slice(0, 40) : l.slice(-40)
}

const norm = (s) => s.replace(/\s+/g, ' ')

// El capítulo 1 vive en /entrega/1; los demás, en su propia página.
const cap = (n) => renderEn(n === 1 ? '/entrega/1' : `/entrega/1/capitulo/${n}`)

describe('Entrega I: capítulos desde Markdown, una página por capítulo', () => {
  it('cada página tiene su número en el h1 y es un article', async () => {
    for (const n of [1, 2, 3]) {
      const { container, unmount } = await cap(n)
      const h1s = screen.getAllByRole('heading', { level: 1 })
      expect(h1s).toHaveLength(1)
      if (n === 1) {
        expect(h1s[0].textContent).not.toBe('1')
        const h2 = container.querySelector('article h2')
        expect(h2.textContent).toBe('1')
      } else {
        expect(h1s[0].textContent).toBe(String(n))
      }
      expect(container.querySelectorAll('article')).toHaveLength(1)
      unmount()
    }
  })

  it('solo el capítulo 2 tiene título', async () => {
    const c1 = await cap(1)
    expect(c1.container.querySelector('article').textContent).not.toMatch(/susurrarte/i)
    c1.unmount()
    const c2 = await cap(2)
    expect(c2.container.querySelector('article').textContent.toLowerCase()).toContain(
      'la luz puede susurrarte historias',
    )
    c2.unmount()
    const c3 = await cap(3)
    expect(c3.container.textContent).not.toMatch(/susurrarte/i)
  })

  it('hay un ✧ por cada *** de los .md y ningún hr', async () => {
    for (const [i, t] of md.entries()) {
      const { container, unmount } = await cap(i + 1)
      const a = container.querySelector('article')
      expect((a.textContent.match(/✧/g) || []).length, `cap ${i + 1}`).toBe(cuentaSeparadores(t))
      expect(container.querySelectorAll('hr')).toHaveLength(0)
      unmount()
    }
    expect(md.reduce((a, t) => a + cuentaSeparadores(t), 0)).toBeGreaterThan(0)
  })

  it('la prosa llega completa: principio y final de cada .md', async () => {
    for (const [i, t] of md.entries()) {
      const { container, unmount } = await cap(i + 1)
      const txt = norm(container.querySelector('article').textContent)
      expect(txt).toContain(norm(fragmento(t, true)))
      expect(txt).toContain(norm(fragmento(t, false)))
      unmount()
    }
  })

  it('cada capítulo muestra tantos párrafos como bloques de texto tiene su .md', async () => {
    for (const [i, t] of md.entries()) {
      const bloques = t
        .split(/\n\s*\n/)
        .map((b) => b.trim())
        .filter((b) => b && b !== '***').length
      const { container, unmount } = await cap(i + 1)
      expect(container.querySelectorAll('article p').length, `cap ${i + 1}`).toBe(
        bloques + (i === 1 ? 1 : 0), // el capítulo 2 suma el párrafo del título
      )
      unmount()
    }
  })

  it('cada página muestra solo su capítulo', async () => {
    for (const [i, t] of md.entries()) {
      const { container, unmount } = await cap(i + 1)
      const txt = norm(container.textContent)
      expect(txt).toContain(norm(fragmento(t, true)))
      md.forEach((otro, j) => {
        if (j === i) return
        expect(txt, `cap ${i + 1} no debe tener texto del ${j + 1}`).not.toContain(norm(fragmento(otro, true)))
        expect(txt).not.toContain(norm(fragmento(otro, false)))
      })
      unmount()
    }
  })

  it('las cursivas *...* salen como em (los .md reales y un caso simulado)', async () => {
    for (const [i, t] of md.entries()) {
      const n = (t.match(/(^|[^*])\*[^*\s][^*\n]*\*(?!\*)/g) || []).length
      if (n === 0) continue
      const { container, unmount } = await cap(i + 1)
      expect(container.querySelector('article').querySelectorAll('em').length).toBeGreaterThanOrEqual(1)
      unmount()
    }
    conTextoCap1('Una palabra *cursiva* aquí.')
    const { container } = await cap(1)
    const em = container.querySelector('article em')
    expect(em).not.toBeNull()
    expect(em.textContent).toBe('cursiva')
  })

  it('no se renderiza HTML crudo', async () => {
    conTextoCap1('Antes\n\n<script>alert(1)</script>\n\nMedio <b>x</b> fin\n\nDespués')
    const { container } = await cap(1)
    const a = container.querySelector('article')
    expect(a.querySelector('script')).toBeNull()
    expect(a.querySelector('b')).toBeNull()
    expect(container.querySelector('script')).toBeNull()
    expect(a.textContent).toContain('Antes')
    expect(a.textContent).toContain('Después')
  })
})
