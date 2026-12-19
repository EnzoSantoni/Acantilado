import { describe, expect, it } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { textos as textosPanel } from '../src/panel/textos.js'
import { textos } from '../src/data/textos.js'

describe('el panel no tiene pantallas "Próximamente"', () => {
  it('no existe src/panel/Proximamente.jsx', () => {
    expect(existsSync('src/panel/Proximamente.jsx')).toBe(false)
  })

  it('nada en src/panel menciona Proximamente ni Próximamente', () => {
    for (const f of readdirSync('src/panel', { recursive: true })) {
      if (!/\.(jsx?|css)$/.test(f)) continue
      const src = readFileSync(`src/panel/${f}`, 'utf8')
      expect(src, f).not.toMatch(/proximamente|próximamente/i)
    }
  })

  it('los textos del panel no tienen la clave proximamente', () => {
    expect(JSON.stringify(textosPanel)).not.toMatch(/próximamente/i)
    expect(textosPanel).not.toHaveProperty('proximamente')
  })

  it('el texto público sigue y lo usa el índice de capítulos', () => {
    expect(textos.proximamente).toBe('Próximamente')
    expect(readFileSync('src/components/IndiceCapitulos.jsx', 'utf8')).toContain('textos.proximamente')
  })
})
