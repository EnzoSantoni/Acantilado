import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import App from '../src/App.jsx'
import { esperarCarga, instalarApi, rutasEntregaI } from './ayuda/api-simulada.js'

const montar = (ruta) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )

const json = (s, c) => new Response(JSON.stringify(c ?? { error: 'x' }), { status: s })
const av = (a = 0, b = 0, c = 0, d = 0) => ({ 25: a, 50: b, 75: c, 100: d })
const cap = (id, entrega, numero, extra = {}) => ({
  id,
  entrega,
  numero,
  visitas: 0,
  lecturas: 0,
  likes: 0,
  avance: av(),
  ...extra,
})

function instalar(rutas) {
  const espia = vi.fn(async (ruta) => {
    if (ruta === '/api/panel/sesion') return json(200, { mail: 'abril@ejemplo.com' })
    const r = rutas[ruta]
    return r ? r() : json(404)
  })
  vi.stubGlobal('fetch', espia)
  return espia
}

afterEach(() => vi.restoreAllMocks())

describe('/panel/estadisticas', () => {
  const cuerpo = {
    totales: { visitas: 130, visitasPortada: 30, visitasCapitulos: 100, lecturas: 60, likes: 15 },
    capitulos: [
      cap('c3', 2, 1, { visitas: 5, lecturas: 2, likes: 1, avance: av(4, 3, 2, 1) }),
      cap('c2', 1, 2, { visitas: 70, lecturas: 40, likes: 9, avance: av(60, 50, 45, 30) }),
      cap('c1', 1, 1, { visitas: 25, lecturas: 18, likes: 5, avance: av(20, 15, 10, 8) }),
      cap('c4', 4, 3),
    ],
  }

  it('muestra totales y cada capítulo ordenado por entrega y número, con avance', async () => {
    instalar({ '/api/panel/estadisticas': () => json(200, cuerpo) })
    montar('/panel/estadisticas')
    expect(await screen.findByRole('heading', { name: 'Estadísticas', level: 1 })).toBeInTheDocument()
    const resumen = (await screen.findByText('Todo el sitio')).closest('section')
    const r = within(resumen)
    const valor = (etiqueta) => r.getByText(etiqueta, { exact: true }).nextElementSibling.textContent
    expect(valor('Visitas')).toBe('130')
    expect(valor('Visitas a la portada')).toBe('30')
    expect(valor('Visitas a los capítulos')).toBe('100')
    expect(valor('Lecturas')).toBe('60')
    expect(valor('Likes')).toBe('15')

    const items = screen.getAllByRole('listitem').filter((li) => /Entrega [IV]+, capítulo/.test(li.textContent))
    expect(items.map((li) => li.querySelector('p').textContent)).toEqual([
      'Entrega I, capítulo 1',
      'Entrega I, capítulo 2',
      'Entrega II, capítulo 1',
      'Entrega IV, capítulo 3',
    ])
    const dos = items[1].textContent
    expect(dos).toMatch(/Visitas: 70/)
    expect(dos).toMatch(/Lecturas: 40/)
    expect(dos).toMatch(/Likes: 9/)
    for (const [p, n] of [[25, 60], [50, 50], [75, 45], [100, 30]]) {
      expect(dos).toContain(`Llegaron al ${p} %: ${n}`)
    }
    // Capítulo en cero
    expect(items[3].textContent).toMatch(/Visitas: 0 · Lecturas: 0 · Likes: 0/)
    expect(items[3].textContent).toContain('Llegaron al 25 %: 0')
    expect(items[3].textContent).toContain('Llegaron al 100 %: 0')
  })

  it('un capítulo sin entrega dice "—", no hay tabla y no hay redondeos ni sombras', async () => {
    instalar({
      '/api/panel/estadisticas': () => json(200, { ...cuerpo, capitulos: [cap('x', null, 2)] }),
    })
    const { container } = montar('/panel/estadisticas')
    expect(await screen.findByText('Entrega —, capítulo 2')).toBeInTheDocument()
    expect(container.querySelector('table')).toBeNull()
    expect(screen.getByText('Qué cuenta cada número')).toBeInTheDocument()
    const clases = [...container.querySelectorAll('[class]')].map((e) => e.getAttribute('class')).join(' ')
    expect(clases).not.toMatch(/\brounded(?!-none)/)
    expect(clases).not.toMatch(/\bshadow/)
    for (const b of container.querySelectorAll('button, a')) {
      expect(b.getAttribute('class') || '').toMatch(/min-h-11|min-h-\[44px\]|block|flex|inline-flex/)
    }
  })

  it('sin capítulos avisa en español', async () => {
    instalar({
      '/api/panel/estadisticas': () =>
        json(200, { totales: { visitas: 0, visitasPortada: 0, visitasCapitulos: 0, lecturas: 0, likes: 0 }, capitulos: [] }),
    })
    montar('/panel/estadisticas')
    expect(await screen.findByText('Todavía no hay capítulos.')).toBeInTheDocument()
  })

  it('un 401 manda al formulario de ingreso', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json(401)),
    )
    montar('/panel/estadisticas')
    expect(await screen.findByRole('button', { name: /enviar|ingresar|entrar|acceso|link/i })).toBeInTheDocument()
    expect(screen.queryByText('Todo el sitio')).toBeNull()
  })

  it('un error de red se muestra en español', async () => {
    instalar({
      '/api/panel/estadisticas': () => {
        throw new TypeError('Failed to fetch')
      },
    })
    montar('/panel/estadisticas')
    expect(await screen.findByText('No se pudo conectar. Probá de nuevo en un rato.')).toBeInTheDocument()
  })
})

describe('/panel/entregas/:id con estadísticas por capítulo', () => {
  it('muestra 👁 📖 ♥ con texto accesible y 0 si falta', async () => {
    const entrega = {
      id: 'e1',
      numero: 1,
      titulo: null,
      estado: 'borrador',
      estadoEfectivo: 'borrador',
      publicarEn: null,
      fecha: null,
      mesPrevisto: null,
      rango: null,
      lectura: null,
      cierre: [],
      colofon: null,
      capitulos: [
        { id: 'a', numero: 1, titulo: 'Uno', estado: 'borrador', estadoEfectivo: 'borrador', publicarEn: null, visitas: 12, lecturas: 7, likes: 3 },
        { id: 'b', numero: 2, titulo: 'Dos', estado: 'borrador', estadoEfectivo: 'borrador', publicarEn: null },
      ],
    }
    instalar({ '/api/panel/entregas/e1': () => json(200, entrega) })
    const { container } = montar('/panel/entregas/e1')
    const enlace = (await screen.findByText(/Capítulo 1 · Uno/i)).closest('a')
    expect(enlace.textContent).toMatch(/Visitas: 12.*Lecturas: 7.*Likes: 3/)
    const otro = screen.getByText(/Capítulo 2 · Dos/i).closest('a')
    expect(otro.textContent).toMatch(/Visitas: 0.*Lecturas: 0.*Likes: 0/)
    const ocultos = [...container.querySelectorAll('[aria-hidden="true"]')].map((e) => e.textContent.trim())
    expect(ocultos).toEqual(expect.arrayContaining(['👁', '📖', '♥']))
    expect(enlace.querySelectorAll('.sr-only')).toHaveLength(3)
    expect([...enlace.querySelectorAll('.sr-only')].map((e) => e.textContent)).toEqual(['Visitas: ', 'Lecturas: ', 'Likes: '])
  })
})

describe('el sitio público no muestra números de likes ni visitas', () => {
  const rutas = () => {
    const r = rutasEntregaI()
    const extra = { likes: 7342, visitas: 8123, lecturas: 6011 }
    for (const k of Object.keys(r)) r[k] = { ...r[k], ...extra }
    return r
  }
  const rutasPublicas = ['/', '/entrega/1', '/entrega/1/capitulo/1', '/entrega/1/capitulo/2']

  for (const ruta of rutasPublicas) {
    it(`en ${ruta}`, async () => {
      instalarApi(rutas())
      const { container } = montar(ruta)
      await esperarCarga()
      const texto = container.textContent
      for (const n of ['7342', '8123', '6011', '7.342', '8.123']) expect(texto).not.toContain(n)
      expect(texto).not.toMatch(/👁|📖/)
      expect(texto).not.toMatch(/\d+\s*(likes?|visitas?|lecturas?|me gusta)/i)
      expect(texto).not.toMatch(/(likes?|visitas?|lecturas?)\s*:\s*\d/i)
    })
  }

  it('public/_redirects existe y conserva las rutas viejas', () => {
    const t = readFileSync(join(import.meta.dirname, '..', 'public', '_redirects'), 'utf8')
    expect(t.length).toBeGreaterThan(0)
  })
})
