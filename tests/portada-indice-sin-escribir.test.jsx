import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

vi.mock('../src/contenido', () => ({
  getEntregas: () => [
    { numero: 1, titulo: 'Uno', estado: 'publicada', fechaCorta: '1 de enero', mesPrevisto: null, rango: 'Capítulos 1 a 3', lectura: '10 minutos de lectura' },
    { numero: 2, titulo: null, estado: 'sin-escribir', fechaCorta: null, mesPrevisto: 'Abril', rango: 'Capítulos 4 a 6', lectura: null },
  ],
}))

import IndiceEntregas from '../src/components/IndiceEntregas.jsx'

describe('IndiceEntregas: estado sin-escribir', () => {
  it('muestra "Todavía no escrita", el mes y no es link', () => {
    render(
      <MemoryRouter>
        <IndiceEntregas />
      </MemoryRouter>,
    )
    const fila = screen.getByText('Todavía no escrita').closest('li')
    expect(fila).toHaveTextContent('II')
    expect(fila).toHaveTextContent('Capítulos 4 a 6')
    expect(fila).toHaveTextContent('Abril')
    expect(fila.querySelector('a')).toBeNull()
    expect(screen.queryByText('Todavía no publicada')).toBeNull()
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
})
