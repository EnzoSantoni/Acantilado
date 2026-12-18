import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../src/App.jsx'
import {
  capituloI,
  entregaI,
  esperarCarga,
  instalarApi,
  portadaEntregaI,
  rutasEntregaI,
} from './ayuda/api-simulada.js'

const SALE = '2027-02-15T15:00:00.000Z' // 15 de febrero de 2027, Argentina

async function renderEn(ruta, rutas) {
  instalarApi(rutas)
  const r = render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
  await esperarCarga()
  return r
}

function esGris(el) {
  return el.className.includes('text-secundario') || !!el.closest('.text-secundario')
}

describe('src/ ya no tiene "Todavía no escrita"', () => {
  it('no aparece en los textos', async () => {
    const { textos } = await import('../src/data/textos.js')
    expect(JSON.stringify(textos)).not.toContain('Todavía no escrita')
    expect(textos.entregaSinEscribir).toBeUndefined()
  })
})

describe('Portada: entregas por estado', () => {
  it('programada: gris, sin link, título o rango, "Sale el 15 de febrero" y el mes; borrador: "Todavía no publicada"', async () => {
    const p = portadaEntregaI()
    p.entregas[1] = { numero: 2, titulo: 'Dos', estado: 'programado', publicarEn: SALE, rango: 'Capítulos 4 a 6' }
    p.entregas[2] = { numero: 3, titulo: null, estado: 'programado', publicarEn: SALE, rango: 'Capítulos 7 a 9' }
    await renderEn('/', { ...rutasEntregaI(), '/api/portada': p })
    const h = screen.getByRole('heading', { level: 2, name: 'Las entregas' })
    const items = within(within(h.closest('section')).getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    const dos = items[1]
    expect(dos.querySelector('a')).toBeNull()
    expect(dos).toHaveTextContent('II')
    expect(dos).toHaveTextContent('Dos')
    expect(dos).toHaveTextContent('Sale el 15 de febrero')
    expect(dos).toHaveTextContent('Febrero')
    expect(esGris(within(dos).getByText('Dos'))).toBe(true)
    const tres = items[2]
    expect(tres.querySelector('a')).toBeNull()
    expect(tres).toHaveTextContent('Capítulos 7 a 9')
    expect(tres).toHaveTextContent('Sale el 15 de febrero')
    expect(screen.getAllByRole('link', { name: /La luz en el acantilado/ })).toHaveLength(1)
  })

  it('no publicada: "Todavía no publicada" y el mes previsto, sin link', async () => {
    await renderEn('/')
    expect(screen.getAllByText('Todavía no publicada')).toHaveLength(2)
  })
})

function entregaConEstados() {
  const e = entregaI()
  e.capitulos = [
    { numero: 1, titulo: 'Uno', estado: 'publicado' },
    { numero: 2, estado: 'programado', publicarEn: SALE },
    { numero: 3, estado: 'borrador' },
    { numero: 4, estado: 'pausado' },
  ]
  return e
}

describe('Entrega: índice con capítulos no publicados', () => {

  beforeEach(async () => {
    const rutas = rutasEntregaI()
    rutas['/api/entregas/1'] = entregaConEstados()
    rutas['/api/entregas/1/capitulos/1'] = {
      ...capituloI(1),
      esUltimo: false,
      siguiente: { numero: 2, estado: 'programado', publicarEn: SALE },
    }
    await renderEn('/entrega/1', rutas)
  })

  it('cada estado en gris, sin link, sin título y con su texto exacto', () => {
    const nav = screen.getByRole('navigation', { name: 'En esta entrega' })
    const filas = within(nav).getAllByRole('listitem')
    expect(filas).toHaveLength(4)
    const casos = [
      [1, 'Capítulo 2', 'Sale el 15 de febrero'],
      [2, 'Capítulo 3', 'Próximamente'],
      [3, 'Capítulo 4', 'No disponible por ahora'],
    ]
    for (const [i, num, texto] of casos) {
      const fila = filas[i]
      expect(fila.querySelector('a')).toBeNull()
      expect(fila.textContent.replace(/\s+/g, " ").trim()).toBe(`${num}${texto}`)
      expect(esGris(fila.firstElementChild)).toBe(true)
    }
    expect(filas[0].querySelector('a')).not.toBeNull()
  })

  it('el pie del primer capítulo, con siguiente programado: línea gris sin link, sin fin ni colofón', () => {
    const linea = screen.getByText('El capítulo 2 sale el 15 de febrero')
    expect(linea.closest('a')).toBeNull()
    expect(esGris(linea)).toBe(true)
    expect(screen.queryByText(/Fin de la entrega/)).toBeNull()
    expect(screen.queryByText(/se imprimieron doscientas hojas/)).toBeNull()
  })
})

describe('Pie del capítulo con siguiente que no se puede leer', () => {
  it.each([
    [{ numero: 3, estado: 'borrador' }, 'El capítulo 3 todavía no está publicado'],
    [{ numero: 3, estado: 'pausado' }, 'El capítulo 3 todavía no está publicado'],
    [{ numero: 3, estado: 'programado', publicarEn: SALE }, 'El capítulo 3 sale el 15 de febrero'],
  ])('siguiente %j', async (siguiente, texto) => {
    const rutas = rutasEntregaI()
    rutas['/api/entregas/1/capitulos/2'] = { ...capituloI(2), esUltimo: false, siguiente }
    await renderEn('/entrega/1/capitulo/2', rutas)
    const linea = screen.getByText(texto)
    expect(linea.closest('a')).toBeNull()
    expect(esGris(linea)).toBe(true)
    expect(linea.closest('p').className).toContain('text-[17px]')
    expect(screen.queryByText(/Fin de la entrega/)).toBeNull()
    expect(screen.queryByText(/se imprimieron doscientas hojas/)).toBeNull()
  })

  it('con siguiente publicado hay link; fin y colofón solo en el último', async () => {
    await renderEn('/entrega/1/capitulo/2')
    expect(screen.getByRole('link', { name: /Continúa en el capítulo 3/ })).toHaveAttribute(
      'href',
      '/entrega/1/capitulo/3',
    )
    expect(screen.queryByText(/Fin de la entrega/)).toBeNull()
  })

  it('en el último: fin de la entrega y colofón', async () => {
    await renderEn('/entrega/1/capitulo/3')
    expect(screen.getByText('Fin de la entrega I')).toBeInTheDocument()
    expect(screen.getByText(/se imprimieron doscientas hojas/)).toBeInTheDocument()
  })
})

describe('Entrega cuyo primer capítulo no está publicado', () => {
  it('muestra barra, portadilla e índice, sin texto de capítulo', async () => {
    const rutas = rutasEntregaI()
    const e = entregaI()
    e.capitulos = [
      { numero: 1, estado: 'programado', publicarEn: SALE },
      { numero: 2, estado: 'borrador' },
    ]
    rutas['/api/entregas/1'] = e
    delete rutas['/api/entregas/1/capitulos/1']
    const r = await renderEn('/entrega/1', rutas)
    expect(screen.getByRole('navigation', { name: 'En esta entrega' })).toBeInTheDocument()
    expect(screen.getByText(/Entrega/)).toBeInTheDocument()
    expect(r.container.querySelector('article')).toBeNull()
    expect(screen.queryByText(/Fin de la entrega/)).toBeNull()
    expect(screen.getByText('Sale el 15 de febrero')).toBeInTheDocument()
    expect(screen.getByText('Próximamente')).toBeInTheDocument()
  })
})
