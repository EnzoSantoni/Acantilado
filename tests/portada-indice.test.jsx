import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Portada from '../src/pages/Portada.jsx'
import { textos } from '../src/data/textos.js'
import { esperarCarga, instalarApi } from './ayuda/api-simulada.js'

beforeEach(() => {
  instalarApi()
})


async function renderPortada() {
  const r = render(
    <MemoryRouter>
      <Portada />
    </MemoryRouter>,
  )
  await esperarCarga()
  return r
}

function listaIndice() {
  const h = screen.getByRole('heading', { level: 2, name: 'Las entregas' })
  return within(h.closest('section')).getByRole('list')
}

describe('textos.js: índice (spec)', () => {
  it('textos nuevos exactos', async () => {
    expect(textos.entregasTitulo).toBe('Las entregas')
    expect(textos.entregaProxima).toBe('Todavía no publicada')
    expect(textos.entregaSinEscribir).toBe('Todavía no escrita')
  })
})

describe('Portada: índice de entregas', () => {
  it('tiene el título de sección "Las entregas"', async () => {
    await renderPortada()
    expect(screen.getByRole('heading', { level: 2, name: 'Las entregas' })).toBeInTheDocument()
  })

  it('tiene tres filas con romanos I, II y III', async () => {
    await renderPortada()
    const items = within(listaIndice()).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('I')
    expect(within(items[1]).getByText('II')).toBeInTheDocument()
    expect(within(items[2]).getByText('III')).toBeInTheDocument()
  })

  it('la fila I es un link a /entrega/1 con título, subtítulo y fecha exactos', async () => {
    await renderPortada()
    const link = screen.getByRole('link', { name: /La luz en el acantilado/ })
    expect(link).toHaveAttribute('href', '/entrega/1')
    expect(link).toHaveTextContent('I')
    expect(link).toHaveTextContent('Capítulos 1 a 3 · 10 minutos de lectura')
    expect(link).toHaveTextContent('19 de diciembre')
    expect(link.textContent).not.toMatch(/2026/)
  })

  it('la fila publicada tiene objetivo táctil de al menos 44px (min-h-11)', async () => {
    await renderPortada()
    const link = screen.getByRole('link', { name: /La luz en el acantilado/ })
    expect(link.className).toMatch(/min-h-(11|12|14|\[(4[4-9]|[5-9]\d)px\])/)
  })

  it('II y III no son links y dicen "Todavía no publicada" con su mes', async () => {
    await renderPortada()
    const items = within(listaIndice()).getAllByRole('listitem')
    for (const [i, mes] of [
      [1, 'Febrero'],
      [2, 'Marzo'],
    ]) {
      expect(within(items[i]).queryByRole('link')).toBeNull()
      expect(items[i]).toHaveTextContent('Todavía no publicada')
      expect(items[i]).toHaveTextContent(mes)
    }
    expect(screen.getAllByRole('link').filter((a) => a.getAttribute('href') === '/entrega/1')).toHaveLength(1)
  })

  // docs/portada.md: sin título, la fila muestra el rango como título (GET /api/portada lo manda).
  it('II y III, sin título, muestran su rango como título (docs/portada.md)', async () => {
    await renderPortada()
    const items = within(listaIndice()).getAllByRole('listitem')
    expect(items[1]).toHaveTextContent('Capítulos 4 a 6')
    expect(items[2]).toHaveTextContent('Capítulos 7 a 9')
  })

  it('no aparece "sorteo"', async () => {
    const { container } = await renderPortada()
    expect(container.textContent).not.toMatch(/sorteo/i)
  })
})
