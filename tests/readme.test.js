import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

describe.each(['README.md', 'README.es.md'])('%s', (archivo) => {
  it('existe', () => {
    expect(existsSync(archivo)).toBe(true)
  })

  const texto = existsSync(archivo) ? readFileSync(archivo, 'utf8') : ''

  it('enlaza a contenido/LEEME.md', () => {
    expect(texto).toContain('contenido/LEEME.md')
  })

  it('menciona src/legacy/ y la redirección de /capitulo/ a la portada', () => {
    expect(texto).toContain('src/legacy/')
    expect(texto).toContain('/capitulo/')
  })

  it('no contiene "sorteo"', () => {
    expect(texto.toLowerCase()).not.toContain('sorteo')
  })
})
