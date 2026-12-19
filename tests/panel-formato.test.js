import { describe, expect, it } from 'vitest'
import { cursiva, separador } from '../src/panel/formato.js'

describe('formato: cursiva', () => {
  it('con selección la envuelve en *…* y deja seleccionado el mismo texto', () => {
    const r = cursiva('hola mundo cruel', 5, 10)
    expect(r.texto).toBe('hola *mundo* cruel')
    expect(r.texto.slice(r.ini, r.fin)).toBe('mundo')
  })

  it('sin selección inserta ** con el cursor en el medio', () => {
    const r = cursiva('abcd', 2, 2)
    expect(r.texto).toBe('ab**cd')
    expect(r.ini).toBe(3)
    expect(r.fin).toBe(3)
  })

  it('sin selección en un texto vacío', () => {
    expect(cursiva('', 0, 0)).toEqual({ texto: '**', ini: 1, fin: 1 })
  })
})

describe('formato: separador', () => {
  const triples = (t) => (t.match(/\n{3,}/g) || []).length

  it('al principio: *** y una línea en blanco después', () => {
    expect(separador('texto', 0, 0).texto).toBe('***\n\ntexto')
  })

  it('en el medio: una línea en blanco antes y después', () => {
    expect(separador('uno dos', 3, 3).texto).toBe('uno\n\n***\n\ndos')
  })

  it('en el medio, sin duplicar líneas en blanco que ya había', () => {
    const r = separador('uno\n\n\n\ndos', 4, 4)
    expect(r.texto).toBe('uno\n\n***\n\ndos')
    expect(triples(r.texto)).toBe(0)
  })

  it('pegado a un salto de línea simple', () => {
    expect(separador('uno\ndos', 4, 4).texto).toBe('uno\n\n***\n\ndos')
  })

  it('al final: línea en blanco antes y después', () => {
    const r = separador('uno', 3, 3)
    expect(r.texto).toBe('uno\n\n***\n\n')
    expect(triples(r.texto)).toBe(0)
  })

  it('al final con saltos ya escritos no los duplica', () => {
    expect(separador('uno\n\n', 5, 5).texto).toBe('uno\n\n***\n\n')
  })

  it('en un texto vacío', () => {
    expect(separador('', 0, 0).texto).toBe('***\n\n')
  })

  it('devuelve el cursor justo después del separador y sus líneas en blanco', () => {
    for (const [t, i] of [['uno dos', 3], ['texto', 0], ['uno', 3]]) {
      const r = separador(t, i, i)
      expect(r.ini).toBe(r.fin)
      expect(r.texto.slice(0, r.ini).endsWith('***\n\n')).toBe(true)
    }
  })

  it('no borra texto: todo lo escrito sigue ahí', () => {
    expect(separador('uno dos', 3, 3).texto.replace(/[\s*]/g, '')).toBe('unodos')
  })
})
