import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../src/App.jsx'

function Ubicacion() {
  const { pathname } = useLocation()
  return <output data-testid="ubicacion">{pathname}</output>
}

function renderEn(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
    </MemoryRouter>,
  )
}

describe('App', () => {
  it('renderiza la portada', () => {
    renderEn('/')
    expect(
      screen.getByRole('heading', { name: 'Acantilado' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/')
  })

  it.each(['/capitulo/1', '/capitulo/3', '/ruta-inexistente'])(
    '%s redirige a la portada',
    (ruta) => {
      renderEn(ruta)
      expect(screen.getByTestId('ubicacion').textContent).toBe('/')
      expect(
        screen.getByRole('heading', { name: 'Acantilado' }),
      ).toBeInTheDocument()
    },
  )
})
