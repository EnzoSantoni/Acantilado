// API simulada para los tests del sitio: reemplaza `fetch` y contesta con el JSON que
// devolvería la API real (docs/backend.md) para los datos de la Entrega I.
// Los datos salen de src/data/*.js y contenido/*.md, igual que la migración.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, vi } from 'vitest'
import { act, screen, waitFor } from '@testing-library/react'
import { entregas, lugares } from '../../src/data/entregas.js'
import { textos } from '../../src/data/textos.js'

const raiz = join(import.meta.dirname, '..', '..')
const FECHA_ENTREGA_1 = '2026-12-19T03:00:00.000Z' // 19 de diciembre de 2026, hora de Argentina

export function leerCapitulo(n) {
  return readFileSync(join(raiz, 'contenido', 'entrega-1', `capitulo-${n}.md`), 'utf8').replace(/\r\n?/g, '\n')
}

/** Cuerpo de GET /api/portada con los datos de la Fase 1 (Entrega I publicada, II y III sin publicar). */
export function portadaEntregaI() {
  const [uno, dos, tres] = entregas
  return {
    textos: {
      lineaSuperior: textos.lineaSuperior,
      frase: textos.frase,
      concepto: textos.concepto,
      cajaTitulo: textos.instagramCaja.titulo,
      cajaParrafo: textos.instagramCaja.parrafo,
      calleIntro: textos.lugaresIntro,
      calleCierre: textos.lugaresCierre,
      pie: textos.pieDerechoAutor,
    },
    entregas: [
      { numero: 1, titulo: uno.titulo, estado: 'publicado', fecha: FECHA_ENTREGA_1, rango: uno.rango, lectura: uno.lectura },
      { numero: 2, titulo: dos.titulo, rango: dos.rango, estado: 'no-publicado', mesPrevisto: dos.mesPrevisto },
      { numero: 3, titulo: tres.titulo, rango: tres.rango, estado: 'no-publicado', mesPrevisto: tres.mesPrevisto },
    ],
    lugares: lugares.map((l) => ({ lugar: l.lugar, detalle: l.detalle ?? null, fecha: l.fecha ?? null })),
    destacados: [],
  }
}

/** Cuerpo de GET /api/entregas/1. */
export function entregaI() {
  const e = entregas[0]
  return {
    numero: 1,
    titulo: e.titulo,
    fecha: FECHA_ENTREGA_1,
    cierre: e.cierre,
    colofon: e.colofon,
    capitulos: e.capitulos.map((c) => ({ numero: c.numero, titulo: c.titulo, estado: 'publicado' })),
  }
}

/** Cuerpo de GET /api/entregas/1/capitulos/:c. */
export function capituloI(c) {
  const e = entregas[0]
  const cap = e.capitulos.find((x) => x.numero === c)
  const hay = e.capitulos.length
  return {
    numero: c,
    titulo: cap.titulo,
    texto: leerCapitulo(c),
    id: `capitulo-${c}`,
    esUltimo: c >= hay,
    siguiente: c < hay ? { numero: c + 1, estado: 'publicado' } : null,
    comentarios: [],
  }
}

/** Todas las rutas de la Entrega I: { ruta: cuerpo }. */
export function rutasEntregaI() {
  const rutas = { '/api/portada': portadaEntregaI(), '/api/entregas/1': entregaI() }
  for (const c of [1, 2, 3]) rutas[`/api/entregas/1/capitulos/${c}`] = capituloI(c)
  return rutas
}

/**
 * Reemplaza `fetch`. `rutas` es { ruta: cuerpo | { __estado: 500 } | (ruta) => cuerpo | Promise }.
 * Lo que no está en `rutas` contesta 404. Devuelve el espía de `fetch`.
 */
export function instalarApi(rutas = rutasEntregaI()) {
  const espia = vi.fn(async (ruta) => {
    const origen = rutas[ruta]
    if (origen === undefined) return new Response('{"error":"No encontrado"}', { status: 404 })
    const valor = typeof origen === 'function' ? await origen(ruta) : origen
    if (valor && typeof valor === 'object' && '__estado' in valor) {
      return new Response('{"error":"Error"}', { status: valor.__estado })
    }
    return new Response(JSON.stringify(valor), { status: 200, headers: { 'Content-Type': 'application/json' } })
  })
  vi.stubGlobal('fetch', espia)
  return espia
}

export const pedidos = (espia) => espia.mock.calls.map((c) => c[0])

/**
 * Espera a que termine de cargar: ya no está "Cargando…", ni siquiera después de una redirección
 * (que vuelve a cargar la página de destino). Exige que siga sin aparecer un instante después.
 */
export async function esperarCarga() {
  for (let i = 0; i < 3; i++) {
    await waitFor(() => expect(screen.queryByText('Cargando…')).toBeNull())
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
  }
  expect(screen.queryByText('Cargando…')).toBeNull()
}
