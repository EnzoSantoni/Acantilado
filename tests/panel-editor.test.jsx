import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../src/App.jsx'
import CapituloDelSitio from '../src/components/Capitulo.jsx'

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}
const ubic = () => screen.getByTestId('ubicacion').textContent
function montar(ruta = '/panel/capitulos/c1') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
    </MemoryRouter>,
  )
}

const capitulo = (extra = {}) => ({
  id: 'c1',
  numero: 4,
  entrega: { id: 'e1', numero: 3 },
  estado: 'borrador',
  estadoEfectivo: 'borrador',
  publicarEn: null,
  cambiosEn: null,
  borrador: { titulo: 'El faro', texto: 'Primer texto.' },
  publicado: null,
  ...extra,
})
const publicadoIgual = (extra = {}) =>
  capitulo({
    estado: 'publicado',
    estadoEfectivo: 'publicado',
    publicado: { titulo: 'El faro', texto: 'Primer texto.' },
    ...extra,
  })

// API simulada. `forzar["METODO ruta"]` = función (op) => Response | undefined | lanza.
function instalar(cap, { forzar = {}, versiones = [] } = {}) {
  const estado = { cap, forzar, versiones }
  const json = (s, c) =>
    s === 204 ? new Response(null, { status: 204 }) : new Response(JSON.stringify(c ?? { error: 'x' }), { status: s })
  const espia = vi.fn(async (ruta, op = {}) => {
    const metodo = op.method || 'GET'
    const f = estado.forzar[`${metodo} ${ruta}`]
    if (f) {
      const r = await f(op)
      if (r) return r
    }
    if (ruta === '/api/panel/sesion') return json(200, { mail: 'abril@ejemplo.com' })
    const cuerpo = op.body ? JSON.parse(op.body) : undefined
    const base = `/api/panel/capitulos/${estado.cap.id}`
    if (ruta === base && metodo === 'GET') return json(200, estado.cap)
    if (ruta === `${base}/borrador` && metodo === 'PUT') {
      estado.cap = { ...estado.cap, borrador: { titulo: cuerpo.titulo || null, texto: cuerpo.texto } }
      return json(200, { ok: true })
    }
    if (ruta === `${base}/versiones`) return json(200, estado.versiones)
    if (metodo === 'GET' && ruta.startsWith(`${base}/versiones/`)) {
      const v = estado.versiones.find((x) => ruta === `${base}/versiones/${x.id}`)
      return v ? json(200, v) : json(404, { error: 'No se encontró la versión.' })
    }
    if (ruta.startsWith(`${base}/versiones/`) && ruta.endsWith('/restaurar') && metodo === 'POST') {
      const v = estado.versiones.find((x) => ruta.includes(`/${x.id}/`))
      estado.cap = { ...estado.cap, borrador: { titulo: v.titulo, texto: v.texto } }
      return json(200, estado.cap)
    }
    if (ruta === `${base}/estado` && metodo === 'PUT') {
      estado.cap = { ...estado.cap, estado: cuerpo.estado, estadoEfectivo: cuerpo.estado, publicarEn: cuerpo.publicarEn ?? null }
      return json(200, estado.cap)
    }
    if (ruta === `${base}/publicar-cambios` && metodo === 'POST') return json(200, estado.cap)
    if (ruta === base && metodo === 'DELETE') return json(204)
    return json(404)
  })
  vi.stubGlobal('fetch', espia)
  return { estado, espia }
}
const llamadas = (espia, metodo, ruta) =>
  espia.mock.calls.filter((c) => (c[1]?.method || 'GET') === metodo && c[0] === ruta)
const cuerpoDe = (l) => JSON.parse(l[1].body)
const PUT_BORRADOR = '/api/panel/capitulos/c1/borrador'
const confirmar = (v) => vi.spyOn(window, 'confirm').mockReturnValue(v)
const clic = (el) => act(async () => { fireEvent.click(el) })
const cambiar = (el, value) => act(async () => { fireEvent.change(el, { target: { value } }) })
const avanzar = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
const abierto = async () => {
  await screen.findByLabelText('Texto')
  return screen.getByLabelText('Texto')
}
const falsos = () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  vi.setSystemTime(new Date('2026-12-18T15:30:00.000Z'))
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('editor: pantalla', () => {
  it('muestra título, texto del borrador, entrega en romano y el link de vuelta', async () => {
    instalar(capitulo())
    montar()
    const area = await abierto()
    expect(area).toHaveValue('Primer texto.')
    expect(screen.getByLabelText(/^Título/)).toHaveValue('El faro')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Capítulo 4')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('III')
    expect(screen.getByRole('link', { name: /Volver a la entrega/ })).toHaveAttribute('href', '/panel/entregas/e1')
  })

  it('capítulo inexistente: "No se encontró el capítulo."', async () => {
    instalar(capitulo(), { forzar: { 'GET /api/panel/capitulos/c1': () => new Response('{"error":"x"}', { status: 404 }) } })
    montar()
    expect(await screen.findByText('No se encontró el capítulo.')).toBeInTheDocument()
  })

  it('401 al cargar: vuelve al formulario de entrada', async () => {
    instalar(capitulo(), { forzar: { 'GET /api/panel/capitulos/c1': () => new Response('{}', { status: 401 }) } })
    montar()
    expect(await screen.findByRole('heading', { name: 'Entrar al panel' })).toBeInTheDocument()
  })

  it('controles de 44 px de alto como mínimo, sin redondeos ni sombras', async () => {
    instalar(publicadoIgual())
    montar()
    await abierto()
    await clic(screen.getByRole('button', { name: 'Ver el historial' }))
    const raiz = document.body
    const controles = raiz.querySelectorAll('main button, main input, main select, main textarea, main a[href^="/panel/entregas"]')
    expect(controles.length).toBeGreaterThan(8)
    for (const c of controles) expect(c.className, c.outerHTML.slice(0, 80)).toContain('min-h-11')
    for (const el of raiz.querySelectorAll('main *')) {
      const cl = el.getAttribute('class') || ''
      expect(cl, el.tagName).not.toMatch(/rounded-(?!none)|shadow/)
    }
  })
})

describe('editor: botones de formato', () => {
  it('Cursiva con selección envuelve en *…*', async () => {
    instalar(capitulo())
    montar()
    const area = await abierto()
    await cambiar(area, 'hola mundo cruel')
    area.setSelectionRange(5, 10)
    await clic(screen.getByRole('button', { name: 'Cursiva' }))
    expect(area).toHaveValue('hola *mundo* cruel')
  })

  it('Cursiva sin selección inserta ** con el cursor en el medio', async () => {
    instalar(capitulo())
    montar()
    const area = await abierto()
    await cambiar(area, 'abcd')
    area.setSelectionRange(2, 2)
    await clic(screen.getByRole('button', { name: 'Cursiva' }))
    expect(area).toHaveValue('ab**cd')
    expect(area.selectionStart).toBe(3)
    expect(area.selectionEnd).toBe(3)
  })

  it('Separador de escena deja *** con una línea en blanco antes y después', async () => {
    instalar(capitulo())
    montar()
    const area = await abierto()
    await cambiar(area, 'uno dos')
    area.setSelectionRange(3, 3)
    await clic(screen.getByRole('button', { name: 'Separador de escena' }))
    expect(area).toHaveValue('uno\n\n***\n\ndos')
  })
})

describe('editor: autoguardado', () => {
  it('no manda antes de 2 s; a los 2 s manda {titulo, texto} y dice "Guardado a las 12:30"', async () => {
    const { espia } = instalar(capitulo())
    montar()
    const area = await abierto()
    falsos()
    await cambiar(area, 'Texto nuevo')
    await cambiar(screen.getByLabelText(/^Título/), 'Otro título')
    await avanzar(1999)
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(0)
    await avanzar(1)
    await avanzar(0)
    const l = llamadas(espia, 'PUT', PUT_BORRADOR)
    expect(l).toHaveLength(1)
    expect(cuerpoDe(l[0])).toEqual({ titulo: 'Otro título', texto: 'Texto nuevo' })
    expect(screen.getByText('Guardado a las 12:30')).toBeInTheDocument()
  })

  it('seguir escribiendo reinicia la espera', async () => {
    const { espia } = instalar(capitulo())
    montar()
    const area = await abierto()
    falsos()
    await cambiar(area, 'a')
    await avanzar(1500)
    await cambiar(area, 'ab')
    await avanzar(1500)
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(0)
    await avanzar(600)
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(1)
  })

  it('muestra "Guardando…" mientras el pedido está en vuelo', async () => {
    let soltar
    const { espia } = instalar(capitulo(), {
      forzar: { [`PUT ${PUT_BORRADOR}`]: () => new Promise((r) => { soltar = () => r(new Response('{"ok":true}', { status: 200 })) }) },
    })
    montar()
    const area = await abierto()
    falsos()
    await cambiar(area, 'Texto nuevo')
    await avanzar(2000)
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(1)
    expect(screen.getByText('Guardando…')).toBeInTheDocument()
    await act(async () => { soltar() })
    await avanzar(0)
    expect(screen.getByText('Guardado a las 12:30')).toBeInTheDocument()
  })

  it('sin conexión muestra el aviso y reintenta cada 5 s hasta que guarda', async () => {
    let n = 0
    const { espia } = instalar(capitulo(), {
      forzar: {
        [`PUT ${PUT_BORRADOR}`]: () => {
          n += 1
          if (n <= 2) throw new TypeError('Failed to fetch')
        },
      },
    })
    montar()
    const area = await abierto()
    falsos()
    await cambiar(area, 'Texto nuevo')
    await avanzar(2000)
    expect(screen.getByText('Sin conexión: no se guardó')).toBeInTheDocument()
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(1)
    await avanzar(4999)
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(1)
    await avanzar(1)
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(2)
    expect(screen.getByText('Sin conexión: no se guardó')).toBeInTheDocument()
    await avanzar(5000)
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(3)
    expect(screen.getByText('Guardado a las 12:30')).toBeInTheDocument()
    expect(screen.queryByText(/Sin conexión/)).toBeNull()
  })

  it.each([
    [400, { error: 'El título es muy largo.' }, 'El título es muy largo.'],
    [409, { error: 'Otro cambio se guardó antes.' }, 'Otro cambio se guardó antes.'],
    [413, {}, 'Lo que escribiste es demasiado largo.'],
  ])('%i muestra el mensaje y no reintenta', async (status, cuerpo, mensaje) => {
    const { espia } = instalar(capitulo(), {
      forzar: { [`PUT ${PUT_BORRADOR}`]: () => new Response(JSON.stringify(cuerpo), { status }) },
    })
    montar()
    const area = await abierto()
    falsos()
    await cambiar(area, 'Texto nuevo')
    await avanzar(2000)
    expect(screen.getByText(mensaje)).toBeInTheDocument()
    await avanzar(30000)
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(1)
  })

  it('401 al guardar: vuelve al formulario de entrada', async () => {
    instalar(capitulo(), { forzar: { [`PUT ${PUT_BORRADOR}`]: () => new Response('{}', { status: 401 }) } })
    montar()
    const area = await abierto()
    falsos()
    await cambiar(area, 'Texto nuevo')
    await avanzar(2000)
    expect(screen.getByRole('heading', { name: 'Entrar al panel' })).toBeInTheDocument()
  })

  it('al salir de la pantalla con cambios sin guardar, los manda', async () => {
    const { espia } = instalar(capitulo())
    const { unmount } = montar()
    const area = await abierto()
    await cambiar(area, 'Se me quedó sin guardar')
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(0)
    unmount()
    const l = llamadas(espia, 'PUT', PUT_BORRADOR)
    expect(l).toHaveLength(1)
    expect(cuerpoDe(l[0]).texto).toBe('Se me quedó sin guardar')
  })

  it('al salir sin cambios no manda nada', async () => {
    const { espia } = instalar(capitulo())
    const { unmount } = montar()
    await abierto()
    unmount()
    expect(llamadas(espia, 'PUT', PUT_BORRADOR)).toHaveLength(0)
  })
})

describe('editor: estado', () => {
  const RUTA_ESTADO = '/api/panel/capitulos/c1/estado'

  it('programado manda la hora de Argentina tal cual, con confirmación, y muestra el aviso', async () => {
    const { espia } = instalar(capitulo())
    const conf = confirmar(true)
    montar()
    await abierto()
    await cambiar(screen.getByLabelText('Estado del capítulo'), 'programado')
    await cambiar(screen.getByLabelText('Fecha y hora de publicación'), '2027-03-01T10:00')
    await clic(screen.getByRole('button', { name: 'Cambiar estado' }))
    expect(conf).toHaveBeenCalledWith('El capítulo se va a publicar el 1 de marzo de 2027 a las 10:00.')
    await waitFor(() => expect(llamadas(espia, 'PUT', RUTA_ESTADO)).toHaveLength(1))
    expect(cuerpoDe(llamadas(espia, 'PUT', RUTA_ESTADO)[0])).toEqual({
      estado: 'programado',
      publicarEn: '2027-03-01T10:00',
    })
    expect(await screen.findByText('Listo: cambió el estado.')).toBeInTheDocument()
  })

  it('si cancela la confirmación no manda nada', async () => {
    const { espia } = instalar(capitulo())
    const conf = confirmar(false)
    montar()
    await abierto()
    await cambiar(screen.getByLabelText('Estado del capítulo'), 'publicado')
    await clic(screen.getByRole('button', { name: 'Cambiar estado' }))
    expect(conf).toHaveBeenCalledWith('El capítulo va a quedar visible para todos.')
    expect(llamadas(espia, 'PUT', RUTA_ESTADO)).toHaveLength(0)
  })

  it('programado sin fecha: "Elegí la fecha y la hora."', async () => {
    const { espia } = instalar(capitulo())
    const conf = confirmar(true)
    montar()
    await abierto()
    await cambiar(screen.getByLabelText('Estado del capítulo'), 'programado')
    await clic(screen.getByRole('button', { name: 'Cambiar estado' }))
    expect(screen.getByText('Elegí la fecha y la hora.')).toBeInTheDocument()
    expect(conf).not.toHaveBeenCalled()
    expect(llamadas(espia, 'PUT', RUTA_ESTADO)).toHaveLength(0)
  })

  it('un capítulo programado muestra su fecha en hora de Argentina', async () => {
    instalar(capitulo({ estado: 'programado', estadoEfectivo: 'programado', publicarEn: '2027-02-15T23:00:00.000Z' }))
    montar()
    await abierto()
    expect(screen.getByText(/Programado para el 15 de febrero de 2027 a las 20:00/)).toBeInTheDocument()
    expect(screen.getByLabelText('Fecha y hora de publicación')).toHaveValue('2027-02-15T20:00')
  })
})

describe('editor: publicar cambios', () => {
  const RUTA_POST = '/api/panel/capitulos/c1/publicar-cambios'

  it('no aparece si el capítulo no está publicado', async () => {
    instalar(capitulo())
    montar()
    await abierto()
    expect(screen.queryByRole('button', { name: 'Publicar cambios' })).toBeNull()
    expect(screen.queryByText('Estás editando cambios que todavía no se ven.')).toBeNull()
  })

  it('publicado y sin diferencias: no hay botón; al escribir algo distinto, aparece', async () => {
    instalar(publicadoIgual())
    montar()
    const area = await abierto()
    expect(screen.queryByRole('button', { name: 'Publicar cambios' })).toBeNull()
    expect(screen.queryByText('Estás editando cambios que todavía no se ven.')).toBeNull()
    await cambiar(area, 'Primer texto, cambiado.')
    expect(screen.getByRole('button', { name: 'Publicar cambios' })).toBeInTheDocument()
    expect(screen.getByText('Estás editando cambios que todavía no se ven.')).toBeInTheDocument()
    await cambiar(area, 'Primer texto.')
    expect(screen.queryByRole('button', { name: 'Publicar cambios' })).toBeNull()
    expect(screen.queryByText('Estás editando cambios que todavía no se ven.')).toBeNull()
  })

  it('el aviso de cambios no aparece en un borrador aunque se escriba', async () => {
    instalar(capitulo())
    montar()
    const area = await abierto()
    await cambiar(area, 'Otra cosa')
    expect(screen.queryByText('Estás editando cambios que todavía no se ven.')).toBeNull()
  })

  it('ahora: guarda y manda POST sin "en"', async () => {
    const { espia } = instalar(publicadoIgual())
    const conf = confirmar(true)
    montar()
    const area = await abierto()
    await cambiar(area, 'Texto corregido')
    await clic(screen.getByRole('button', { name: 'Publicar cambios' }))
    expect(conf).toHaveBeenCalledWith('Los cambios van a quedar visibles para todos ahora.')
    await waitFor(() => expect(llamadas(espia, 'POST', RUTA_POST)).toHaveLength(1))
    const post = llamadas(espia, 'POST', RUTA_POST)[0]
    expect(post[1].body === undefined || !('en' in JSON.parse(post[1].body))).toBe(true)
    expect(cuerpoDe(llamadas(espia, 'PUT', PUT_BORRADOR)[0]).texto).toBe('Texto corregido')
    expect(await screen.findByText('Listo: se publicaron los cambios.')).toBeInTheDocument()
  })

  it('cancelar la confirmación no manda nada', async () => {
    const { espia } = instalar(publicadoIgual())
    confirmar(false)
    montar()
    const area = await abierto()
    await cambiar(area, 'Texto corregido')
    await clic(screen.getByRole('button', { name: 'Publicar cambios' }))
    expect(llamadas(espia, 'POST', RUTA_POST)).toHaveLength(0)
  })

  it('en una fecha: manda "en" como AAAA-MM-DDTHH:mm (hora de Argentina)', async () => {
    const { espia } = instalar(publicadoIgual())
    const conf = confirmar(true)
    montar()
    const area = await abierto()
    await cambiar(area, 'Texto corregido')
    await cambiar(screen.getByLabelText('Cuándo'), 'fecha')
    await cambiar(screen.getByLabelText('Fecha y hora de publicación de los cambios'), '2027-03-01T10:00')
    await clic(screen.getByRole('button', { name: 'Publicar cambios' }))
    expect(conf).toHaveBeenCalledWith('Los cambios se van a publicar el 1 de marzo de 2027 a las 10:00.')
    await waitFor(() => expect(llamadas(espia, 'POST', RUTA_POST)).toHaveLength(1))
    expect(cuerpoDe(llamadas(espia, 'POST', RUTA_POST)[0])).toEqual({ en: '2027-03-01T10:00' })
    expect(await screen.findByText('Listo: los cambios quedaron programados.')).toBeInTheDocument()
  })

  it('en una fecha sin elegirla: "Elegí la fecha y la hora."', async () => {
    const { espia } = instalar(publicadoIgual())
    confirmar(true)
    montar()
    const area = await abierto()
    await cambiar(area, 'Texto corregido')
    await cambiar(screen.getByLabelText('Cuándo'), 'fecha')
    await clic(screen.getByRole('button', { name: 'Publicar cambios' }))
    expect(screen.getByText('Elegí la fecha y la hora.')).toBeInTheDocument()
    expect(llamadas(espia, 'POST', RUTA_POST)).toHaveLength(0)
  })
})

describe('editor: historial', () => {
  const versiones = [
    { id: 'v2', guardada: '2026-12-10T23:30:00.000Z', motivo: 'autoguardado', palabras: 120, titulo: 'Viejo', texto: 'Texto de la versión dos.' },
    { id: 'v1', guardada: '2026-12-01T03:05:00.000Z', motivo: 'publicacion', palabras: 1, titulo: null, texto: 'Uno' },
  ]

  it('lista cada versión con fecha en hora de Argentina y palabras', async () => {
    instalar(capitulo(), { versiones })
    montar()
    await abierto()
    expect(screen.queryByText('Volver a esta versión')).toBeNull()
    await clic(screen.getByRole('button', { name: 'Ver el historial' }))
    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('10 de diciembre de 2026 a las 20:30')
    expect(items[0]).toHaveTextContent('120 palabras')
    // 03:05 UTC es el día anterior, 00:05, en Argentina
    expect(items[1]).toHaveTextContent('1 de diciembre de 2026 a las 00:05')
    expect(items[1]).toHaveTextContent('1 palabra')
    expect(items[1]).not.toHaveTextContent('1 palabras')
    expect(within(items[0]).getByRole('button', { name: 'Volver a esta versión' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ocultar el historial' })).toBeInTheDocument()
  })

  it('sin versiones: "Todavía no hay versiones guardadas."', async () => {
    instalar(capitulo(), { versiones: [] })
    montar()
    await abierto()
    await clic(screen.getByRole('button', { name: 'Ver el historial' }))
    expect(await screen.findByText('Todavía no hay versiones guardadas.')).toBeInTheDocument()
  })

  it('cancelar la confirmación no restaura', async () => {
    const { espia } = instalar(capitulo(), { versiones })
    const conf = confirmar(false)
    montar()
    const area = await abierto()
    await clic(screen.getByRole('button', { name: 'Ver el historial' }))
    const botones = await screen.findAllByRole('button', { name: 'Volver a esta versión' })
    await clic(botones[0])
    expect(conf).toHaveBeenCalledWith(
      'El texto que está en el borrador se reemplaza por la versión del 10 de diciembre de 2026 a las 20:30. No se publica.',
    )
    expect(espia.mock.calls.filter((c) => String(c[0]).includes('restaurar'))).toHaveLength(0)
    expect(area).toHaveValue('Primer texto.')
  })

  it('aceptar restaura (POST) y reemplaza el texto y el título en pantalla', async () => {
    const { espia } = instalar(capitulo(), { versiones })
    confirmar(true)
    montar()
    const area = await abierto()
    await clic(screen.getByRole('button', { name: 'Ver el historial' }))
    const botones = await screen.findAllByRole('button', { name: 'Volver a esta versión' })
    await clic(botones[0])
    await waitFor(() => expect(llamadas(espia, 'POST', '/api/panel/capitulos/c1/versiones/v2/restaurar')).toHaveLength(1))
    await waitFor(() => expect(area).toHaveValue('Texto de la versión dos.'))
    expect(screen.getByLabelText(/^Título/)).toHaveValue('Viejo')
    expect(await screen.findByText('Listo: volvió esa versión al borrador.')).toBeInTheDocument()
  })

  it('Ver pide la versión y la muestra con la cursiva; Ocultar la esconde', async () => {
    const vs = [
      { id: 'v2', guardada: '2026-12-10T23:30:00.000Z', motivo: 'autoguardado', palabras: 4, titulo: 'Viejo', texto: 'Una *cursiva* aquí.' },
      versiones[1],
    ]
    const { espia } = instalar(capitulo(), { versiones: vs })
    montar()
    await abierto()
    await clic(screen.getByRole('button', { name: 'Ver el historial' }))
    const items = await screen.findAllByRole('listitem')
    expect(llamadas(espia, 'GET', '/api/panel/capitulos/c1/versiones/v2')).toHaveLength(0)
    await clic(within(items[0]).getByRole('button', { name: 'Ver' }))
    await waitFor(() => expect(llamadas(espia, 'GET', '/api/panel/capitulos/c1/versiones/v2')).toHaveLength(1))
    const em = await waitFor(() => {
      const e = items[0].querySelector('em')
      expect(e).not.toBeNull()
      return e
    })
    expect(em).toHaveTextContent('cursiva')
    expect(items[0]).toHaveTextContent('Una cursiva aquí.')
    // el otro item no se abrió
    expect(items[1].querySelector('em')).toBeNull()
    await clic(within(items[0]).getByRole('button', { name: 'Ocultar' }))
    expect(items[0].querySelector('em')).toBeNull()
    expect(within(items[0]).getByRole('button', { name: 'Ver' })).toBeInTheDocument()
    expect(within(items[0]).getByRole('button', { name: 'Volver a esta versión' })).toBeInTheDocument()
  })

  it('restaurar desde la versión que se está viendo', async () => {
    const { espia } = instalar(capitulo(), { versiones })
    confirmar(true)
    montar()
    const area = await abierto()
    await clic(screen.getByRole('button', { name: 'Ver el historial' }))
    const items = await screen.findAllByRole('listitem')
    await clic(within(items[0]).getByRole('button', { name: 'Ver' }))
    await waitFor(() => expect(items[0]).toHaveTextContent('Texto de la versión dos.'))
    const botones = within(items[0]).getAllByRole('button', { name: 'Volver a esta versión' })
    expect(botones).toHaveLength(1)
    await clic(botones[0])
    await waitFor(() => expect(llamadas(espia, 'POST', '/api/panel/capitulos/c1/versiones/v2/restaurar')).toHaveLength(1))
    await waitFor(() => expect(area).toHaveValue('Texto de la versión dos.'))
  })

  it('restaurar con cambios sin guardar los guarda antes', async () => {
    const { espia } = instalar(capitulo(), { versiones })
    confirmar(true)
    montar()
    const area = await abierto()
    await clic(screen.getByRole('button', { name: 'Ver el historial' }))
    const botones = await screen.findAllByRole('button', { name: 'Volver a esta versión' })
    await cambiar(area, 'Algo a medio escribir')
    await clic(botones[1])
    await waitFor(() => expect(llamadas(espia, 'POST', '/api/panel/capitulos/c1/versiones/v1/restaurar')).toHaveLength(1))
    const orden = espia.mock.calls.map((c) => `${c[1]?.method || 'GET'} ${c[0]}`)
    expect(orden.indexOf(`PUT ${PUT_BORRADOR}`)).toBeGreaterThan(-1)
    expect(orden.indexOf(`PUT ${PUT_BORRADOR}`)).toBeLessThan(
      orden.indexOf('POST /api/panel/capitulos/c1/versiones/v1/restaurar'),
    )
  })
})

describe('editor: vista previa', () => {
  const texto = 'Primero *con cursiva* y más.\n\n***\n\nDespués de la escena.'

  it('usa el componente del sitio: mismo render que la página del capítulo', async () => {
    instalar(capitulo({ borrador: { titulo: 'El faro', texto } }))
    const sitio = render(<CapituloDelSitio numero={4} titulo="El faro" texto={texto} nivel="h3" />)
    const esperado = sitio.container.querySelector('article').innerHTML
    sitio.unmount()
    montar()
    await abierto()
    expect(screen.queryByRole('separator')).toBeNull()
    await clic(screen.getByRole('button', { name: 'Ver la vista previa' }))
    const articulo = document.querySelector('main article')
    expect(articulo).not.toBeNull()
    expect(articulo.innerHTML).toBe(esperado)
    expect(articulo.querySelector('em')).toHaveTextContent('con cursiva')
    expect(within(articulo).getByRole('separator')).toHaveTextContent('✧')
    expect(screen.getByRole('button', { name: 'Ocultar la vista previa' })).toBeInTheDocument()
  })

  it('refleja lo que se escribe, sin guardar', async () => {
    instalar(capitulo())
    montar()
    const area = await abierto()
    await cambiar(area, 'Recién *escrito*')
    await clic(screen.getByRole('button', { name: 'Ver la vista previa' }))
    expect(document.querySelector('main article em')).toHaveTextContent('escrito')
  })
})

describe('editor: borrar', () => {
  it('pide confirmación y si cancela no manda nada', async () => {
    const { espia } = instalar(capitulo())
    const conf = confirmar(false)
    montar()
    await abierto()
    await clic(screen.getByRole('button', { name: 'Borrar el capítulo' }))
    expect(conf).toHaveBeenCalledWith('¿Borrar el capítulo 4? Se borra para siempre.')
    expect(llamadas(espia, 'DELETE', '/api/panel/capitulos/c1')).toHaveLength(0)
  })

  it('409 muestra el mensaje de la API y se queda', async () => {
    instalar(capitulo(), {
      forzar: {
        'DELETE /api/panel/capitulos/c1': () =>
          new Response(JSON.stringify({ error: 'Pausá el capítulo antes de borrarlo.' }), { status: 409 }),
      },
    })
    confirmar(true)
    montar()
    await abierto()
    await clic(screen.getByRole('button', { name: 'Borrar el capítulo' }))
    expect(await screen.findByText('Pausá el capítulo antes de borrarlo.')).toBeInTheDocument()
    expect(ubic()).toBe('/panel/capitulos/c1')
  })

  it('éxito vuelve a la entrega', async () => {
    const { espia } = instalar(capitulo())
    confirmar(true)
    montar()
    await abierto()
    await clic(screen.getByRole('button', { name: 'Borrar el capítulo' }))
    await waitFor(() => expect(ubic()).toBe('/panel/entregas/e1'))
    expect(llamadas(espia, 'DELETE', '/api/panel/capitulos/c1')).toHaveLength(1)
  })

  it('401 al borrar: vuelve al formulario de entrada', async () => {
    instalar(capitulo(), { forzar: { 'DELETE /api/panel/capitulos/c1': () => new Response('{}', { status: 401 }) } })
    confirmar(true)
    montar()
    await abierto()
    await clic(screen.getByRole('button', { name: 'Borrar el capítulo' }))
    expect(await screen.findByRole('heading', { name: 'Entrar al panel' })).toBeInTheDocument()
  })
})

describe('entrega: aviso de estado', () => {
  it('"Listo: cambió el estado." se ve después de cambiarlo', async () => {
    const entrega = {
      id: 'e1', numero: 3, titulo: null, estado: 'borrador', estadoEfectivo: 'borrador', publicarEn: null,
      fecha: null, mesPrevisto: null, rango: null, lectura: null, cierre: [], colofon: null, capitulos: [],
    }
    const json = (s, c) => new Response(JSON.stringify(c), { status: s })
    const espia = vi.fn(async (ruta, op = {}) => {
      const metodo = op.method || 'GET'
      if (ruta === '/api/panel/sesion') return json(200, { mail: 'a@b.c' })
      if (ruta === '/api/panel/entregas/e1' && metodo === 'GET') return json(200, entrega)
      if (ruta === '/api/panel/entregas/e1/estado' && metodo === 'PUT') {
        const c = JSON.parse(op.body)
        entrega.estado = entrega.estadoEfectivo = c.estado
        return json(200, entrega)
      }
      return json(404, { error: 'x' })
    })
    vi.stubGlobal('fetch', espia)
    confirmar(true)
    montar('/panel/entregas/e1')
    const sel = await screen.findByLabelText('Estado')
    await cambiar(sel, 'publicado')
    await clic(screen.getByRole('button', { name: 'Cambiar estado' }))
    expect(await screen.findByText('Listo: cambió el estado.')).toBeInTheDocument()
  })
})
