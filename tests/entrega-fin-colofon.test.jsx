import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../src/App.jsx'
import Portada from '../src/pages/Portada.jsx'
import { textos } from '../src/data/textos.js'
import { esperarCarga, instalarApi } from './ayuda/api-simulada.js'

beforeEach(() => {
  instalarApi()
})


const URL_IG = 'https://www.instagram.com/abby.escritora_acantilado/'
const CIERRE_1 = 'Hasta acá llega lo que está escrito. La segunda entrega sale en febrero, en esta misma página.'
const CIERRE_2 = 'Aviso cuando esté, y mientras tanto voy contando cómo avanza lo que falta.'
const COLOFON =
  'Para anunciar esta entrega se imprimieron doscientas hojas numeradas, cada una con un fragmento, repartidas en mano en la Noche de las Librerías, avenida Corrientes, el 19 de diciembre de 2026.'

async function renderEn(ruta) {
  const r = render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
  await esperarCarga()
  return r
}

let scrollSpy
beforeEach(() => {
  scrollSpy = vi.fn()
  Element.prototype.scrollIntoView = scrollSpy
})
afterEach(() => {
  delete Element.prototype.scrollIntoView
})

const FIN = '/entrega/1/capitulo/3'

describe('Entrega I: fin de la entrega y colofón (capítulo 3)', () => {
  it('rótulo y las dos líneas del cierre exactas', async () => {
    await renderEn(FIN)
    expect(screen.getByText('Fin de la entrega I')).toBeInTheDocument()
    expect(screen.getByText(CIERRE_1)).toBeInTheDocument()
    expect(screen.getByText(CIERRE_2)).toBeInTheDocument()
  })

  it('colofón exacto', async () => {
    await renderEn(FIN)
    expect(screen.getByText(COLOFON)).toBeInTheDocument()
  })

  it('un solo botón de Instagram con el link correcto', async () => {
    await renderEn(FIN)
    const links = screen.getAllByRole('link').filter((a) => /instagram/i.test(a.getAttribute('href')))
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', URL_IG)
    expect(links[0]).toHaveAttribute('target', '_blank')
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer')
    expect(links[0]).toHaveTextContent(/^Seguime en Instagram$/)
  })

  it('el texto viejo del botón no aparece en ninguna página', async () => {
    for (const r of ['/', '/entrega/1', '/entrega/1/capitulo/1', '/entrega/1/capitulo/2', FIN]) {
      const { container, unmount } = await renderEn(r)
      expect(container.textContent).not.toContain('@abby.escritora_acantilado en Instagram')
      unmount()
    }
  })

  it('"Volver al índice de entregas" lleva a /', async () => {
    await renderEn(FIN)
    const a = screen.getByRole('link', { name: 'Volver al índice de entregas' })
    expect(a).toHaveAttribute('href', '/')
    expect(a.className).toMatch(/min-h-11/)
  })

  it('"Ver todas las noches" apunta a /#calle y tiene min-h-11', async () => {
    await renderEn(FIN)
    const a = screen.getByRole('link', { name: 'Ver todas las noches' })
    expect(a).toHaveAttribute('href', '/#calle')
    expect(a.className).toMatch(/min-h-11/)
  })

  it('click en "Ver todas las noches" llega a la portada y hace scrollIntoView sobre #calle', async () => {
    const { container } = await renderEn(FIN)
    fireEvent.click(screen.getByRole('link', { name: 'Ver todas las noches' }))
    await esperarCarga()
    expect(screen.getByRole('heading', { level: 2, name: /Dónde salió a la calle/i })).toBeInTheDocument()
    expect(container.querySelector('article')).toBeNull()
    expect(scrollSpy).toHaveBeenCalled()
    expect(scrollSpy.mock.contexts).toContain(container.querySelector('#calle'))
  })

  it('"Volver al índice de entregas" lleva a la portada sin scrollIntoView', async () => {
    await renderEn(FIN)
    fireEvent.click(screen.getByRole('link', { name: 'Volver al índice de entregas' }))
    await esperarCarga()
    expect(screen.getByRole('heading', { level: 2, name: /Dónde salió a la calle/i })).toBeInTheDocument()
    expect(scrollSpy).not.toHaveBeenCalled()
  })

  it('un solo h1', async () => {
    await renderEn(FIN)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('el texto, el fin y el colofón van en ese orden y no hay "Continúa"', async () => {
    const { container } = await renderEn(FIN)
    const fin = screen.getByText('Fin de la entrega I')
    const colofon = screen.getByText(COLOFON)
    expect(fin.compareDocumentPosition(colofon) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(container.querySelector('article').compareDocumentPosition(fin) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByText(/Continúa/)).toBeNull()
  })

  it('los capítulos 1 y 2 no tienen fin ni colofón ni Instagram', async () => {
    for (const n of [1, 2]) {
      const { container, unmount } = await renderEn(`/entrega/1/capitulo/${n}`)
      expect(container.textContent).not.toContain('Fin de la entrega')
      expect(screen.queryByText(COLOFON)).toBeNull()
      expect(container.querySelector('a[href*="instagram"]')).toBeNull()
      unmount()
    }
  })

  it('/entrega/1 muestra solo el capítulo 1: sin fin ni colofón, con "Continúa" al 2', async () => {
    const { container } = await renderEn('/entrega/1')
    expect(container.querySelectorAll('article')).toHaveLength(1)
    expect(container.textContent).not.toContain('Fin de la entrega')
    expect(screen.queryByText(COLOFON)).toBeNull()
    expect(screen.getByRole('link', { name: 'Continúa en el capítulo 2 →' })).toHaveAttribute(
      'href',
      '/entrega/1/capitulo/2',
    )
  })
})

describe('Portada: scroll al hash', () => {
  it('sin hash no llama a scrollIntoView', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Portada />
      </MemoryRouter>,
    )
    await esperarCarga()
    expect(scrollSpy).not.toHaveBeenCalled()
  })

  it('con #calle llama a scrollIntoView sobre la sección', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/#calle']}>
        <Portada />
      </MemoryRouter>,
    )
    await esperarCarga()
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy.mock.contexts[0]).toBe(container.querySelector('#calle'))
  })

  it('con un hash inexistente no rompe', async () => {
    render(
      <MemoryRouter initialEntries={['/#nada']}>
        <Portada />
      </MemoryRouter>,
    )
    await esperarCarga()
    expect(scrollSpy).not.toHaveBeenCalled()
  })
})

describe('textos.js: textos nuevos de la entrega', () => {
  it('coinciden con la spec', async () => {
    expect(textos.entrega.finDe).toBe('Fin de la entrega')
    expect(textos.entrega.volverIndice).toBe('Volver al índice de entregas')
    expect(textos.entrega.verNoches).toBe('Ver todas las noches')
  })
})
