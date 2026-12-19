import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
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

const URL_IG = 'https://www.instagram.com/abby.escritora_acantilado/'

describe('Portada: caja de Instagram', () => {
  it('título y párrafo exactos', async () => {
    await renderPortada()
    expect(screen.getByRole('heading', { level: 2, name: 'Cómo enterarte de la próxima' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Aviso cada entrega nueva por Instagram, y ahí voy contando cómo avanza lo que falta escribir.',
      ),
    ).toBeInTheDocument()
  })

  it('hay un solo botón de Instagram, con el link correcto y pestaña nueva', async () => {
    await renderPortada()
    const links = screen.getAllByRole('link').filter((a) => /instagram/i.test(a.getAttribute('href')))
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', URL_IG)
    expect(links[0]).toHaveAttribute('target', '_blank')
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer')
    expect(links[0]).toHaveTextContent(/^Seguime en Instagram$/)
  })

  it('el texto viejo del botón no aparece', async () => {
    const { container } = await renderPortada()
    expect(container.textContent).not.toContain('@abby.escritora_acantilado en Instagram')
  })

  it('no hay formulario de mail', async () => {
    const { container } = await renderPortada()
    expect(container.querySelector('form')).toBeNull()
    expect(container.querySelector('input')).toBeNull()
  })
})

describe('Portada: Dónde salió a la calle', () => {
  it('título y sección con id="calle"', async () => {
    const { container } = await renderPortada()
    const h = screen.getByRole('heading', { level: 2, name: 'Dónde salió a la calle' })
    expect(h).toBeInTheDocument()
    const seccion = container.querySelector('#calle')
    expect(seccion).not.toBeNull()
    expect(seccion).toContainElement(h)
  })

  it('tres lugares con detalle y fecha exactos', async () => {
    const { container } = await renderPortada()
    const items = within(container.querySelector('#calle')).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Palermo y Belgrano')
    expect(items[0]).toHaveTextContent('Códigos QR pegados en la calle')
    expect(items[0]).toHaveTextContent('Nov 2026')
    expect(items[1]).toHaveTextContent('Noche de las Librerías, avenida Corrientes')
    expect(items[1]).toHaveTextContent('Entrega I · hojas numeradas 1 a 200')
    expect(items[1]).toHaveTextContent('19 dic 2026')
    expect(items[2]).toHaveTextContent('Encuentros de lectura, CABA')
    expect(items[2]).toHaveTextContent('Próximamente')
    expect(items[2].textContent).toBe('Encuentros de lectura, CABAPróximamente')
  })

  it('sin números romanos y sin links en las filas', async () => {
    const { container } = await renderPortada()
    const calle = container.querySelector('#calle')
    expect(within(calle).queryByRole('link')).toBeNull()
    for (const it of within(calle).getAllByRole('listitem')) {
      expect(it.textContent).not.toMatch(/^(I|II|III)(?![a-zA-Záéíóú])/)
    }
  })

  it('línea de cierre exacta', async () => {
    await renderPortada()
    expect(
      screen.getByText(
        'Si tenés una de esas hojas numeradas en la mano, tu ejemplar salió de alguna de estas noches.',
      ),
    ).toBeInTheDocument()
  })

})

describe('Portada: pie y estructura', () => {
  it('pie con el texto exacto', async () => {
    await renderPortada()
    const pie = screen.getByRole('contentinfo')
    expect(pie.textContent).toBe('Registrada en la Dirección Nacional del Derecho de Autor.')
  })

  it('un solo h1 y dos listas', async () => {
    await renderPortada()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getAllByRole('list')).toHaveLength(2)
  })

  it('no aparece "sorteo"', async () => {
    const { container } = await renderPortada()
    expect(container.textContent).not.toMatch(/sorteo/i)
  })
})

describe('Portada: lugares desde la API', () => {
  it('lista los tres lugares, en orden, con detalle y fecha', async () => {
    const { container } = await renderPortada()
    const items = within(container.querySelector('#calle')).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Palermo y Belgrano')
    expect(items[0]).toHaveTextContent('Códigos QR pegados en la calle')
    expect(items[0]).toHaveTextContent('Nov 2026')
    expect(items[1]).toHaveTextContent('Noche de las Librerías, avenida Corrientes')
    expect(items[1]).toHaveTextContent('Entrega I · hojas numeradas 1 a 200')
    expect(items[1]).toHaveTextContent('19 dic 2026')
    expect(items[2]).toHaveTextContent('Encuentros de lectura, CABA')
    expect(items[2]).toHaveTextContent('Próximamente')
  })

  it('textos fijos exactos', async () => {
    expect(textos.lugaresTitulo).toBe('Dónde salió a la calle')
    expect(textos.pieDerechoAutor).toBe('Registrada en la Dirección Nacional del Derecho de Autor.')
    expect(textos.instagramUrl).toBe(URL_IG)
  })

  it('ningún componente ni página importa data/entregas directo', async () => {
    const archivos = []
    const recorrer = (dir) => {
      for (const n of readdirSync(dir)) {
        const p = join(dir, n)
        if (statSync(p).isDirectory()) recorrer(p)
        else if (/\.jsx?$/.test(n)) archivos.push(p)
      }
    }
    recorrer('src/components')
    recorrer('src/pages')
    expect(archivos.length).toBeGreaterThan(0)
    for (const f of archivos) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/data\/entregas/)
    }
  })
})

describe('Portada: línea de introducción de "Dónde salió a la calle"', () => {
  const TEXTO = 'Acantilado se reparte en mano. Estos son los lugares donde estuvo.'

  it('aparece una sola vez, dentro de #calle, entre el título y la lista', async () => {
    const { container } = await renderPortada()
    const norm = (s) => s.replace(/\s+/g, ' ').trim()
    const ps = [...container.querySelectorAll('p')].filter((p) => norm(p.textContent) === TEXTO)
    expect(ps).toHaveLength(1)
    expect(container.textContent.split('se reparte en mano').length - 1).toBe(1)
    const calle = container.querySelector('#calle')
    const p = ps[0]
    expect(calle).toContainElement(p)
    const h = within(calle).getByRole('heading', { level: 2 })
    const ul = calle.querySelector('ul')
    expect(h.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(p.compareDocumentPosition(ul) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('"Acantilado" va en cursiva y los asteriscos no se ven', async () => {
    const { container } = await renderPortada()
    const em = container.querySelector('#calle p em')
    expect(em).not.toBeNull()
    expect(em).toHaveTextContent(/^Acantilado$/)
    expect(container.querySelector('#calle').textContent).not.toContain('*')
  })

  it('el párrafo tiene 19px, interlineado 1.7, color parrafo y mb-5', async () => {
    const { container } = await renderPortada()
    const p = container.querySelector('#calle p em').closest('p')
    expect(p).toHaveClass('text-[19px]', 'leading-[1.7]', 'text-parrafo', 'mb-5')
  })

  it('el cierre y las filas siguen iguales', async () => {
    const { container } = await renderPortada()
    const calle = container.querySelector('#calle')
    expect(within(calle).getAllByRole('listitem')).toHaveLength(3)
    expect(calle).toHaveTextContent(textos.lugaresCierre)
    expect(textos.lugaresIntro).toBe('*Acantilado* se reparte en mano. Estos son los lugares donde estuvo.')
  })
})
