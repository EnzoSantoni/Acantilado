import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../src/App.jsx'

const montar = (ruta = '/panel/comentarios') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )

const com = (id, estado, extra = {}) => ({
  id,
  nombre: `Lector ${id}`,
  texto: `Texto ${id}`,
  estado,
  destacado: false,
  creado: '2026-03-10T15:00:00.000Z',
  capitulo: { entrega: 1, numero: 2 },
  ...extra,
})

// API simulada con estado: devuelve X-Pendientes en cada respuesta de la lista.
function instalar(comentarios, opciones = {}) {
  const estado = { comentarios, sesion: true, listaFalla: false, put: null }
  const espia = vi.fn(async (ruta, op = {}) => {
    const metodo = op.method || 'GET'
    const json = (s, c, h = {}) =>
      new Response(JSON.stringify(c ?? { error: 'x' }), { status: s, headers: h })
    if (ruta === '/api/panel/sesion' && metodo === 'GET') {
      return estado.sesion ? json(200, { mail: 'abril@ejemplo.com' }) : json(401)
    }
    if (!estado.sesion) return json(401)
    const pend = () => String(estado.comentarios.filter((c) => c.estado === 'pendiente').length)
    const m = ruta.match(/^\/api\/panel\/comentarios\?estado=(\w+)$/)
    if (m && metodo === 'GET') {
      if (estado.listaFalla) return json(500)
      const lista = estado.comentarios.filter((c) => c.estado === m[1])
      return json(200, lista, opciones.sinHeader ? {} : { 'X-Pendientes': pend() })
    }
    const p = ruta.match(/^\/api\/panel\/comentarios\/([^/]+)$/)
    if (p && metodo === 'PUT') {
      const cuerpo = JSON.parse(op.body)
      estado.put = cuerpo
      if (estado.putStatus) return json(estado.putStatus, { error: 'No se puede hacer eso.' })
      Object.assign(estado.comentarios.find((c) => c.id === p[1]), cuerpo)
      return json(200, {})
    }
    return json(404)
  })
  vi.stubGlobal('fetch', espia)
  return { estado, espia }
}
const pedidos = (espia, regex) => espia.mock.calls.filter((c) => regex.test(c[0]))
const clic = (el) => act(async () => { fireEvent.click(el) })
const enMenu = () => within(document.querySelector('nav'))
const menuListo = () => screen.findByRole('link', { name: /^Comentarios/ })

afterEach(() => vi.restoreAllMocks())

describe('lista de comentarios del panel', () => {
  it('arranca en Pendientes y muestra los datos de cada comentario', async () => {
    const { espia } = instalar([
      com('a', 'pendiente', { capitulo: { entrega: 4, numero: 3 }, creado: '2026-03-01T01:30:00.000Z' }),
      com('b', 'aprobado'),
    ])
    montar()
    expect(await screen.findByText('Lector a')).toBeInTheDocument()
    expect(screen.queryByText('Lector b')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pendientes' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Aprobados' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText(/Entrega IV, capítulo 3/)).toBeInTheDocument()
    // 01:30 UTC del 1 de marzo = 22:30 del 28 de febrero en Argentina
    expect(screen.getByText(/28 de febrero de 2026 a las 22:30/)).toBeInTheDocument()
    expect(pedidos(espia, /comentarios\?estado=pendiente/).length).toBeGreaterThan(0)
  })

  it('cambiar de pestaña pide el estado correcto', async () => {
    const { espia } = instalar([com('a', 'pendiente'), com('b', 'aprobado'), com('c', 'rechazado')])
    montar()
    await screen.findByText('Lector a')
    await clic(screen.getByRole('button', { name: 'Aprobados' }))
    expect(await screen.findByText('Lector b')).toBeInTheDocument()
    expect(screen.queryByText('Lector a')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aprobados' })).toHaveAttribute('aria-pressed', 'true')
    expect(pedidos(espia, /estado=aprobado/).length).toBeGreaterThan(0)
    await clic(screen.getByRole('button', { name: 'Rechazados' }))
    expect(await screen.findByText('Lector c')).toBeInTheDocument()
    expect(pedidos(espia, /estado=rechazado/).length).toBeGreaterThan(0)
  })

  it('listas vacías con su texto', async () => {
    instalar([])
    montar()
    expect(await screen.findByText('No hay comentarios pendientes.')).toBeInTheDocument()
    await clic(screen.getByRole('button', { name: 'Aprobados' }))
    expect(await screen.findByText('Todavía no hay comentarios aprobados.')).toBeInTheDocument()
    await clic(screen.getByRole('button', { name: 'Rechazados' }))
    expect(await screen.findByText('No hay comentarios rechazados.')).toBeInTheDocument()
  })

  it('muestra el texto como texto plano, con saltos de línea', async () => {
    instalar([com('a', 'pendiente', { texto: 'Hola <b>fuerte</b> <script>x()</script> *x*\nsegunda línea' })])
    const { container } = montar()
    await screen.findByText('Lector a')
    expect(container.querySelector('b')).toBeNull()
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('em')).toBeNull()
    const p = screen.getByText(/Hola <b>fuerte<\/b>/)
    expect(p.textContent).toBe('Hola <b>fuerte</b> <script>x()</script> *x*\nsegunda línea')
    expect(p.className).toContain('whitespace-pre-line')
  })

  it('un 401 lleva al formulario de entrada', async () => {
    const { estado } = instalar([com('a', 'pendiente')])
    montar()
    await screen.findByText('Lector a')
    estado.sesion = false
    await clic(screen.getByRole('button', { name: 'Aprobados' }))
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('los controles miden al menos 44px de alto y no tienen redondeos ni sombras', async () => {
    instalar([com('a', 'pendiente')])
    const { container } = montar()
    await screen.findByText('Lector a')
    for (const nombre of ['Pendientes', 'Aprobados', 'Rechazados']) {
      expect(screen.getByRole('button', { name: nombre }).className).toContain('min-h-11')
    }
    for (const nombre of ['Aprobar', 'Rechazar']) {
      expect(screen.getByRole('button', { name: nombre }).className).toContain('min-h-11')
    }
    expect(container.innerHTML).not.toMatch(/rounded-(?!none)|shadow/)
  })
})

describe('moderar comentarios', () => {
  it('aprobar manda el estado y el comentario sale de la lista', async () => {
    const { espia, estado } = instalar([com('a', 'pendiente'), com('b', 'pendiente')])
    montar()
    await screen.findByText('Lector a')
    const fila = screen.getByText('Lector a').closest('li')
    await clic(within(fila).getByRole('button', { name: 'Aprobar' }))
    await waitFor(() => expect(screen.queryByText('Lector a')).not.toBeInTheDocument())
    expect(screen.getByText('Lector b')).toBeInTheDocument()
    const put = pedidos(espia, /\/comentarios\/a$/).find((c) => c[1].method === 'PUT')
    expect(JSON.parse(put[1].body)).toEqual({ estado: 'aprobado' })
    expect(estado.comentarios.find((c) => c.id === 'a').estado).toBe('aprobado')
  })

  it('rechazar manda el estado y el comentario sale de la lista', async () => {
    const { espia } = instalar([com('a', 'pendiente')])
    montar()
    await screen.findByText('Lector a')
    await clic(screen.getByRole('button', { name: 'Rechazar' }))
    await waitFor(() => expect(screen.queryByText('Lector a')).not.toBeInTheDocument())
    expect(screen.getByText('No hay comentarios pendientes.')).toBeInTheDocument()
    const put = espia.mock.calls.find((c) => c[1]?.method === 'PUT')
    expect(JSON.parse(put[1].body)).toEqual({ estado: 'rechazado' })
  })

  it('los botones dependen del estado: pendientes y rechazados se aprueban, destacar solo en aprobados', async () => {
    instalar([com('a', 'pendiente'), com('b', 'aprobado'), com('c', 'rechazado')])
    montar()
    await screen.findByText('Lector a')
    expect(screen.getByRole('button', { name: 'Aprobar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rechazar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Destacar|Quitar de destacados/ })).not.toBeInTheDocument()
    await clic(screen.getByRole('button', { name: 'Aprobados' }))
    await screen.findByText('Lector b')
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rechazar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Destacar' })).toBeInTheDocument()
    await clic(screen.getByRole('button', { name: 'Rechazados' }))
    await screen.findByText('Lector c')
    expect(screen.getByRole('button', { name: 'Aprobar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rechazar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Destacar|Quitar de destacados/ })).not.toBeInTheDocument()
  })

  it('destacar manda destacado:true y luego Quitar de destacados manda destacado:false', async () => {
    const { espia } = instalar([com('b', 'aprobado')])
    montar()
    await clic(await screen.findByRole('button', { name: 'Aprobados' }))
    await clic(await screen.findByRole('button', { name: 'Destacar' }))
    const quitar = await screen.findByRole('button', { name: 'Quitar de destacados' })
    expect(screen.getByText('Lector b')).toBeInTheDocument()
    await clic(quitar)
    await screen.findByRole('button', { name: 'Destacar' })
    const puts = espia.mock.calls.filter((c) => c[1]?.method === 'PUT').map((c) => JSON.parse(c[1].body))
    expect(puts).toEqual([{ destacado: true }, { destacado: false }])
  })

  it('un 400 muestra el mensaje y deja el comentario', async () => {
    const { estado } = instalar([com('a', 'pendiente')])
    estado.putStatus = 400
    montar()
    await screen.findByText('Lector a')
    await clic(screen.getByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByText('No se puede hacer eso.')).toBeInTheDocument()
    expect(screen.getByText('Lector a')).toBeInTheDocument()
  })
})

describe('menú con pendientes', () => {
  it('muestra "Comentarios (3)" con 3 pendientes, también fuera de comentarios', async () => {
    instalar([com('a', 'pendiente'), com('b', 'pendiente'), com('c', 'pendiente')])
    montar('/panel/entregas')
    await waitFor(() => expect(enMenu().getByRole('link', { name: 'Comentarios (3)' })).toBeInTheDocument())
  })

  it('sin pendientes no muestra número', async () => {
    const { espia } = instalar([com('b', 'aprobado')])
    montar('/panel/entregas')
    await waitFor(() => expect(pedidos(espia, /comentarios\?estado=pendiente/).length).toBeGreaterThan(0))
    await menuListo()
    await act(async () => {})
    expect(enMenu().getByRole('link', { name: 'Comentarios' })).toBeInTheDocument()
    expect(enMenu().queryByRole('link', { name: /\(\d+\)/ })).not.toBeInTheDocument()
  })

  it('baja a (2) después de aprobar uno', async () => {
    instalar([com('a', 'pendiente'), com('b', 'pendiente'), com('c', 'pendiente')])
    montar()
    await waitFor(() => expect(enMenu().getByRole('link', { name: 'Comentarios (3)' })).toBeInTheDocument())
    const fila = (await screen.findByText('Lector a')).closest('li')
    await clic(within(fila).getByRole('button', { name: 'Aprobar' }))
    await waitFor(() => expect(enMenu().getByRole('link', { name: 'Comentarios (2)' })).toBeInTheDocument())
  })

  it('si falla la llamada de pendientes, el menú queda sin número y no cierra la sesión', async () => {
    const { estado } = instalar([com('a', 'pendiente')])
    estado.listaFalla = true
    montar('/panel/entregas')
    await menuListo()
    await act(async () => {})
    expect(enMenu().getByRole('link', { name: 'Comentarios' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument()
  })

  it('si la llamada de pendientes no responde (red), el menú sigue sin número', async () => {
    instalar([com('a', 'pendiente')])
    const original = fetch
    vi.stubGlobal('fetch', vi.fn((ruta, op) => (/comentarios\?/.test(ruta) ? Promise.reject(new TypeError('red')) : original(ruta, op))))
    montar('/panel/entregas')
    await menuListo()
    await act(async () => {})
    expect(enMenu().getByRole('link', { name: 'Comentarios' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument()
  })
})
