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

describe('Entrega I: capítulos desde Markdown', () => {
  it('cada capítulo está en #cap1, #cap2, #cap3 con su número', () => {
    const { container } = renderEn('/entrega/1')
    for (const n of [1, 2, 3]) {
      const el = container.querySelector(`#cap${n}`)
      expect(el, `#cap${n}`).not.toBeNull()
      expect(el.querySelector('h2').textContent).toBe(String(n))
    }
  })

  it('solo el capítulo 2 tiene título', () => {
    const { container } = renderEn('/entrega/1')
    expect(container.querySelector('#cap1').textContent).not.toMatch(/susurrarte/i)
    expect(container.querySelector('#cap2').textContent.toLowerCase()).toContain(
      'la luz puede susurrarte historias',
    )
    expect(container.querySelector('#cap3').textContent).not.toMatch(/susurrarte/i)
  })

  it('hay un ✧ por cada *** de los .md y ningún hr', () => {
    const { container } = renderEn('/entrega/1')
    md.forEach((t, i) => {
      const cap = container.querySelector(`#cap${i + 1}`)
      const esperados = cuentaSeparadores(t)
      const vistos = (cap.textContent.match(/✧/g) || []).length
      expect(vistos, `cap ${i + 1}`).toBe(esperados)
      expect(cap.querySelectorAll('hr')).toHaveLength(0)
    })
    const total = md.reduce((a, t) => a + cuentaSeparadores(t), 0)
    expect(total).toBeGreaterThan(0)
    expect(container.querySelectorAll('main hr')).toHaveLength(0)
  })

  it('la prosa llega completa: principio y final de cada .md', () => {
    const { container } = renderEn('/entrega/1')
    md.forEach((t, i) => {
      const txt = norm(container.querySelector(`#cap${i + 1}`).textContent)
      expect(txt).toContain(norm(fragmento(t, true)))
      expect(txt).toContain(norm(fragmento(t, false)))
    })
  })

  it('sigue habiendo un solo h1', () => {
    renderEn('/entrega/1')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('las cursivas *...* salen como em (los .md reales y un caso simulado)', () => {
    md.forEach((t, i) => {
      const n = (t.match(/(^|[^*])\*[^*\s][^*\n]*\*(?!\*)/g) || []).length
      if (n === 0) return
      const { container, unmount } = renderEn('/entrega/1')
      expect(container.querySelector(`#cap${i + 1}`).querySelectorAll('em').length).toBeGreaterThanOrEqual(1)
      unmount()
    })
    estado.falso = (e) => ({
      ...e,
      capitulos: e.capitulos.map((c, i) =>
        i === 0 ? { ...c, texto: 'Una palabra *cursiva* aquí.' } : c,
      ),
    })
    const { container } = renderEn('/entrega/1')
    const em = container.querySelector('#cap1 em')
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
    const { container } = renderEn('/entrega/1')
    const cap = container.querySelector('#cap1')
    expect(cap.querySelector('script')).toBeNull()
    expect(cap.querySelector('b')).toBeNull()
    expect(container.querySelector('script')).toBeNull()
    expect(cap.textContent).toContain('Antes')
    expect(cap.textContent).toContain('Después')
  })
})
