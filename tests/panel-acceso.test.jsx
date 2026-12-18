import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { useEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import App from '../src/App.jsx'
import { esperarCarga, instalarApi } from './ayuda/api-simulada.js'

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}
const nav = {}
function Ir() {
  const navigate = useNavigate()
  useEffect(() => {
    nav.ir = navigate
  })
  return null
}

function montar(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
      <Ir />
    </MemoryRouter>,
  )
}
const ubic = () => screen.getByTestId('ubicacion').textContent

// API del panel simulada, con estado.
function instalarPanel({ conSesion = false, entrar = 204, contrasena = 204 } = {}) {
  const estado = { conSesion, entrar, contrasena }
  const espia = vi.fn(async (ruta, op = {}) => {
    const metodo = op.method || 'GET'
    const json = (s, c) =>
      s === 204 ? new Response(null, { status: 204 }) : new Response(JSON.stringify(c ?? { error: 'x' }), { status: s })
    if (ruta === '/api/panel/sesion' && metodo === 'GET') {
      return estado.conSesion ? json(200, { mail: 'abril@ejemplo.com' }) : json(401)
    }
    if (ruta === '/api/panel/sesion' && metodo === 'POST') {
      if (estado.entrar === 204) estado.conSesion = true
      return json(estado.entrar)
    }
    if (ruta === '/api/panel/sesion' && metodo === 'DELETE') {
      estado.conSesion = false
      return json(204)
    }
    if (ruta === '/api/panel/contrasena' && metodo === 'PUT') {
      if (estado.contrasena === 401 && estado.conSesion) return json(401)
      return json(estado.contrasena)
    }
    return json(404)
  })
  vi.stubGlobal('fetch', espia)
  return { estado, espia }
}
const llamadas = (espia, metodo, ruta) =>
  espia.mock.calls.filter((c) => (c[1]?.method || 'GET') === metodo && c[0] === ruta)

async function esperarPanel() {
  await waitFor(() => expect(screen.queryByText('Cargando…')).toBeNull())
}

async function llenarEntrar(mail = 'abril@ejemplo.com', pass = 'unaclavelarga') {
  fireEvent.change(screen.getByLabelText('Mail'), { target: { value: mail } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: pass } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  })
}

describe('sin sesión', () => {
  it.each(['/panel/entregas', '/panel/cuenta', '/panel/comentarios', '/panel/algo-raro'])(
    '%s lleva al formulario',
    async (ruta) => {
      instalarPanel()
      montar(ruta)
      await esperarPanel()
      await waitFor(() => expect(ubic()).toBe('/panel'))
      expect(screen.getByRole('heading', { name: 'Entrar al panel' })).toBeInTheDocument()
    },
  )

  it('después de entrar vuelve a donde iba', async () => {
    instalarPanel()
    montar('/panel/cuenta')
    await esperarPanel()
    await screen.findByRole('heading', { name: 'Entrar al panel' })
    await llenarEntrar()
    await waitFor(() => expect(ubic()).toBe('/panel/cuenta'))
    expect(screen.getByRole('heading', { name: 'Cuenta' })).toBeInTheDocument()
  })

  it('sin destino previo entra a /panel/entregas', async () => {
    instalarPanel()
    montar('/panel')
    await esperarPanel()
    await llenarEntrar()
    await waitFor(() => expect(ubic()).toBe('/panel/entregas'))
  })

  it('con sesión viva, /panel va a /panel/entregas', async () => {
    instalarPanel({ conSesion: true })
    montar('/panel')
    await waitFor(() => expect(ubic()).toBe('/panel/entregas'))
  })

  it('pregunta la sesión con GET /api/panel/sesion al entrar', async () => {
    const { espia } = instalarPanel()
    montar('/panel')
    await esperarPanel()
    expect(llamadas(espia, 'GET', '/api/panel/sesion').length).toBeGreaterThan(0)
  })
})

describe('formulario de entrada', () => {
  it('manda POST JSON con mail y contraseña', async () => {
    const { espia } = instalarPanel()
    montar('/panel')
    await esperarPanel()
    await llenarEntrar('abril@ejemplo.com', 'unaclavelarga')
    const [[, op]] = llamadas(espia, 'POST', '/api/panel/sesion')
    expect(op.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(op.body)).toEqual({ mail: 'abril@ejemplo.com', contrasena: 'unaclavelarga' })
  })

  it.each([
    [401, 'El mail o la contraseña no coinciden.'],
    [423, 'La cuenta está bloqueada por intentos fallidos. Probá de nuevo en 15 minutos.'],
    [429, 'Hubo demasiados intentos. Probá de nuevo en unos minutos.'],
  ])('con %i muestra su mensaje y no entra', async (status, texto) => {
    instalarPanel({ entrar: status })
    montar('/panel')
    await esperarPanel()
    await llenarEntrar()
    expect(await screen.findByRole('alert')).toHaveTextContent(texto)
    expect(ubic()).toBe('/panel')
  })

  it('el 401 no dice qué falló (ni "mail" solo ni "contraseña" sola)', async () => {
    instalarPanel({ entrar: 401 })
    montar('/panel')
    await esperarPanel()
    await llenarEntrar()
    const t = (await screen.findByRole('alert')).textContent
    expect(t).toMatch(/mail/)
    expect(t).toMatch(/contraseña/)
    expect(t).not.toMatch(/no existe|incorrecta/i)
  })
})

describe('/panel/cuenta', () => {
  async function aCuenta(opciones) {
    const api = instalarPanel({ conSesion: true, ...opciones })
    montar('/panel/cuenta')
    await screen.findByRole('heading', { name: 'Cuenta' })
    return api
  }
  const campos = (a, n, r) => {
    fireEvent.change(screen.getByLabelText('Contraseña actual'), { target: { value: a } })
    fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: n } })
    fireEvent.change(screen.getByLabelText('Repetí la contraseña nueva'), { target: { value: r } })
  }
  const enviar = () =>
    act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cambiar la contraseña' }))
    })

  it('muestra con qué mail se entró', async () => {
    await aCuenta()
    expect(screen.getByText(/Entraste como abril@ejemplo\.com/)).toBeInTheDocument()
  })

  it('valida en el cliente: corta y distintas, sin pedir nada', async () => {
    const { espia } = await aCuenta()
    campos('vieja-clave', 'corta', 'corta')
    await enviar()
    expect(screen.getByRole('alert')).toHaveTextContent('La contraseña nueva tiene que tener al menos 10 caracteres.')
    campos('vieja-clave', 'clavenueva123', 'clavenueva124')
    await enviar()
    expect(screen.getByRole('alert')).toHaveTextContent('Las dos contraseñas nuevas no coinciden.')
    expect(llamadas(espia, 'PUT', '/api/panel/contrasena')).toHaveLength(0)
  })

  it('acepta justo 10 caracteres', async () => {
    const { espia } = await aCuenta()
    campos('vieja-clave', '0123456789', '0123456789')
    await enviar()
    expect(llamadas(espia, 'PUT', '/api/panel/contrasena')).toHaveLength(1)
  })

  it('éxito: PUT JSON, aviso y campos vacíos', async () => {
    const { espia } = await aCuenta()
    campos('vieja-clave', 'clavenueva123', 'clavenueva123')
    await enviar()
    expect(await screen.findByText('Listo: cambiaste la contraseña.')).toBeInTheDocument()
    const [[, op]] = llamadas(espia, 'PUT', '/api/panel/contrasena')
    expect(JSON.parse(op.body)).toEqual({ actual: 'vieja-clave', nueva: 'clavenueva123' })
    expect(screen.getByLabelText('Contraseña actual')).toHaveValue('')
  })

  it('401 con la sesión viva: avisa que la actual no es correcta y no echa', async () => {
    await aCuenta({ contrasena: 401 })
    campos('mala', 'clavenueva123', 'clavenueva123')
    await enviar()
    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña actual no es correcta.')
    expect(ubic()).toBe('/panel/cuenta')
    expect(screen.getByRole('heading', { name: 'Cuenta' })).toBeInTheDocument()
  })

  it('"Salir" hace DELETE y vuelve al formulario', async () => {
    const { espia } = await aCuenta()
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Salir' }).at(-1))
    })
    await waitFor(() => expect(ubic()).toBe('/panel'))
    expect(llamadas(espia, 'DELETE', '/api/panel/sesion')).toHaveLength(1)
    expect(await screen.findByRole('heading', { name: 'Entrar al panel' })).toBeInTheDocument()
  })
})

describe('menú', () => {
  it('el botón plegable usa aria-expanded y abre/cierra', async () => {
    instalarPanel({ conSesion: true })
    montar('/panel/entregas')
    const boton = await screen.findByRole('button', { name: 'Menú' })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(boton)
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('tiene las secciones y los links van al panel', async () => {
    instalarPanel({ conSesion: true })
    montar('/panel/entregas')
    const nav = await screen.findByRole('navigation', { name: 'Panel' })
    const hrefs = within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['/panel/entregas', '/panel/comentarios', '/panel/estadisticas', '/panel/portada', '/panel/cuenta'])
  })
})

describe('noindex y título', () => {
  const robots = () => document.head.querySelector('meta[name="robots"]')

  it('presente en el panel con el título, y ausente al volver al sitio', async () => {
    instalarApi()
    const { espia } = instalarPanel({ conSesion: true })
    const base = espia.getMockImplementation()
    expect(base).toBeTruthy()
    montar('/panel/entregas')
    await screen.findByRole('navigation', { name: 'Panel' })
    expect(robots()).not.toBeNull()
    expect(robots().content).toMatch(/noindex/)
    expect(document.title).toBe('Panel · Acantilado')
    // se vuelve al sitio público
    instalarApi()
    act(() => nav.ir('/'))
    await esperarCarga()
    expect(robots()).toBeNull()
    expect(document.title).not.toBe('Panel · Acantilado')
  })

  it('el sitio público no tiene noindex', async () => {
    instalarApi()
    montar('/')
    await esperarCarga()
    expect(robots()).toBeNull()
  })
})

describe('el sitio público no lleva al panel', () => {
  it.each(['/', '/entrega/1', '/entrega/1/capitulo/1', '/entrega/1/capitulo/3'])('%s', async (ruta) => {
    instalarApi()
    montar(ruta)
    await esperarCarga()
    const hrefs = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'))
    expect(hrefs.length).toBeGreaterThan(0)
    expect(hrefs.filter((h) => /\/panel/i.test(h))).toEqual([])
  })

  it('el código del sitio público no menciona /panel', () => {
    const raiz = join(import.meta.dirname, '..', 'src')
    const malos = []
    const rec = (d) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name)
        if (e.isDirectory()) {
          if (['panel', 'legacy'].includes(e.name)) continue
          rec(p)
        } else if (/\.(jsx?|html)$/.test(e.name) && /['"`]\/panel/.test(readFileSync(p, 'utf8'))) malos.push(p)
      }
    }
    rec(raiz)
    // App.jsx declara la ruta, no es un link
    expect(malos.filter((p) => !p.endsWith('App.jsx'))).toEqual([])
  })
})

describe('estilo del panel', () => {
  it('botones y links con min-h-11, sin redondeos ni sombras', async () => {
    instalarPanel({ conSesion: true })
    montar('/panel/cuenta')
    await screen.findByRole('heading', { name: 'Cuenta' })
    const nav = screen.getByRole('navigation', { name: 'Panel' })
    const interactivos = [
      ...document.querySelectorAll('header a, header button, nav a, nav button, main button'),
    ]
    expect(interactivos.length).toBeGreaterThan(5)
    for (const el of interactivos) expect(el.className, el.textContent).toMatch(/min-h-11/)
    expect(nav).toBeInTheDocument()
    for (const el of document.querySelectorAll('*')) {
      expect(String(el.className?.baseVal ?? el.className)).not.toMatch(/\brounded(?!-none)|shadow/)
    }
  })

  it('el formulario de entrada también', async () => {
    instalarPanel()
    montar('/panel')
    await screen.findByRole('heading', { name: 'Entrar al panel' })
    for (const el of document.querySelectorAll('input, button')) expect(el.className).toMatch(/min-h-11/)
    for (const el of document.querySelectorAll('*')) {
      expect(String(el.className)).not.toMatch(/\brounded(?!-none)|shadow/)
    }
  })
})
