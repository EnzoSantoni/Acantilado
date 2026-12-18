import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../src/App.jsx'
import { esperarCarga, instalarApi } from './ayuda/api-simulada.js'

function Ubicacion() {
  const { pathname } = useLocation()
  return <output data-testid="ubicacion">{pathname}</output>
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

beforeEach(() => {
  instalarApi()
})

describe('App', () => {
  it('renderiza la portada', async () => {
    await renderEn('/')
    expect(
      screen.getByRole('heading', { name: 'Acantilado' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/')
  })

  it('/entrega/1 muestra la entrega y no redirige', async () => {
    await renderEn('/entrega/1')
    expect(
      screen.getByRole('heading', { level: 1, name: 'La luz en el acantilado' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('ubicacion').textContent).toBe('/entrega/1')
  })

  it.each([
    '/entrega/2',
    '/entrega/99',
    '/entrega/abc',
    '/capitulo/1',
    '/capitulo/3',
    '/ruta-inexistente',
  ])(
    '%s redirige a la portada',
    async (ruta) => {
      await renderEn(ruta)
      expect(screen.getByTestId('ubicacion').textContent).toBe('/')
      expect(
        screen.getByRole('heading', { name: 'Acantilado' }),
      ).toBeInTheDocument()
    },
  )
})
