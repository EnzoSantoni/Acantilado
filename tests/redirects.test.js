import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const limpiar = (t) =>
  t
    .split(/\r?\n/)
    .map((l) => l.trim().split(/\s+/).join(' '))
    .filter(Boolean)

describe('_redirects', () => {
  it('public/_redirects es exacto a la spec (QR antes que SPA, 302)', () => {
    const lineas = limpiar(readFileSync('public/_redirects', 'utf8'))
    expect(lineas).toEqual(['/capitulo/* / 302', '/* /index.html 200'])
  })

  it.skipIf(!existsSync('dist/_redirects'))(
    'dist/_redirects tiene la regla de los QR antes que la de la SPA',
    () => {
      const lineas = limpiar(readFileSync('dist/_redirects', 'utf8'))
      const qr = lineas.indexOf('/capitulo/* / 302')
      const spa = lineas.indexOf('/* /index.html 200')
      expect(qr).toBeGreaterThanOrEqual(0)
      expect(spa).toBeGreaterThan(qr)
    },
  )
})
