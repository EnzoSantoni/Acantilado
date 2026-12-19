import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../src/App.jsx'
import { textos } from '../src/data/textos.js'

const montar = () =>
  render(
    <MemoryRouter initialEntries={['/panel/portada']}>
      <App />
    </MemoryRouter>,
  )

const TEXTOS = {
  lineaSuperior: 'Linea sup',
  frase: 'Frase de prueba',
  concepto: ['Concepto uno', 'Concepto dos'],
  cajaTitulo: 'Caja titulo',
  cajaParrafo: 'Caja parrafo',
  calleIntro: 'Intro calle',
  calleCierre: 'Cierre calle',
  pie: 'Pie texto',
  actualizada: '2026-03-01T00:00:00.000Z',
}

function instalar({ portada = TEXTOS, lugares = [], put400 = false } = {}) {
  const estado = { lugares: lugares.slice(), sesion: true, llamadas: [], put400 }
  let n = 100
  const json = (s, c) => new Response(c === undefined ? null : JSON.stringify(c), { status: s })
  const espia = vi.fn(async (ruta, op = {}) => {
    const metodo = op.method || 'GET'
    const cuerpo = op.body ? JSON.parse(op.body) : undefined
    if (ruta === '/api/panel/sesion') return estado.sesion ? json(200, { mail: 'a@b.c' }) : json(401, {})
    estado.llamadas.push({ metodo, ruta, cuerpo })
    if (!estado.sesion) return json(401, {})
    if (ruta === '/api/panel/portada' && metodo === 'GET') return json(200, portada)
    if (ruta === '/api/panel/portada' && metodo === 'PUT') {
      return estado.put400 ? json(400, { error: 'Frase demasiado larga.' }) : json(200, { ...cuerpo })
    }
    if (ruta === '/api/panel/lugares' && metodo === 'GET') return json(200, estado.lugares)
    if (ruta === '/api/panel/lugares' && metodo === 'POST') {
      estado.lugares.push({ id: `n${n++}`, ...cuerpo })
      return json(201, {})
    }
    if (ruta === '/api/panel/lugares/orden' && metodo === 'PUT') {
      estado.lugares = cuerpo.lugares.map((id) => estado.lugares.find((l) => l.id === id))
      return json(200, {})
    }
    const m = ruta.match(/^\/api\/panel\/lugares\/([^/]+)$/)
    if (m && metodo === 'PUT') {
      Object.assign(estado.lugares.find((l) => l.id === m[1]), cuerpo)
      return json(200, {})
    }
    if (m && metodo === 'DELETE') {
      estado.lugares = estado.lugares.filter((l) => l.id !== m[1])
      return json(200, {})
    }
    return json(404, {})
  })
  vi.stubGlobal('fetch', espia)
  return estado
}
const L = (id, lugar, detalle, fecha = 'Nov 2026') => ({ id, lugar, detalle, fecha })
const tres = () => [L('a', 'Cafe A', 'Detalle A'), L('b', 'Cafe B', 'Detalle B'), L('c', 'Cafe C', null)]
const clic = (el) => act(async () => { fireEvent.click(el) })
const escribir = (el, v) => act(async () => { fireEvent.change(el, { target: { value: v } }) })
const items = () => within(screen.getAllByRole('list').at(-1)).getAllByRole('listitem')
const de = (metodo, ruta, e) => e.llamadas.filter((c) => c.metodo === metodo && c.ruta === ruta)

afterEach(() => vi.restoreAllMocks())

describe('panel: textos de la portada', () => {
  it('carga y muestra los textos', async () => {
    instalar()
    montar()
    expect(await screen.findByDisplayValue('Frase de prueba')).toBeInTheDocument()
    for (const v of ['Linea sup', 'Concepto uno', 'Concepto dos', 'Caja titulo', 'Caja parrafo', 'Intro calle', 'Cierre calle', 'Pie texto'])
      expect(screen.getByDisplayValue(v)).toBeInTheDocument()
  })

  it('guardar manda el PUT con exactamente los campos y muestra el aviso', async () => {
    const e = instalar()
    montar()
    await escribir(await screen.findByDisplayValue('Frase de prueba'), 'Otra frase')
    await clic(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Guardado. Ya se ve en la portada.')).toBeInTheDocument()
    const [p] = de('PUT', '/api/panel/portada', e)
    expect(p.cuerpo).toEqual({
      lineaSuperior: 'Linea sup',
      frase: 'Otra frase',
      concepto: ['Concepto uno', 'Concepto dos'],
      cajaTitulo: 'Caja titulo',
      cajaParrafo: 'Caja parrafo',
      calleIntro: 'Intro calle',
      calleCierre: 'Cierre calle',
      pie: 'Pie texto',
    })
    expect(p.cuerpo).not.toHaveProperty('actualizada')
  })

  it('un 400 muestra el mensaje del servidor', async () => {
    instalar({ put400: true })
    montar()
    await screen.findByDisplayValue('Frase de prueba')
    await clic(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Frase demasiado larga.')).toBeInTheDocument()
    expect(screen.queryByText('Guardado. Ya se ve en la portada.')).not.toBeInTheDocument()
  })

  it('campos null se muestran vacíos', async () => {
    instalar({ portada: { ...TEXTOS, frase: null, pie: null, concepto: [null, 'Dos'] } })
    montar()
    await screen.findByDisplayValue('Dos')
    expect(screen.getByLabelText('Frase')).toHaveValue('')
    expect(screen.getByLabelText('Pie')).toHaveValue('')
    expect(document.body.textContent).not.toMatch(/null/)
  })
})

describe('panel: lugares', () => {
  it('muestra los lugares en orden; sin detalle solo lugar y fecha, sin "null"', async () => {
    instalar({ lugares: tres() })
    montar()
    await screen.findByText('Cafe A')
    const li = items()
    expect(li.map((x) => x.querySelector('p').textContent)).toEqual(['Cafe A', 'Cafe B', 'Cafe C'])
    expect(li[2].querySelectorAll('p')).toHaveLength(2)
    expect(li[2].textContent).not.toMatch(/null|undefined/)
    expect(li[2]).toHaveTextContent('Nov 2026')
  })

  it('el primero no sube y el último no baja', async () => {
    instalar({ lugares: tres() })
    montar()
    await screen.findByText('Cafe A')
    const li = items()
    expect(within(li[0]).getByRole('button', { name: 'Subir' })).toBeDisabled()
    expect(within(li[2]).getByRole('button', { name: 'Bajar' })).toBeDisabled()
    expect(within(li[1]).getByRole('button', { name: 'Subir' })).toBeEnabled()
  })

  it('Subir y Bajar mandan el orden correcto', async () => {
    const e = instalar({ lugares: tres() })
    montar()
    await screen.findByText('Cafe A')
    await clic(within(items()[1]).getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(de('PUT', '/api/panel/lugares/orden', e)).toHaveLength(1))
    expect(de('PUT', '/api/panel/lugares/orden', e)[0].cuerpo).toEqual({ lugares: ['b', 'a', 'c'] })
    await waitFor(() => expect(items()[0]).toHaveTextContent('Cafe B'))
    await clic(within(items()[0]).getByRole('button', { name: 'Bajar' }))
    await waitFor(() => expect(de('PUT', '/api/panel/lugares/orden', e)).toHaveLength(2))
    expect(de('PUT', '/api/panel/lugares/orden', e)[1].cuerpo).toEqual({ lugares: ['a', 'b', 'c'] })
  })

  it('agregar con detalle y sin detalle', async () => {
    const e = instalar({ lugares: [] })
    montar()
    await screen.findByText('Todavía no hay lugares.')
    expect(screen.getByText(/Nov 2026/)).toBeInTheDocument()
    await escribir(screen.getByLabelText('Lugar'), 'Plaza')
    await escribir(screen.getByLabelText('Detalle (opcional)'), 'Banco 3')
    await escribir(screen.getByLabelText('Fecha'), 'Dic 2026')
    await clic(screen.getByRole('button', { name: 'Agregar lugar' }))
    await waitFor(() => expect(de('POST', '/api/panel/lugares', e)).toHaveLength(1))
    expect(de('POST', '/api/panel/lugares', e)[0].cuerpo).toEqual({ lugar: 'Plaza', detalle: 'Banco 3', fecha: 'Dic 2026' })
    await screen.findByText('Banco 3')
    await escribir(screen.getByLabelText('Lugar'), 'Bar')
    await escribir(screen.getByLabelText('Fecha'), 'Ene 2027')
    await clic(screen.getByRole('button', { name: 'Agregar lugar' }))
    await waitFor(() => expect(de('POST', '/api/panel/lugares', e)).toHaveLength(2))
    const c = de('POST', '/api/panel/lugares', e)[1].cuerpo
    expect(c.lugar).toBe('Bar')
    expect(c.fecha).toBe('Ene 2027')
    expect(c.detalle ?? '').toBe('')
    await screen.findByText('Bar')
  })

  it('editar en el lugar manda PUT /:id', async () => {
    const e = instalar({ lugares: tres() })
    montar()
    await screen.findByText('Cafe A')
    await clic(within(items()[0]).getByRole('button', { name: 'Editar' }))
    const campo = within(items()[0]).getByLabelText('Lugar')
    expect(campo).toHaveValue('Cafe A')
    await escribir(campo, 'Cafe Z')
    await clic(within(items()[0]).getByRole('button', { name: 'Guardar lugar' }))
    await waitFor(() => expect(de('PUT', '/api/panel/lugares/a', e)).toHaveLength(1))
    expect(de('PUT', '/api/panel/lugares/a', e)[0].cuerpo).toEqual({ lugar: 'Cafe Z', detalle: 'Detalle A', fecha: 'Nov 2026' })
    await screen.findByText('Cafe Z')
  })

  it('borrar pide confirmación: cancelada no manda nada, aceptada manda DELETE', async () => {
    const e = instalar({ lugares: tres() })
    const conf = vi.spyOn(window, 'confirm').mockReturnValue(false)
    montar()
    await screen.findByText('Cafe A')
    await clic(within(items()[1]).getByRole('button', { name: 'Borrar' }))
    expect(conf).toHaveBeenCalledTimes(1)
    expect(de('DELETE', '/api/panel/lugares/b', e)).toHaveLength(0)
    conf.mockReturnValue(true)
    await clic(within(items()[1]).getByRole('button', { name: 'Borrar' }))
    await waitFor(() => expect(de('DELETE', '/api/panel/lugares/b', e)).toHaveLength(1))
    await waitFor(() => expect(screen.queryByText('Cafe B')).not.toBeInTheDocument())
  })
})

describe('panel portada: sesión y estilos', () => {
  it('un 401 vuelve al formulario de entrada', async () => {
    const e = instalar()
    e.sesion = true
    montar()
    await screen.findByDisplayValue('Frase de prueba')
    e.sesion = false
    await clic(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(screen.queryByDisplayValue('Frase de prueba')).not.toBeInTheDocument())
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('controles con min-h-11, sin redondeos ni sombras', async () => {
    instalar({ lugares: tres() })
    montar()
    await screen.findByText('Cafe A')
    const main = document.querySelector('main') || document.body
    const ctl = [...main.querySelectorAll('button, input, textarea')]
    expect(ctl.length).toBeGreaterThan(10)
    for (const el of ctl) {
      expect(el.className, el.outerHTML).toMatch(/min-h-11|min-h-/)
      expect(el.className).not.toMatch(/rounded-(?!none)|shadow/)
    }
    for (const b of main.querySelectorAll('button')) expect(b.className).toMatch(/min-h-11/)
  })
})

describe('textos fijos de la portada pública', () => {
  it('siguen en src/data/textos.js los que no son de Abril', () => {
    for (const k of ['instagramUrl', 'instagramBoton', 'lugaresTitulo', 'entregasTitulo', 'lectoresTitulo', 'tituloPestana'])
      expect(typeof textos[k], k).toBe('string')
    expect(textos.instagramBoton).toBe('Seguime en Instagram')
    expect(textos.lugaresTitulo).toBe('Dónde salió a la calle')
    expect(textos.entregasTitulo).toBe('Las entregas')
    expect(textos.lectoresTitulo).toBe('Lo que dicen los lectores')
    expect(textos.tituloPestana).toBe('Acantilado — novela por entregas')
  })
})
