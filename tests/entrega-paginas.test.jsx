import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { readFileSync } from 'node:fs'
import App from '../src/App.jsx'

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}

function renderEn(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
    </MemoryRouter>,
  )
}
const ubic = () => screen.getByTestId('ubicacion').textContent

afterEach(() => vi.restoreAllMocks())

describe('Un capítulo por página: navegación', () => {
  it('el índice lleva a /entrega/1/capitulo/1, 2 y 3', () => {
    for (const n of [1, 2, 3]) {
      const { unmount } = renderEn('/entrega/1')
      const nav = screen.getByRole('navigation', { name: 'En esta entrega' })
      fireEvent.click(within(nav).getByText(`Capítulo ${n}`))
      expect(ubic()).toBe(`/entrega/1/capitulo/${n}`)
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(String(n))
      unmount()
    }
  })

  it('1 y 2 terminan en "Continúa en el capítulo N →" hacia la siguiente', () => {
    for (const n of [1, 2]) {
      renderEn(`/entrega/1/capitulo/${n}`)
      const a = screen.getByRole('link', { name: `Continúa en el capítulo ${n + 1} →` })
      expect(a).toHaveAttribute('href', `/entrega/1/capitulo/${n + 1}`)
      expect(a.textContent).toBe(`Continúa en el capítulo ${n + 1} →`)
      cleanupAll()
    }
  })

  it('el link "Continúa" tiene objetivo táctil de al menos 44px (min-h-11)', () => {
    renderEn('/entrega/1/capitulo/1')
    const a = screen.getByRole('link', { name: /Continúa en el capítulo 2/ })
    expect(a.className).toMatch(/min-h-11/)
  })

  it('al seguir el link se llega al siguiente capítulo y se llama a scrollTo(0, 0)', () => {
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderEn('/entrega/1/capitulo/1')
    spy.mockClear()
    fireEvent.click(screen.getByRole('link', { name: /Continúa en el capítulo 2/ }))
    expect(ubic()).toBe('/entrega/1/capitulo/2')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('2')
    expect(spy).toHaveBeenCalledWith(0, 0)
  })

  it('el pie del capítulo tiene 96px de aire arriba (mt-24) en los capítulos 1, 2 y 3', () => {
    for (const n of [1, 2, 3]) {
      const { unmount } = renderEn(`/entrega/1/capitulo/${n}`)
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

  it('un solo h1 en la entrega y en cada capítulo', () => {
    for (const r of ['/entrega/1', '/entrega/1/capitulo/1', '/entrega/1/capitulo/2', '/entrega/1/capitulo/3']) {
      const { unmount } = renderEn(r)
      expect(screen.getAllByRole('heading', { level: 1 }), r).toHaveLength(1)
      unmount()
    }
  })

  it('título de la pestaña "Capítulo N · Entrega I · Acantilado"', () => {
    for (const n of [1, 2, 3]) {
      const { unmount } = renderEn(`/entrega/1/capitulo/${n}`)
      expect(document.title).toBe(`Capítulo ${n} · Entrega I · Acantilado`)
      unmount()
    }
  })

  it('la barra superior está en la página de capítulo', () => {
    renderEn('/entrega/1/capitulo/2')
    expect(screen.getByText('Entrega I')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Acantilado' })).toHaveAttribute('href', '/')
  })

  it('capítulo inexistente redirige a /entrega/1', () => {
    renderEn('/entrega/1/capitulo/9')
    expect(ubic()).toBe('/entrega/1')
    expect(screen.getByRole('navigation', { name: 'En esta entrega' })).toBeInTheDocument()
  })

  it('entrega no publicada o inexistente redirige a /', () => {
    for (const r of ['/entrega/2/capitulo/1', '/entrega/99/capitulo/1']) {
      const { unmount } = renderEn(r)
      expect(ubic(), r).toBe('/')
      unmount()
    }
  })

  it('/capitulo/3 (QR viejo) sigue terminando en / y _redirects no cambió', () => {
    renderEn('/capitulo/3')
    expect(ubic()).toBe('/')
    const r = readFileSync('public/_redirects', 'utf8').replace(/\r\n?/g, '\n').trim()
    expect(r).toBe('/capitulo/*  /  302\n/*           /index.html  200')
  })
})

function cleanupAll() {
  document.body.innerHTML = ''
}
