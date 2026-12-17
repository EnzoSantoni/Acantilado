import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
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

describe('Entrega I: barra, portadilla e índice', () => {
  it('un solo h1 con el título exacto', () => {
    renderEn('/entrega/1')
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0].textContent).toBe('La luz en el acantilado')
  })

  it('barra superior: Entrega I y link a la portada con min-h-11', () => {
    renderEn('/entrega/1')
    expect(screen.getByText('Entrega I')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: '← Acantilado' })
    expect(link).toHaveAttribute('href', '/')
    expect(link.className).toContain('min-h-11')
  })

  it('portadilla: romano y fecha exacta', () => {
    renderEn('/entrega/1')
    expect(screen.getByText('I')).toBeInTheDocument()
    expect(
      screen.getByText('Publicada el 19 de diciembre de 2026'),
    ).toBeInTheDocument()
  })

  it('índice: rótulo, links a cada capítulo y título solo en el capítulo 2', () => {
    renderEn('/entrega/1')
    const nav = screen.getByRole('navigation', { name: 'En esta entrega' })
    expect(within(nav).getByText('En esta entrega')).toBeInTheDocument()
    const links = within(nav).getAllByRole('link')
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/entrega/1/capitulo/1',
      '/entrega/1/capitulo/2',
      '/entrega/1/capitulo/3',
    ])
    expect(within(links[0]).getByText('Capítulo 1')).toBeInTheDocument()
    expect(within(links[1]).getByText('Capítulo 2')).toBeInTheDocument()
    expect(within(links[2]).getByText('Capítulo 3')).toBeInTheDocument()
    expect(links[0].textContent).toBe('Capítulo 1')
    expect(links[1].textContent).toBe('Capítulo 2La luz puede susurrarte historias')
    expect(links[2].textContent).toBe('Capítulo 3')
  })

  it('"← Acantilado" lleva a /', () => {
    renderEn('/entrega/1')
    fireEvent.click(screen.getByRole('link', { name: '← Acantilado' }))
    expect(screen.getByTestId('ubicacion').textContent).toBe('/')
    expect(screen.getByRole('heading', { name: 'Acantilado' })).toBeInTheDocument()
  })

  it('título de la pestaña en la entrega y en la portada', () => {
    renderEn('/entrega/1')
    expect(document.title).toBe('Entrega I · Acantilado')
    fireEvent.click(screen.getByRole('link', { name: '← Acantilado' }))
    expect(document.title).toBe('Acantilado — novela por entregas')
  })

  it('título de la pestaña en la portada directa', () => {
    renderEn('/')
    expect(document.title).toBe('Acantilado — novela por entregas')
  })

  it('los componentes nuevos no importan entregas.js directo', () => {
    for (const f of ['BarraSuperior', 'Portadilla', 'IndiceCapitulos']) {
      const src = readFileSync(join('src', 'components', `${f}.jsx`), 'utf8')
      expect(src).not.toMatch(/entregas(\.js)?['"]/)
    }
    expect(readdirSync(join('src', 'components'))).toContain('Portadilla.jsx')
  })
})
