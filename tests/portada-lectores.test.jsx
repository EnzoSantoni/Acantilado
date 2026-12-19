import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Portada from '../src/pages/Portada.jsx'
import { textos } from '../src/data/textos.js'
import { esperarCarga, instalarApi, portadaEntregaI, rutasEntregaI } from './ayuda/api-simulada.js'

const dest = (i, extra = {}) => ({
  nombre: `Lector${i}`,
  texto: `Comentario número ${i}`,
  capitulo: { numero: 2, entrega: 1, primero: false },
  ...extra,
})

function montar(destacados) {
  instalarApi({ ...rutasEntregaI(), '/api/portada': { ...portadaEntregaI(), destacados } })
}

async function renderPortada() {
  const r = render(
    <MemoryRouter>
      <Portada />
    </MemoryRouter>,
  )
  await esperarCarga()
  return r
}

const titulo = () => screen.queryByRole('heading', { level: 2, name: 'Lo que dicen los lectores' })

beforeEach(() => montar([]))

describe('Portada: Lo que dicen los lectores', () => {
  it('el texto del título es el de la spec', () => {
    expect(textos.lectoresTitulo).toBe('Lo que dicen los lectores')
  })

  it('sin destacados la sección no aparece', async () => {
    await renderPortada()
    expect(titulo()).toBeNull()
    expect(screen.queryByText(/Lo que dicen/)).toBeNull()
  })

  it('con destacados sale entre "Las entregas" y la caja, con un solo h1', async () => {
    montar([dest(1)])
    const { container } = await renderPortada()
    expect(titulo()).toBeInTheDocument()
    const entregas = screen.getByRole('heading', { level: 2, name: 'Las entregas' })
    const caja = screen.getByText(textos.instagramCaja.titulo)
    const antes = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    expect(antes(entregas, titulo())).toBe(true)
    expect(antes(titulo(), caja)).toBe(true)
    expect(container.querySelectorAll('h1')).toHaveLength(1)
  })

  it('como mucho 6, en el orden que manda la API', async () => {
    montar([1, 2, 3, 4, 5, 6, 7, 8].map((i) => dest(i)))
    await renderPortada()
    const items = within(titulo().closest('section')).getAllByRole('listitem')
    expect(items).toHaveLength(6)
    expect(items[0]).toHaveTextContent('Comentario número 1')
    expect(items[5]).toHaveTextContent('Comentario número 6')
    expect(screen.queryByText('Comentario número 7')).toBeNull()
  })

  it('muestra texto, nombre y "Capítulo N" separados por " · "', async () => {
    montar([dest(1, { nombre: 'Marina', capitulo: { numero: 3, entrega: 1, primero: false } })])
    await renderPortada()
    const item = within(titulo().closest('section')).getByRole('listitem')
    expect(item).toHaveTextContent('Comentario número 1')
    expect(item).toHaveTextContent('Marina · Capítulo 3')
  })

  it('el texto va en cursiva', async () => {
    montar([dest(1)])
    await renderPortada()
    expect(screen.getByText('Comentario número 1').className).toMatch(/\bitalic\b/)
  })

  it('es texto plano: <b> y <script> salen literales', async () => {
    montar([dest(1, { nombre: '<i>Ana</i>', texto: 'Hola <b>negrita</b> <script>alert(1)</script>' })])
    const { container } = await renderPortada()
    const sec = titulo().closest('section')
    expect(sec).toHaveTextContent('Hola <b>negrita</b> <script>alert(1)</script>')
    expect(sec).toHaveTextContent('<i>Ana</i>')
    expect(sec.querySelector('b, script, i')).toBeNull()
    expect(container.querySelectorAll('script')).toHaveLength(0)
  })

  it('el link va a /entrega/:n#cap1 si es el primero, y a /entrega/:n/capitulo/:c si no', async () => {
    montar([
      dest(1, { capitulo: { numero: 1, entrega: 1, primero: true } }),
      dest(2, { capitulo: { numero: 2, entrega: 1, primero: false } }),
      dest(3, { capitulo: { numero: 5, entrega: 2, primero: true } }),
      dest(4, { capitulo: { numero: 6, entrega: 2, primero: false } }),
    ])
    await renderPortada()
    const links = within(titulo().closest('section')).getAllByRole('link')
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/entrega/1#cap1',
      '/entrega/1/capitulo/2',
      '/entrega/2#cap1',
      '/entrega/2/capitulo/6',
    ])
    expect(links.map((l) => l.textContent)).toEqual(['Capítulo 1', 'Capítulo 2', 'Capítulo 5', 'Capítulo 6'])
  })
})
