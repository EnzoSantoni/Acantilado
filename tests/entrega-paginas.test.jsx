import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { readFileSync } from 'node:fs'
import App from '../src/App.jsx'
import { esperarCarga, instalarApi } from './ayuda/api-simulada.js'

beforeEach(() => {
  instalarApi()
})


function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}

async function renderEn(ruta) {
  const r = render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
    </MemoryRouter>,
  )
  await esperarCarga()
  return r
}
const ubic = () => screen.getByTestId('ubicacion').textContent

afterEach(() => vi.restoreAllMocks())

describe('Un capítulo por página: navegación', () => {
  it('el índice lleva a #cap1 (misma página), /entrega/1/capitulo/2 y 3', async () => {
    for (const n of [1, 2, 3]) {
      const { unmount } = await renderEn('/entrega/1')
      const nav = screen.getByRole('navigation', { name: 'En esta entrega' })
      const link = within(nav).getByText(`Capítulo ${n}`).closest('a')
      if (n === 1) {
        // el capítulo 1 está en la misma página
        expect(link.getAttribute('href')).toBe('#cap1')
        expect(document.getElementById('cap1')).not.toBeNull()
      } else {
        fireEvent.click(link)
        await esperarCarga()
        expect(ubic()).toBe(`/entrega/1/capitulo/${n}`)
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(String(n))
      }
      unmount()
    }
  })

  it('1 y 2 terminan en "Continúa en el capítulo N →" hacia la siguiente', async () => {
    for (const n of [1, 2]) {
      await renderEn(n === 1 ? '/entrega/1' : `/entrega/1/capitulo/${n}`)
      const a = screen.getByRole('link', { name: `Continúa en el capítulo ${n + 1} →` })
      expect(a).toHaveAttribute('href', `/entrega/1/capitulo/${n + 1}`)
      expect(a.textContent).toBe(`Continúa en el capítulo ${n + 1} →`)
      cleanupAll()
    }
  })

  it('el link "Continúa" tiene objetivo táctil de al menos 44px (min-h-11)', async () => {
    await renderEn('/entrega/1')
    const a = screen.getByRole('link', { name: /Continúa en el capítulo 2/ })
    expect(a.className).toMatch(/min-h-11/)
  })

  it('al seguir el link se llega al siguiente capítulo y se llama a scrollTo(0, 0)', async () => {
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    await renderEn('/entrega/1')
    spy.mockClear()
    fireEvent.click(screen.getByRole('link', { name: /Continúa en el capítulo 2/ }))
    await esperarCarga()
    expect(ubic()).toBe('/entrega/1/capitulo/2')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('2')
    expect(spy).toHaveBeenCalledWith(0, 0)
  })

  it('el pie del capítulo tiene 96px de aire arriba (mt-24) en los capítulos 1, 2 y 3', async () => {
    for (const n of [1, 2, 3]) {
      const { unmount } = await renderEn(n === 1 ? '/entrega/1' : `/entrega/1/capitulo/${n}`)
      let el =
        n < 3
          ? screen.getByRole('link', { name: /Continúa en el capítulo/ })
          : screen.getByText(/Fin de la entrega I/)
      let encontrado = false
      while (el && el.tagName !== 'MAIN') {
        if (el.classList.contains('mt-24')) {
          encontrado = true
          break
        }
        el = el.parentElement
      }
      expect(encontrado, `capítulo ${n}`).toBe(true)
      unmount()
    }
  })

  it('un solo h1 en la entrega y en cada capítulo', async () => {
    for (const r of ['/entrega/1', '/entrega/1/capitulo/2', '/entrega/1/capitulo/3']) {
      const { unmount } = await renderEn(r)
      expect(screen.getAllByRole('heading', { level: 1 }), r).toHaveLength(1)
      unmount()
    }
  })

  it('título de la pestaña "Capítulo N · Entrega I · Acantilado"', async () => {
    await renderEn('/entrega/1')
    expect(document.title).toBe('Entrega I · Acantilado')
    cleanupAll()
    for (const n of [2, 3]) {
      const { unmount } = await renderEn(`/entrega/1/capitulo/${n}`)
      expect(document.title).toBe(`Capítulo ${n} · Entrega I · Acantilado`)
      unmount()
    }
  })

  it('/entrega/1/capitulo/1 redirige a /entrega/1 (una sola página para el capítulo 1)', async () => {
    await renderEn('/entrega/1/capitulo/1')
    expect(ubic()).toBe('/entrega/1')
    expect(document.getElementById('cap1')).not.toBeNull()
  })

  it('/entrega/1: un solo h1 (título de la entrega), capítulo 1 en h2, sin texto de 2 y 3 ni fin', async () => {
    const { container } = await renderEn('/entrega/1')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('1')
    expect(container.querySelector('#cap1')).not.toBeNull()
    expect(container.querySelectorAll('article')).toHaveLength(1)
    expect(container.textContent).not.toContain('Fin de la entrega')
    for (const n of [2, 3]) {
      const t = readFileSync(`contenido/entrega-${1}/capitulo-${n}.md`, 'utf8').replace(/\r\n?/g, '\n')
      const l = t.split('\n').map((x) => x.trim()).find((x) => x && x !== '***' && !/[*_`<>#[\]]/.test(x))
      expect(container.textContent.replace(/\s+/g, ' ')).not.toContain(l.slice(0, 40).replace(/\s+/g, ' '))
    }
  })

  it('"Capítulo 2" y "Capítulo 3" del índice son links a sus páginas', async () => {
    await renderEn('/entrega/1')
    const nav = screen.getByRole('navigation', { name: 'En esta entrega' })
    for (const n of [2, 3]) {
      expect(within(nav).getByText(`Capítulo ${n}`).closest('a')).toHaveAttribute(
        'href',
        `/entrega/1/capitulo/${n}`,
      )
    }
  })

  it('la barra superior está en la página de capítulo', async () => {
    await renderEn('/entrega/1/capitulo/2')
    expect(screen.getByText('Entrega I')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Acantilado' })).toHaveAttribute('href', '/')
  })

  it('capítulo inexistente redirige a /entrega/1', async () => {
    await renderEn('/entrega/1/capitulo/9')
    expect(ubic()).toBe('/entrega/1')
    expect(screen.getByRole('navigation', { name: 'En esta entrega' })).toBeInTheDocument()
  })

  it('entrega no publicada o inexistente redirige a /', async () => {
    for (const r of ['/entrega/2/capitulo/1', '/entrega/99/capitulo/1']) {
      const { unmount } = await renderEn(r)
      expect(ubic(), r).toBe('/')
      unmount()
    }
  })

  it('/capitulo/3 (QR viejo) sigue terminando en / y _redirects no cambió', async () => {
    await renderEn('/capitulo/3')
    expect(ubic()).toBe('/')
    const r = readFileSync('public/_redirects', 'utf8').replace(/\r\n?/g, '\n').trim()
    expect(r).toBe('/capitulo/*  /  302\n/*           /index.html  200')
  })
})

function cleanupAll() {
  document.body.innerHTML = ''
}
