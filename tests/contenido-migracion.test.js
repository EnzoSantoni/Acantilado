import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import process from 'node:process'

const raiz = resolve(import.meta.dirname, '..')
const leer = (ruta) => readFileSync(resolve(raiz, ruta), 'utf8')
const lf = (t) => t.replace(/\r\n/g, '\n')


function decodificar(t) {
  return t
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&hellip;/g, '…')
    .replace(/&mdash;/g, '—')
}

const norm = (t) => t.replace(/\s+/g, ' ').trim()

// Devuelve [{tipo:'p'|'sep', texto}] de la sección con ese id.
function deMaqueta(archivo, id) {
  const html = lf(leer(archivo))
  const ini = html.indexOf(`<section id="${id}"`)
  expect(ini).toBeGreaterThan(-1)
  const fin = html.indexOf('</section>', ini)
  const seccion = html.slice(ini, fin)
  const m = seccion.match(/<div[^>]*flex-direction: column[^>]*>([\s\S]*)<\/div>/)
  expect(m).not.toBeNull()
  const ps = [...m[1].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((x) => x[1])
  return ps.map((raw) => {
    const crudo = raw.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')
    if (/^\s*&#10039;\s*$/.test(crudo)) return { tipo: 'sep', texto: '' }
    return { tipo: 'p', texto: norm(decodificar(crudo)) }
  })
}

function deMd(n) {
  const ruta = `contenido/entrega-1/capitulo-${n}.md`
  const bloques = lf(leer(ruta)).trim().split(/\n\s*\n/)
  return bloques.map((b) =>
    b.trim() === '***' ? { tipo: 'sep', texto: '' } : { tipo: 'p', texto: norm(b) },
  )
}

const FUENTES = {
  1: ['docs/boceto/Lectura.dc.html', 'cap1', 22, 0],
  2: ['docs/boceto/Final.dc.html', 'cap2', 33, 1],
  3: ['docs/boceto/Final.dc.html', 'cap3', 25, 0],
}

describe('texto final de la entrega 1 = maqueta de Abril', () => {
  it.each([1, 2, 3])('capitulo-%i.md coincide con la maqueta', (n) => {
    const [archivo, id, parrafos, separadores] = FUENTES[n]
    const maqueta = deMaqueta(archivo, id)
    const md = deMd(n)
    expect(maqueta.filter((x) => x.tipo === 'p')).toHaveLength(parrafos)
    expect(maqueta.filter((x) => x.tipo === 'sep')).toHaveLength(separadores)
    expect(md.filter((x) => x.tipo === 'p')).toHaveLength(parrafos)
    expect(md.filter((x) => x.tipo === 'sep')).toHaveLength(separadores)
    expect(md).toEqual(maqueta)
  })

  it.each([1, 2, 3])('capitulo-%i.md no trae número, título ni enlaces de la maqueta', (n) => {
    const t = lf(leer(`contenido/entrega-1/capitulo-${n}.md`))
    expect(t).not.toMatch(/Continúa en el capítulo/)
    expect(t).not.toMatch(/Fin de la (primera )?entrega/i)
    expect(t).not.toMatch(/La luz puede susurrarte historias/)
    expect(t).not.toMatch(/^\s*#/m)
    expect(t.trim().split('\n')[0]).not.toMatch(/^\d+$/)
  })

  it.each([1, 2, 3])('capitulo-%i.md no contiene "sorteo"', (n) => {
    expect(leer(`contenido/entrega-1/capitulo-${n}.md`)).not.toMatch(/sorteo/i)
  })

  it('migrar-capitulos.mjs sin argumento sale con código != 0 y no toca los .md', () => {
    const antes = [1, 2, 3].map((n) => leer(`contenido/entrega-1/capitulo-${n}.md`))
    const r = spawnSync(process.execPath, ['scripts/migrar-capitulos.mjs'], { cwd: raiz })
    expect(r.status).not.toBe(0)
    const despues = [1, 2, 3].map((n) => leer(`contenido/entrega-1/capitulo-${n}.md`))
    expect(despues).toEqual(antes)
  })

  it('react-markdown y remark-breaks están en dependencies', () => {
    const pkg = JSON.parse(leer('package.json'))
    expect(pkg.dependencies).toHaveProperty('react-markdown')
    expect(pkg.dependencies).toHaveProperty('remark-breaks')
  })
})
