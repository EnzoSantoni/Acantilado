import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../src/App.jsx'

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}
const ubic = () => screen.getByTestId('ubicacion').textContent
function montar(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
    </MemoryRouter>,
  )
}

const cap = (id, numero, estado = 'borrador', extra = {}) => ({
  id,
  numero,
  titulo: `Titulo ${id}`,
  estado,
  estadoEfectivo: estado,
  publicarEn: null,
  ...extra,
})
const ent = (id, numero, extra = {}) => ({
  id,
  numero,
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
  capitulos: [],
  ...extra,
})

// API simulada con estado. `forzar["METODO ruta"] = { status, cuerpo }` fuerza una respuesta.
function instalar(entregas, forzar = {}) {
  const estado = { entregas, forzar, sesion: true }
  const espia = vi.fn(async (ruta, op = {}) => {
    const metodo = op.method || 'GET'
    const json = (s, c) =>
      s === 204 ? new Response(null, { status: 204 }) : new Response(JSON.stringify(c ?? { error: 'x' }), { status: s })
    const f = estado.forzar[`${metodo} ${ruta}`]
    if (f) return json(f.status, f.cuerpo)
    if (ruta === '/api/panel/sesion' && metodo === 'GET') {
      return estado.sesion ? json(200, { mail: 'abril@ejemplo.com' }) : json(401)
    }
    if (!estado.sesion) return json(401)
    const cuerpo = op.body ? JSON.parse(op.body) : undefined
    if (ruta === '/api/panel/entregas' && metodo === 'GET') {
      return json(
        200,
        [...estado.entregas].sort((a, b) => a.numero - b.numero).map((e) => ({
          ...e,
          capitulos: {
            total: e.capitulos.length,
            publicados: e.capitulos.filter((c) => c.estadoEfectivo === 'publicado').length,
          },
        })),
      )
    }
    if (ruta === '/api/panel/entregas' && metodo === 'POST') {
      const n = ent('nueva', cuerpo.numero)
      estado.entregas.push(n)
      return json(201, n)
    }
    const m = ruta.match(/^\/api\/panel\/entregas\/([^/]+)(\/.*)?$/)
    if (m) {
      const e = estado.entregas.find((x) => x.id === m[1])
      if (!e) return json(404, { error: 'No existe.' })
      const sub = m[2] || ''
      if (sub === '' && metodo === 'GET') return json(200, e)
      if (sub === '' && metodo === 'PUT') {
        Object.assign(e, cuerpo)
        return json(200, e)
      }
      if (sub === '' && metodo === 'DELETE') {
        estado.entregas = estado.entregas.filter((x) => x !== e)
        return json(204)
      }
      if (sub === '/estado' && metodo === 'PUT') {
        e.estado = e.estadoEfectivo = cuerpo.estado
        e.publicarEn = cuerpo.publicarEn ?? null
        return json(200, e)
      }
      if (sub === '/capitulos' && metodo === 'POST') {
        e.capitulos.push(cap(`c${e.capitulos.length + 10}`, e.capitulos.length + 1))
        return json(201, e)
      }
      if (sub === '/orden' && metodo === 'PUT') {
        const nums = e.capitulos.map((c) => c.numero)
        e.capitulos = cuerpo.capitulos.map((id, i) => ({ ...e.capitulos.find((c) => c.id === id), numero: nums[i] }))
        return json(200, e)
      }
    }
    return json(404)
  })
  vi.stubGlobal('fetch', espia)
  return { estado, espia }
}
const llamadas = (espia, metodo, ruta) =>
  espia.mock.calls.filter((c) => (c[1]?.method || 'GET') === metodo && c[0] === ruta)
const cuerpoDe = (llamada) => JSON.parse(llamada[1].body)
const confirmar = (v) => vi.spyOn(window, 'confirm').mockReturnValue(v)
const clic = (el) => act(async () => { fireEvent.click(el) })

afterEach(() => vi.restoreAllMocks())

describe('lista de entregas', () => {
  const datos = () => [
    ent('b', 2, {
      titulo: 'La segunda',
      estado: 'programado',
      estadoEfectivo: 'programado',
      publicarEn: '2027-02-15T23:00:00.000Z',
      capitulos: [cap('c1', 4), cap('c2', 5), cap('c3', 6)],
    }),
    ent('a', 1, {
      titulo: 'Primera',
      estado: 'publicado',
      estadoEfectivo: 'publicado',
      capitulos: [cap('p1', 1, 'publicado'), cap('p2', 2, 'publicado'), cap('p3', 3, 'borrador')],
    }),
    ent('d', 12),
  ]
  const filasLista = () =>
    screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/panel/entregas/'))

  it('muestra el orden por número, romano, Sin título, estado con fecha y capítulos publicados', async () => {
    instalar(datos())
    montar('/panel/entregas')
    await screen.findByRole('link', { name: /XII/ })
    const f = filasLista()
    expect(f).toHaveLength(3)
    expect(f[0]).toHaveTextContent('I · Primera')
    expect(f[0]).toHaveTextContent('Publicado')
    expect(f[0]).toHaveTextContent('2 de 3 capítulos publicados')
    expect(f[1]).toHaveTextContent('II · La segunda')
    // 23:00 UTC = 20:00 en Argentina
    expect(f[1]).toHaveTextContent('Programado para el 15 de febrero de 2027 a las 20:00')
    expect(f[1]).toHaveTextContent('0 de 3 capítulos publicados')
    expect(f[2]).toHaveTextContent('XII · Sin título')
    expect(f[2]).toHaveTextContent('Borrador')
    expect(f[2]).toHaveTextContent('0 de 0 capítulos publicados')
    expect(f[0]).toHaveAttribute('href', '/panel/entregas/a')
  })

  it('usa el estado efectivo (un programado vencido figura publicado)', async () => {
    instalar([ent('a', 1, { estado: 'programado', estadoEfectivo: 'publicado', publicarEn: '2020-01-01T03:00:00.000Z' })])
    montar('/panel/entregas')
    const link = await screen.findByRole('link', { name: /I · Sin título/ })
    expect(link).toHaveTextContent('Publicado')
    expect(link).not.toHaveTextContent('Programado')
  })

  it('Crear entrega sugiere el siguiente número, manda POST y abre la nueva', async () => {
    const { espia } = instalar(datos())
    montar('/panel/entregas')
    expect(await screen.findByRole('heading', { name: 'Crear entrega' })).toBeInTheDocument()
    const campo = screen.getByLabelText('Número de la nueva entrega')
    expect(campo).toHaveValue(13)
    fireEvent.change(campo, { target: { value: '14' } })
    await clic(screen.getByRole('button', { name: 'Crear' }))
    await waitFor(() => expect(ubic()).toBe('/panel/entregas/nueva'))
    const posts = llamadas(espia, 'POST', '/api/panel/entregas')
    expect(posts).toHaveLength(1)
    expect(cuerpoDe(posts[0])).toEqual({ numero: 14 })
    expect(await screen.findByRole('heading', { level: 1, name: /Entrega XIV/ })).toBeInTheDocument()
  })

  it('un número inválido no manda nada', async () => {
    const { espia } = instalar(datos())
    montar('/panel/entregas')
    await screen.findByRole('heading', { name: 'Crear entrega' })
    fireEvent.change(screen.getByLabelText('Número de la nueva entrega'), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Escribí un número entero, de 1 en adelante.')
    expect(llamadas(espia, 'POST', '/api/panel/entregas')).toHaveLength(0)
  })

  it('409 al crear muestra el mensaje del backend', async () => {
    instalar(datos(), { 'POST /api/panel/entregas': { status: 409, cuerpo: { error: 'Ya existe esa entrega.' } } })
    montar('/panel/entregas')
    await screen.findByRole('heading', { name: 'Crear entrega' })
    await clic(screen.getByRole('button', { name: 'Crear' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe esa entrega.')
    expect(ubic()).toBe('/panel/entregas')
  })

  it('sin entregas lo dice y deja crear la I', async () => {
    instalar([])
    montar('/panel/entregas')
    expect(await screen.findByText('Todavía no hay entregas.')).toBeInTheDocument()
    expect(screen.getByLabelText('Número de la nueva entrega')).toHaveValue(1)
  })
})

describe('una entrega: datos', () => {
  const base = () =>
    ent('e1', 3, {
      titulo: 'Tres',
      fecha: '2027-03-01T03:00:00.000Z',
      cierre: ['Una línea', 'Otra línea'],
      colofon: 'Colofón viejo',
    })

  async function abrir(entregas, forzar) {
    const r = instalar(entregas, forzar)
    montar('/panel/entregas/e1')
    await screen.findByRole('heading', { level: 1, name: /Entrega III/ })
    return r
  }
  const guardar = () => clic(screen.getByRole('button', { name: 'Guardar datos' }))

  it('el encabezado lleva romano y título', async () => {
    await abrir([base()])
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Entrega III · Tres')
  })

  it('Guardar datos manda PUT solo con los datos de la entrega', async () => {
    const { espia } = await abrir([base()])
    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Nuevo título' } })
    fireEvent.change(screen.getByLabelText('Rango'), { target: { value: 'Capítulos 4 a 6' } })
    await guardar()
    const puts = llamadas(espia, 'PUT', '/api/panel/entregas/e1')
    expect(puts).toHaveLength(1)
    const c = cuerpoDe(puts[0])
    expect(Object.keys(c).sort()).toEqual(
      ['cierre', 'colofon', 'fecha', 'lectura', 'mesPrevisto', 'numero', 'rango', 'titulo'].sort(),
    )
    expect(c.numero).toBe(3)
    expect(c.titulo).toBe('Nuevo título')
    expect(c.rango).toBe('Capítulos 4 a 6')
    expect(c.cierre).toEqual(['Una línea', 'Otra línea'])
    expect(c.colofon).toBe('Colofón viejo')
    expect(await screen.findByText('Guardado.')).toBeInTheDocument()
    expect(llamadas(espia, 'PUT', '/api/panel/entregas/e1/estado')).toHaveLength(0)
  })

  it('con cierre vacío manda cierre []', async () => {
    const { espia } = await abrir([ent('e1', 3)])
    await guardar()
    expect(cuerpoDe(llamadas(espia, 'PUT', '/api/panel/entregas/e1')[0]).cierre).toEqual([])
  })

  it('un cierre con una sola línea se rechaza sin mandar', async () => {
    const { espia } = await abrir([ent('e1', 3)])
    fireEvent.change(screen.getByLabelText('Cierre, primera línea'), { target: { value: 'Solo una' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar datos' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Cargá las dos líneas del cierre, o dejá las dos vacías.')
    expect(llamadas(espia, 'PUT', '/api/panel/entregas/e1')).toHaveLength(0)
  })

  it('un número inválido se rechaza sin mandar', async () => {
    const { espia } = await abrir([base()])
    fireEvent.change(screen.getByLabelText('Número'), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar datos' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('El número tiene que ser un entero de 1 en adelante.')
    expect(llamadas(espia, 'PUT', '/api/panel/entregas/e1')).toHaveLength(0)
  })

  it('400 y 409 muestran el mensaje del backend', async () => {
    const { estado } = await abrir([base()], {
      'PUT /api/panel/entregas/e1': { status: 409, cuerpo: { error: 'Ese número ya está en uso.' } },
    })
    await guardar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Ese número ya está en uso.')
    estado.forzar['PUT /api/panel/entregas/e1'] = { status: 400, cuerpo: { error: 'La fecha no es válida.' } }
    await guardar()
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('La fecha no es válida.'))
  })

  it('la fecha ISO de la API se muestra en hora de Argentina', async () => {
    await abrir([base()])
    // 2027-03-01T03:00Z = 2027-03-01 00:00 en Argentina
    expect(screen.getByLabelText('Fecha que se muestra')).toHaveValue('2027-03-01')
  })
})

describe('una entrega: sugerencia de lectura', () => {
  async function abrir(extra) {
    const r = instalar([ent('e1', 3, extra)])
    montar('/panel/entregas/e1')
    await screen.findByRole('heading', { level: 1, name: /Entrega III/ })
    return r
  }
  const sug = (n, p) => `Sugerencia: ${n} de lectura (${p} palabras, a 230 por minuto).`

  it('2300 palabras: 10 minutos', async () => {
    await abrir({ palabras: 2300 })
    expect(screen.getByText(sug('10 minutos', 2300))).toBeInTheDocument()
  })

  it('redondea para arriba', async () => {
    await abrir({ palabras: 2301 })
    expect(screen.getByText(sug('11 minutos', 2301))).toBeInTheDocument()
  })

  it('poquitas palabras: 1 minuto, en singular', async () => {
    await abrir({ palabras: 5 })
    expect(screen.getByText(sug('1 minuto', 5))).toBeInTheDocument()
    expect(screen.queryByText(/1 minutos/)).toBeNull()
  })

  it('"Usar la sugerencia" completa el campo sin guardar solo', async () => {
    const { espia } = await abrir({ palabras: 2300, lectura: '5 minutos de lectura' })
    const campo = screen.getByLabelText('Lectura')
    expect(campo).toHaveValue('5 minutos de lectura')
    await clic(screen.getByRole('button', { name: 'Usar la sugerencia' }))
    expect(campo).toHaveValue('10 minutos de lectura')
    expect(llamadas(espia, 'PUT', '/api/panel/entregas/e1')).toHaveLength(0)
    await clic(screen.getByRole('button', { name: 'Guardar datos' }))
    expect(cuerpoDe(llamadas(espia, 'PUT', '/api/panel/entregas/e1')[0]).lectura).toBe('10 minutos de lectura')
  })

  it('con 1 minuto el botón pone el singular', async () => {
    await abrir({ palabras: 100 })
    await clic(screen.getByRole('button', { name: 'Usar la sugerencia' }))
    expect(screen.getByLabelText('Lectura')).toHaveValue('1 minuto de lectura')
  })

  it('no pisa nada solo: abrir no cambia el campo', async () => {
    await abrir({ palabras: 2300, lectura: 'Lo que escribió Abril' })
    expect(screen.getByLabelText('Lectura')).toHaveValue('Lo que escribió Abril')
  })

  it('sin palabras (0 o ausentes) no sugiere', async () => {
    await abrir({ palabras: 0 })
    expect(screen.queryByText(/Sugerencia:/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Usar la sugerencia' })).toBeNull()
  })

  it('sin el dato de palabras tampoco', async () => {
    await abrir()
    expect(screen.queryByText(/Sugerencia:/)).toBeNull()
  })
})

describe('una entrega: estado', () => {
  async function abrir(e, forzar) {
    const r = instalar([e], forzar)
    montar('/panel/entregas/e1')
    await screen.findByRole('heading', { level: 1, name: /Entrega/ })
    await screen.findByLabelText('Estado')
    return r
  }
  const cambiar = () => clic(screen.getByRole('button', { name: 'Cambiar estado' }))

  it('ofrece las cuatro opciones', async () => {
    await abrir(ent('e1', 1))
    const opciones = within(screen.getByLabelText('Estado')).getAllByRole('option').map((o) => o.textContent)
    expect(opciones).toEqual(['Borrador', 'Programado', 'Publicado', 'Pausado'])
  })

  it('programado manda publicarEn tal como se escribe (hora de Argentina) y pide confirmación', async () => {
    const { espia } = await abrir(ent('e1', 1))
    const confirma = confirmar(true)
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'programado' } })
    fireEvent.change(screen.getByLabelText('Fecha y hora de publicación'), { target: { value: '2027-02-15T20:00' } })
    await cambiar()
    expect(confirma).toHaveBeenCalledTimes(1)
    expect(confirma.mock.calls[0][0]).toContain('15 de febrero de 2027 a las 20:00')
    const puts = llamadas(espia, 'PUT', '/api/panel/entregas/e1/estado')
    expect(puts).toHaveLength(1)
    expect(cuerpoDe(puts[0])).toEqual({ estado: 'programado', publicarEn: '2027-02-15T20:00' })
  })

  it('un ISO UTC de la API se muestra con 3 horas menos', async () => {
    await abrir(
      ent('e1', 1, { estado: 'programado', estadoEfectivo: 'programado', publicarEn: '2027-02-15T23:30:00.000Z' }),
    )
    expect(screen.getByLabelText('Fecha y hora de publicación')).toHaveValue('2027-02-15T20:30')
    expect(screen.getByText(/Programado para el 15 de febrero de 2027 a las 20:30/)).toBeInTheDocument()
  })

  it('programado sin fecha no manda nada', async () => {
    const { espia } = await abrir(ent('e1', 1))
    const confirma = confirmar(true)
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'programado' } })
    await cambiar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Elegí la fecha y la hora de publicación.')
    expect(confirma).not.toHaveBeenCalled()
    expect(llamadas(espia, 'PUT', '/api/panel/entregas/e1/estado')).toHaveLength(0)
  })

  it('confirmación cancelada no manda nada', async () => {
    const { espia } = await abrir(ent('e1', 1))
    const confirma = confirmar(false)
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'publicado' } })
    await cambiar()
    expect(confirma).toHaveBeenCalledTimes(1)
    expect(llamadas(espia, 'PUT', '/api/panel/entregas/e1/estado')).toHaveLength(0)
  })

  it('publicado confirmado manda solo el estado', async () => {
    const { espia } = await abrir(ent('e1', 1))
    confirmar(true)
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'publicado' } })
    await cambiar()
    expect(cuerpoDe(llamadas(espia, 'PUT', '/api/panel/entregas/e1/estado')[0])).toEqual({ estado: 'publicado' })
    await waitFor(() => expect(screen.getByText(/Estado: Publicado/)).toBeInTheDocument())
  })

  it('un 400 del backend se muestra', async () => {
    await abrir(ent('e1', 1), {
      'PUT /api/panel/entregas/e1/estado': { status: 400, cuerpo: { error: 'La fecha ya pasó.' } },
    })
    confirmar(true)
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'pausado' } })
    await cambiar()
    expect(await screen.findByRole('alert')).toHaveTextContent('La fecha ya pasó.')
  })
})

describe('una entrega: capítulos', () => {
  const con = (caps) => ent('e1', 2, { capitulos: caps })
  async function abrir(e, forzar) {
    const r = instalar([e], forzar)
    montar('/panel/entregas/e1')
    await screen.findByRole('heading', { level: 2, name: 'Capítulos' })
    return r
  }
  const filas = () => screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/panel/capitulos/'))

  it('sin capítulos lo dice', async () => {
    await abrir(con([]))
    expect(screen.getByText('Esta entrega todavía no tiene capítulos.')).toBeInTheDocument()
  })

  it('lista los capítulos con número, título, estado y link al editor', async () => {
    await abrir(
      con([
        cap('x1', 4, 'publicado', { titulo: 'Cuatro' }),
        cap('x2', 5, 'programado', { titulo: null, publicarEn: '2027-02-15T23:00:00.000Z' }),
      ]),
    )
    const f = filas()
    expect(f).toHaveLength(2)
    expect(f[0]).toHaveAttribute('href', '/panel/capitulos/x1')
    expect(f[0]).toHaveTextContent('Capítulo 4 · Cuatro')
    expect(f[0]).toHaveTextContent('Publicado')
    expect(f[1]).toHaveTextContent('Capítulo 5 · Sin título')
    expect(f[1]).toHaveTextContent('Programado para el 15 de febrero de 2027 a las 20:00')
  })

  it('Crear capítulo manda POST y recarga la lista', async () => {
    const { espia } = await abrir(con([cap('x1', 1)]))
    await clic(screen.getByRole('button', { name: 'Crear capítulo' }))
    expect(llamadas(espia, 'POST', '/api/panel/entregas/e1/capitulos')).toHaveLength(1)
    await waitFor(() => expect(filas()).toHaveLength(2))
  })

  it('Subir y Bajar mandan PUT /orden con los ids en el nuevo orden', async () => {
    const { espia } = await abrir(con([cap('x1', 1), cap('x2', 2), cap('x3', 3)]))
    const confirma = confirmar(true)
    const fila = (i) => filas()[i].closest('li')
    await clic(within(fila(2)).getByRole('button', { name: 'Subir' }))
    let puts = llamadas(espia, 'PUT', '/api/panel/entregas/e1/orden')
    expect(cuerpoDe(puts[0])).toEqual({ capitulos: ['x1', 'x3', 'x2'] })
    await waitFor(() => expect(filas()[1]).toHaveAttribute('href', '/panel/capitulos/x3'))
    await waitFor(() => expect(within(fila(0)).getByRole('button', { name: 'Bajar' })).not.toBeDisabled())
    await clic(within(fila(0)).getByRole('button', { name: 'Bajar' }))
    puts = llamadas(espia, 'PUT', '/api/panel/entregas/e1/orden')
    expect(cuerpoDe(puts[1])).toEqual({ capitulos: ['x3', 'x1', 'x2'] })
    // ninguno publicado: no pide confirmación
    expect(confirma).not.toHaveBeenCalled()
  })

  it('el primero no sube y el último no baja', async () => {
    await abrir(con([cap('x1', 1), cap('x2', 2)]))
    const li = filas().map((a) => a.closest('li'))
    expect(within(li[0]).getByRole('button', { name: 'Subir' })).toBeDisabled()
    expect(within(li[1]).getByRole('button', { name: 'Bajar' })).toBeDisabled()
  })

  it('si cambia el número de un capítulo publicado pide confirmación; cancelada no manda', async () => {
    const { espia } = await abrir(con([cap('x1', 1, 'publicado'), cap('x2', 2)]))
    const confirma = confirmar(false)
    fireEvent.click(within(filas()[1].closest('li')).getByRole('button', { name: 'Subir' }))
    expect(confirma).toHaveBeenCalledTimes(1)
    expect(confirma.mock.calls[0][0]).toContain('cambia la dirección')
    expect(confirma.mock.calls[0][0]).toContain('capítulo 1')
    expect(llamadas(espia, 'PUT', '/api/panel/entregas/e1/orden')).toHaveLength(0)
  })

  it('confirmada, manda el nuevo orden', async () => {
    const { espia } = await abrir(con([cap('x1', 1, 'publicado'), cap('x2', 2)]))
    confirmar(true)
    await clic(within(filas()[1].closest('li')).getByRole('button', { name: 'Subir' }))
    expect(cuerpoDe(llamadas(espia, 'PUT', '/api/panel/entregas/e1/orden')[0])).toEqual({ capitulos: ['x2', 'x1'] })
  })

  it('un 409 del backend al ordenar se muestra', async () => {
    await abrir(con([cap('x1', 1), cap('x2', 2)]), {
      'PUT /api/panel/entregas/e1/orden': { status: 409, cuerpo: { error: 'No se puede ordenar ahora.' } },
    })
    await clic(within(filas()[1].closest('li')).getByRole('button', { name: 'Subir' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se puede ordenar ahora.')
  })
})

describe('una entrega: borrar', () => {
  async function abrir(forzar) {
    const r = instalar([ent('e1', 2), ent('e0', 1)], forzar)
    montar('/panel/entregas/e1')
    await screen.findByRole('button', { name: 'Borrar la entrega' })
    return r
  }
  const borrar = () => clic(screen.getByRole('button', { name: 'Borrar la entrega' }))

  it('cancelada no manda nada', async () => {
    const { espia } = await abrir()
    const confirma = confirmar(false)
    await borrar()
    expect(confirma).toHaveBeenCalledTimes(1)
    expect(confirma.mock.calls[0][0]).toContain('¿Borrar la entrega II?')
    expect(llamadas(espia, 'DELETE', '/api/panel/entregas/e1')).toHaveLength(0)
  })

  it('409 muestra el mensaje del backend y se queda', async () => {
    await abrir({
      'DELETE /api/panel/entregas/e1': { status: 409, cuerpo: { error: 'Tiene capítulos publicados.' } },
    })
    confirmar(true)
    await borrar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Tiene capítulos publicados.')
    expect(ubic()).toBe('/panel/entregas/e1')
  })

  it('con éxito vuelve a la lista, sin la borrada', async () => {
    const { espia } = await abrir()
    confirmar(true)
    await borrar()
    expect(llamadas(espia, 'DELETE', '/api/panel/entregas/e1')).toHaveLength(1)
    await waitFor(() => expect(ubic()).toBe('/panel/entregas'))
    const hrefs = () => screen.queryAllByRole('link').map((a) => a.getAttribute('href'))
    await waitFor(() => expect(hrefs()).toContain('/panel/entregas/e0'))
    expect(hrefs()).not.toContain('/panel/entregas/e1')
  })
})

describe('sesión, errores y estilos', () => {
  it('401 al cargar la lista vuelve al formulario de entrada', async () => {
    const { estado } = instalar([ent('a', 1)])
    estado.forzar['GET /api/panel/entregas'] = { status: 401 }
    montar('/panel/entregas')
    expect(await screen.findByRole('heading', { name: 'Entrar al panel' })).toBeInTheDocument()
    expect(ubic()).toBe('/panel')
  })

  it.each([
    ['Guardar datos', 'PUT', '/api/panel/entregas/e1'],
    ['Crear capítulo', 'POST', '/api/panel/entregas/e1/capitulos'],
    ['Cambiar estado', 'PUT', '/api/panel/entregas/e1/estado'],
    ['Borrar la entrega', 'DELETE', '/api/panel/entregas/e1'],
  ])('401 al pulsar %s vuelve al formulario', async (boton, metodo, ruta) => {
    const { estado } = instalar([ent('e1', 1)])
    confirmar(true)
    montar('/panel/entregas/e1')
    await screen.findByRole('button', { name: boton })
    estado.forzar[`${metodo} ${ruta}`] = { status: 401 }
    await clic(screen.getByRole('button', { name: boton }))
    expect(await screen.findByRole('heading', { name: 'Entrar al panel' })).toBeInTheDocument()
  })

  it('una entrega que no existe lo dice', async () => {
    instalar([ent('e1', 1)])
    montar('/panel/entregas/zzz')
    expect(await screen.findByText('No se encontró la entrega.')).toBeInTheDocument()
  })

  it('sin conexión muestra el aviso de red', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (ruta) => {
        if (ruta === '/api/panel/sesion') return new Response(JSON.stringify({ mail: 'a@b.c' }), { status: 200 })
        throw new TypeError('red')
      }),
    )
    montar('/panel/entregas')
    expect(await screen.findByText('No se pudo conectar. Probá de nuevo en un rato.')).toBeInTheDocument()
  })

  it('controles min-h-11, sin redondeos ni sombras', async () => {
    instalar([ent('e1', 2, { capitulos: [cap('x1', 1), cap('x2', 2)] })])
    const { container } = montar('/panel/entregas/e1')
    await screen.findByRole('heading', { level: 2, name: 'Capítulos' })
    const controles = container.querySelectorAll('input, select, textarea, button')
    expect(controles.length).toBeGreaterThan(8)
    for (const c of controles) expect(c.className, c.outerHTML.slice(0, 80)).toMatch(/min-h-11/)
    for (const el of container.querySelectorAll('[class]')) {
      const clases = String(el.getAttribute('class'))
      expect(clases).not.toMatch(/(^|\s)rounded(?!-none)/)
      expect(clases).not.toMatch(/shadow/)
    }
  })

  it('controles de la lista min-h-11', async () => {
    instalar([ent('a', 1)])
    const { container } = montar('/panel/entregas')
    await screen.findByRole('heading', { name: 'Crear entrega' })
    for (const c of container.querySelectorAll('input, button')) expect(c.className).toMatch(/min-h-11/)
    for (const a of container.querySelectorAll('a[href^="/panel/entregas/"]')) expect(a.className).toMatch(/min-h-11/)
  })
})
