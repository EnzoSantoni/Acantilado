import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../src/App.jsx'
import { textos } from '../src/data/textos.js'
import {
  capituloI,
  entregaI,
  esperarCarga,
  instalarApi,
  pedidos,
  portadaEntregaI,
  rutasEntregaI,
} from './ayuda/api-simulada.js'

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}

function montar(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
    </MemoryRouter>,
  )
}

async function renderEn(ruta) {
  const r = montar(ruta)
  await esperarCarga()
  return r
}

const ubic = () => screen.getByTestId('ubicacion').textContent

// Una respuesta que queda pendiente hasta que el test la suelte.
function pendiente() {
  let soltar
  const promesa = new Promise((r) => {
    soltar = r
  })
  return { promesa, soltar }
}

const RUTAS_PAGINA = ['/', '/entrega/1', '/entrega/1/capitulo/2']

describe('textos de carga (spec)', () => {
  it('son los exactos', () => {
    expect(textos.carga).toEqual({
      cargando: 'Cargando…',
      error: 'No se pudo cargar. Probá de nuevo en un rato.',
      reintentar: 'Probar de nuevo',
    })
  })
})

describe('mientras carga', () => {
  it.each(RUTAS_PAGINA)('%s muestra "Cargando…" y después el contenido', async (ruta) => {
    const { promesa, soltar } = pendiente()
    const rutas = rutasEntregaI()
    instalarApi(Object.fromEntries(Object.entries(rutas).map(([k, v]) => [k, async () => (await promesa, v)])))
    montar(ruta)
    expect(screen.getByText('Cargando…')).toBeInTheDocument()
    expect(screen.getByText('Cargando…')).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('heading')).toBeNull()
    soltar()
    await esperarCarga()
    expect(screen.queryByText('Cargando…')).toBeNull()
    expect(screen.getAllByRole('heading').length).toBeGreaterThan(0)
  })
})

describe('si la API falla', () => {
  it.each(RUTAS_PAGINA)('%s muestra el mensaje y "Probar de nuevo" vuelve a pedir', async (ruta) => {
    const buenas = rutasEntregaI()
    let rota = true
    instalarApi(
      Object.fromEntries(
        Object.entries(buenas).map(([k, v]) => [k, () => (rota ? { __estado: 500 } : v)]),
      ),
    )
    await renderEn(ruta)
    const alerta = screen.getByRole('alert')
    expect(alerta).toHaveTextContent('No se pudo cargar. Probá de nuevo en un rato.')
    expect(screen.queryByText('Cargando…')).toBeNull()
    expect(ubic()).toBe(ruta)
    const boton = screen.getByRole('button', { name: 'Probar de nuevo' })
    expect(boton.className).toMatch(/min-h-11/)

    rota = false
    fireEvent.click(boton)
    await esperarCarga()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getAllByRole('heading').length).toBeGreaterThan(0)
    expect(ubic()).toBe(ruta)
  })

  it('cada "Probar de nuevo" hace un pedido nuevo a la API', async () => {
    const espia = instalarApi({ '/api/portada': { __estado: 503 } })
    await renderEn('/')
    expect(pedidos(espia)).toEqual(['/api/portada'])
    fireEvent.click(screen.getByRole('button', { name: 'Probar de nuevo' }))
    await esperarCarga()
    expect(pedidos(espia)).toEqual(['/api/portada', '/api/portada'])
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('un error de red (fetch rechaza) también muestra el mensaje', async () => {
    instalarApi({
      '/api/portada': () => {
        throw new TypeError('Failed to fetch')
      },
    })
    await renderEn('/')
    expect(screen.getByRole('alert')).toHaveTextContent(textos.carga.error)
  })

  it('un error no redirige: el 404 sí', async () => {
    instalarApi({ '/api/entregas/1': { __estado: 500 } })
    await renderEn('/entrega/1')
    expect(ubic()).toBe('/entrega/1')
    instalarApi({})
    fireEvent.click(screen.getByRole('button', { name: 'Probar de nuevo' }))
    await esperarCarga()
    expect(ubic()).toBe('/')
  })

  it('el error no muestra detalles técnicos', async () => {
    instalarApi({ '/api/portada': { __estado: 500 } })
    const { container } = await renderEn('/')
    expect(container.textContent).not.toMatch(/500|TypeError|fetch|undefined/i)
  })
})

describe('un 404 de la API redirige como antes', () => {
  it('entrega inexistente o no publicada: a /', async () => {
    for (const ruta of ['/entrega/2', '/entrega/99', '/entrega/abc']) {
      instalarApi()
      const { unmount } = await renderEn(ruta)
      expect(ubic(), ruta).toBe('/')
      expect(screen.getByRole('heading', { name: 'Acantilado' })).toBeInTheDocument()
      unmount()
    }
  })

  it('capítulo que la API no da (404): a /entrega/n', async () => {
    for (const ruta of ['/entrega/1/capitulo/9', '/entrega/1/capitulo/abc']) {
      instalarApi()
      const { unmount } = await renderEn(ruta)
      expect(ubic(), ruta).toBe('/entrega/1')
      unmount()
    }
    // el capítulo está en el índice pero su texto da 404 (p. ej. se pausó mientras tanto)
    const rutas = rutasEntregaI()
    delete rutas['/api/entregas/1/capitulos/2']
    instalarApi(rutas)
    await renderEn('/entrega/1/capitulo/2')
    expect(ubic()).toBe('/entrega/1')
  })

  it('capítulo 1: a /entrega/1 (vive en la página de la entrega)', async () => {
    instalarApi()
    await renderEn('/entrega/1/capitulo/1')
    expect(ubic()).toBe('/entrega/1')
    expect(document.getElementById('cap1')).not.toBeNull()
  })

  it('entrega sin capítulos publicados no rompe: muestra solo la portadilla y el índice', async () => {
    const rutas = rutasEntregaI()
    rutas['/api/entregas/1'] = {
      ...entregaI(),
      capitulos: [{ numero: 1, estado: 'borrador' }],
    }
    delete rutas['/api/entregas/1/capitulos/1']
    instalarApi(rutas)
    const { container } = await renderEn('/entrega/1')
    expect(ubic()).toBe('/entrega/1')
    expect(screen.getByRole('heading', { level: 1, name: 'La luz en el acantilado' })).toBeInTheDocument()
    expect(container.querySelector('article')).toBeNull()
  })

  it('/capitulo/3 (QR viejo) termina en / y no pide capítulos a la API', async () => {
    const espia = instalarApi()
    await renderEn('/capitulo/3')
    expect(ubic()).toBe('/')
    expect(pedidos(espia).some((p) => p.includes('capitulos'))).toBe(false)
  })
})

describe('qué pide cada página a la API', () => {
  it('la portada pide solo /api/portada', async () => {
    const espia = instalarApi()
    await renderEn('/')
    expect(pedidos(espia)).toEqual(['/api/portada'])
  })

  it('/entrega/1 pide la entrega y su capítulo 1', async () => {
    const espia = instalarApi()
    await renderEn('/entrega/1')
    expect(pedidos(espia)).toEqual(['/api/entregas/1', '/api/entregas/1/capitulos/1'])
  })

  it('/entrega/1/capitulo/2 pide la entrega y ese capítulo', async () => {
    const espia = instalarApi()
    await renderEn('/entrega/1/capitulo/2')
    expect(pedidos(espia)).toEqual(['/api/entregas/1', '/api/entregas/1/capitulos/2'])
  })

  it('las fechas ISO de la API salen en hora de Argentina (a las 02:59 UTC todavía es 18)', async () => {
    const rutas = rutasEntregaI()
    rutas['/api/entregas/1'] = { ...entregaI(), fecha: '2026-12-19T02:59:00.000Z' }
    rutas['/api/portada'] = {
      ...portadaEntregaI(),
      entregas: portadaEntregaI().entregas.map((e, i) =>
        i === 0 ? { ...e, fecha: '2026-12-19T02:59:00.000Z' } : e,
      ),
    }
    instalarApi(rutas)
    await renderEn('/entrega/1')
    expect(screen.getByText('Publicada el 18 de diciembre de 2026')).toBeInTheDocument()
  })

  it('el texto del capítulo con CRLF se normaliza y se muestra', async () => {
    const rutas = rutasEntregaI()
    rutas['/api/entregas/1/capitulos/2'] = { ...capituloI(2), texto: 'Primero.\r\n\r\nSegundo.' }
    instalarApi(rutas)
    const { container } = await renderEn('/entrega/1/capitulo/2')
    const ps = [...container.querySelectorAll('article p')].map((p) => p.textContent)
    expect(ps).toContain('Primero.')
    expect(ps).toContain('Segundo.')
  })
})
