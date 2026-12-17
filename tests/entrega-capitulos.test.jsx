import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const estado = vi.hoisted(() => ({ falso: null }))

vi.mock('../src/contenido/index.js', async (importOriginal) => {
  const real = await importOriginal()
  return {
    ...real,
    getEntrega: (n) => {
      const e = real.getEntrega(n)
      if (!estado.falso || !e) return e
      return estado.falso(e)
    },
    getCapitulo: (n, c) => {
      const e = real.getEntrega(n)
      if (!e) return null
      const f = estado.falso ? estado.falso(e) : e
      const i = f.capitulos.findIndex((x) => String(x.numero) === String(c))
      if (i === -1) return null
      return { entrega: f, capitulo: f.capitulos[i], siguiente: f.capitulos[i + 1] ?? null }
    },
  }
})

import App from '../src/App.jsx'

afterEach(() => {
  estado.falso = null
})

function renderEn(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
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
  it('cada página tiene su número en el h1 y es un article', () => {
    for (const n of [1, 2, 3]) {
      const { container, unmount } = cap(n)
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

  it('solo el capítulo 2 tiene título', () => {
    const c1 = cap(1)
    expect(c1.container.querySelector('article').textContent).not.toMatch(/susurrarte/i)
    c1.unmount()
    const c2 = cap(2)
    expect(c2.container.querySelector('article').textContent.toLowerCase()).toContain(
      'la luz puede susurrarte historias',
    )
    c2.unmount()
    const c3 = cap(3)
    expect(c3.container.textContent).not.toMatch(/susurrarte/i)
  })

  it('hay un ✧ por cada *** de los .md y ningún hr', () => {
    md.forEach((t, i) => {
      const { container, unmount } = cap(i + 1)
      const a = container.querySelector('article')
      expect((a.textContent.match(/✧/g) || []).length, `cap ${i + 1}`).toBe(cuentaSeparadores(t))
      expect(container.querySelectorAll('hr')).toHaveLength(0)
      unmount()
    })
    expect(md.reduce((a, t) => a + cuentaSeparadores(t), 0)).toBeGreaterThan(0)
  })

  it('la prosa llega completa: principio y final de cada .md', () => {
    md.forEach((t, i) => {
      const { container, unmount } = cap(i + 1)
      const txt = norm(container.querySelector('article').textContent)
      expect(txt).toContain(norm(fragmento(t, true)))
      expect(txt).toContain(norm(fragmento(t, false)))
      unmount()
    })
  })

  it('cada capítulo muestra tantos párrafos como bloques de texto tiene su .md', () => {
    md.forEach((t, i) => {
      const bloques = t
        .split(/\n\s*\n/)
        .map((b) => b.trim())
        .filter((b) => b && b !== '***').length
      const { container, unmount } = cap(i + 1)
      expect(container.querySelectorAll('article p').length, `cap ${i + 1}`).toBe(
        bloques + (i === 1 ? 1 : 0), // el capítulo 2 suma el párrafo del título
      )
      unmount()
    })
  })

  it('cada página muestra solo su capítulo', () => {
    md.forEach((t, i) => {
      const { container, unmount } = cap(i + 1)
      const txt = norm(container.textContent)
      expect(txt).toContain(norm(fragmento(t, true)))
      md.forEach((otro, j) => {
        if (j === i) return
        expect(txt, `cap ${i + 1} no debe tener texto del ${j + 1}`).not.toContain(norm(fragmento(otro, true)))
        expect(txt).not.toContain(norm(fragmento(otro, false)))
      })
      unmount()
    })
  })

  it('las cursivas *...* salen como em (los .md reales y un caso simulado)', () => {
    md.forEach((t, i) => {
      const n = (t.match(/(^|[^*])\*[^*\s][^*\n]*\*(?!\*)/g) || []).length
      if (n === 0) return
      const { container, unmount } = cap(i + 1)
      expect(container.querySelector('article').querySelectorAll('em').length).toBeGreaterThanOrEqual(1)
      unmount()
    })
    estado.falso = (e) => ({
      ...e,
      capitulos: e.capitulos.map((c, i) =>
        i === 0 ? { ...c, texto: 'Una palabra *cursiva* aquí.' } : c,
      ),
    })
    const { container } = cap(1)
    const em = container.querySelector('article em')
    expect(em).not.toBeNull()
    expect(em.textContent).toBe('cursiva')
  })

  it('no se renderiza HTML crudo', () => {
    estado.falso = (e) => ({
      ...e,
      capitulos: e.capitulos.map((c, i) =>
        i === 0
          ? { ...c, texto: 'Antes\n\n<script>alert(1)</script>\n\nMedio <b>x</b> fin\n\nDespués' }
          : c,
      ),
    })
    const { container } = cap(1)
    const a = container.querySelector('article')
    expect(a.querySelector('script')).toBeNull()
    expect(a.querySelector('b')).toBeNull()
    expect(container.querySelector('script')).toBeNull()
    expect(a.textContent).toContain('Antes')
    expect(a.textContent).toContain('Después')
  })
})
