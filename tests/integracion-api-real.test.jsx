// Integración: el sitio contra las respuestas REALES de los handlers (armarPortada, armarEntrega,
// armarCapitulo) sobre la base en memoria cargada con migrar(db). Las respuestas se generan en Node
// (tests/ayuda/global-api-real.js) porque el driver de mongodb no corre en jsdom.
import { beforeAll, describe, expect, inject, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../src/App.jsx'
import { esperarCarga, instalarApi, leerCapitulo, rutasEntregaI } from './ayuda/api-simulada.js'

const real = inject('apiReal')

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}

async function html(ruta, rutasApi) {
  instalarApi(rutasApi)
  const { container, unmount } = render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
    </MemoryRouter>,
  )
  await esperarCarga()
  // El id del <article> es el id del capítulo en la base (un ObjectId): se ignora en la comparación.
  const marcado = container.innerHTML.replace(/(<article id=")[^"]*(")/g, '$1ID$2')
  const salida = { html: marcado, ruta: screen.getByTestId('ubicacion').textContent }
  unmount()
  return salida
}

let rutasReales
beforeAll(() => {
  if (real.error) throw new Error(`No se pudo armar la base en memoria: ${real.error}`)
  rutasReales = Object.fromEntries(Object.entries(real.respuestas).filter(([, v]) => v !== null))
})

describe('la API real (handlers sobre la base migrada)', () => {
  it('el texto de cada capítulo es idéntico al .md', () => {
    for (const c of [1, 2, 3]) {
      expect(real.respuestas[`/api/entregas/1/capitulos/${c}`].texto).toBe(leerCapitulo(c))
    }
  })

  it('no hay capítulo 9 ni entrega 2 ni 99 publicados: la API da null (404)', () => {
    expect(real.respuestas['/api/entregas/1/capitulos/9']).toBeNull()
    expect(real.respuestas['/api/entregas/2']).toBeNull()
    expect(real.respuestas['/api/entregas/99']).toBeNull()
  })
})

describe('el sitio con la API real se ve igual que con los datos de los .md', () => {
  it.each(['/', '/entrega/1', '/entrega/1/capitulo/2', '/entrega/1/capitulo/3'])(
    '%s: mismo HTML',
    async (ruta) => {
      const conReal = await html(ruta, rutasReales)
      const conFixture = await html(ruta, rutasEntregaI())
      expect(conReal.ruta).toBe(ruta)
      expect(conReal.html).toBe(conFixture.html)
      expect(conReal.html.length).toBeGreaterThan(500)
    },
  )

  it('la portada muestra la Entrega I como link y II y III sin link', async () => {
    instalarApi(rutasReales)
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    await esperarCarga()
    expect(screen.getByRole('link', { name: /La luz en el acantilado/ })).toHaveAttribute('href', '/entrega/1')
    expect(screen.getByText('19 de diciembre')).toBeInTheDocument()
    expect(screen.getAllByText('Todavía no publicada')).toHaveLength(2)
    expect(screen.getByText('Capítulos 4 a 6')).toBeInTheDocument()
    expect(screen.getByText('Capítulos 7 a 9')).toBeInTheDocument()
  })

  it.each([
    [2, 'La luz puede susurrarte historias'],
    [3, null],
  ])('/entrega/1/capitulo/%i: el texto del .md llega completo', async (c, titulo) => {
    instalarApi(rutasReales)
    const r = render(
      <MemoryRouter initialEntries={[`/entrega/1/capitulo/${c}`]}>
        <App />
      </MemoryRouter>,
    )
    await esperarCarga()
    const art = r.container.querySelector('article')
    // El primer y el último párrafo del .md (sin marcas) están en la página.
    const lineas = leerCapitulo(c)
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && l !== '***' && !/[*_`<>#[\]]/.test(l))
    const norm = (s) => s.replace(/\s+/g, ' ')
    expect(norm(art.textContent)).toContain(norm(lineas[0]))
    expect(norm(art.textContent)).toContain(norm(lineas.at(-1)))
    if (titulo) expect(art.textContent).toContain(titulo)
  })

  it('las rutas que la API contesta 404 redirigen: /entrega/2 a /, /capitulo/9 a /entrega/1', async () => {
    expect((await html('/entrega/2', rutasReales)).ruta).toBe('/')
    expect((await html('/entrega/1/capitulo/9', rutasReales)).ruta).toBe('/entrega/1')
  })
})
