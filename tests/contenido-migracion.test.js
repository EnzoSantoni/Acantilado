import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const raiz = resolve(import.meta.dirname, '..')
const leer = (ruta) => readFileSync(resolve(raiz, ruta), 'utf8')
const lf = (t) => t.replace(/\r\n/g, '\n')

const viejo = lf(leer('src/legacy/data/chapters.js'))

// Extrae el campo `parrafos` (template literal) del capítulo con ese número.
function parrafosDe(numero) {
  const inicio = viejo.indexOf(`{numero: ${numero},`)
  expect(inicio).toBeGreaterThan(-1)
  const marca = 'parrafos: `'
  const desde = viejo.indexOf(marca, inicio) + marca.length
  const hasta = viejo.indexOf('`', desde)
  return viejo.slice(desde, hasta)
}

describe('migración de la entrega 1', () => {
  it.each([1, 2, 3])('capitulo-%i.md conserva el texto del sitio viejo', (n) => {
    let esperado = lf(parrafosDe(n)).trim()
    if (n === 2) {
      // Única transformación admitida: línea en blanco tras un `***` pegado al texto.
      const antes = esperado
      esperado = esperado.replace(/^\*\*\*\n(?!\n)/m, '***\n\n')
      expect(esperado).not.toBe(antes)
    }
    const actual = lf(leer(`contenido/entrega-1/capitulo-${n}.md`)).trim()
    expect(actual).toBe(esperado)
  })

  it('react-markdown y remark-breaks están en dependencies', () => {
    const pkg = JSON.parse(leer('package.json'))
    expect(pkg.dependencies).toHaveProperty('react-markdown')
    expect(pkg.dependencies).toHaveProperty('remark-breaks')
  })
})
