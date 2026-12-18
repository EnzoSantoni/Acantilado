import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Portada from '../src/pages/Portada.jsx'
import { textos } from '../src/data/textos.js'
import { esperarCarga, instalarApi } from './ayuda/api-simulada.js'

beforeEach(() => {
  instalarApi()
})


const LINEA = 'Novela por entregas · Buenos Aires · 2026'
const FRASE = 'Una novela que se publica por entregas, mientras se escribe.'
const P1 =
  'En el siglo XIX las novelas no salían terminadas. Salían por entregas, un cuaderno por vez, y se leían mientras el autor todavía las estaba escribiendo. Así se publicaron casi todas las que hoy están en los estantes.'
const P2_RESTO =
  ' sale igual. Acá abajo está la primera entrega, completa. Las siguientes aparecen en esta misma página, y aviso por Instagram cuando hay una nueva.'

async function renderPortada() {
  const r = render(
    <MemoryRouter>
      <Portada />
    </MemoryRouter>,
  )
  await esperarCarga()
  return r
}

describe('textos.js (spec)', () => {
  it('lineaSuperior y frase coinciden exactos', async () => {
    expect(textos.lineaSuperior).toBe(LINEA)
    expect(textos.frase).toBe(FRASE)
  })

  it('los dos párrafos del concepto coinciden exactos', async () => {
    expect(textos.concepto).toEqual([P1, '*Acantilado*' + P2_RESTO])
  })
})

describe('Portada: encabezado y concepto', () => {
  it('muestra línea superior, autora y frase', async () => {
    await renderPortada()
    expect(screen.getByText(LINEA)).toBeInTheDocument()
    expect(screen.getByText('Abril Novoa')).toBeInTheDocument()
    expect(screen.getByText(FRASE)).toBeInTheDocument()
  })

  it('el <header> contiene el h1, la autora y la frase', async () => {
    const { container } = await renderPortada()
    const header = container.querySelector('header')
    expect(header).not.toBeNull()
    expect(header.querySelector('h1')).toHaveTextContent('Acantilado')
    expect(header).toHaveTextContent('Abril Novoa')
    expect(header).toHaveTextContent(FRASE)
  })

  it('hay un solo h1 con el título', async () => {
    await renderPortada()
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent('Acantilado')
  })

  it('primer párrafo exacto', async () => {
    await renderPortada()
    expect(screen.getByText(P1)).toBeInTheDocument()
  })

  it('segundo párrafo: Acantilado en un <em> y el resto exacto', async () => {
    const { container } = await renderPortada()
    const ems = [...container.querySelectorAll('em')]
    const em = ems.find((e) => e.textContent === 'Acantilado')
    expect(em).toBeTruthy()
    const p = em.closest('p')
    expect(p.textContent).toBe('Acantilado' + P2_RESTO)
    expect(p.querySelectorAll('em')).toHaveLength(1)
  })

  it('no aparece "No está terminada" ni "sorteo"', async () => {
    const { container } = await renderPortada()
    expect(container.textContent).not.toMatch(/No está terminada/i)
    expect(container.textContent).not.toMatch(/sorteo/i)
  })

  it('no se renderiza HTML crudo desde el Markdown', async () => {
    const { container } = await renderPortada()
    expect(container.textContent).not.toMatch(/[<>]/)
    expect(container.querySelector('script')).toBeNull()
  })
})
