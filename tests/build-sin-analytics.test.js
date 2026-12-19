// El index.html del build no lleva Google Analytics; sí GoatCounter y el favicon.
import { execSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const raiz = join(import.meta.dirname, '..')
let salida
let html = ''

beforeAll(() => {
  salida = mkdtempSync(join(tmpdir(), 'acantilado-analytics-'))
  execSync(`npx vite build --outDir "${salida}" --emptyOutDir`, { cwd: raiz, stdio: 'pipe' })
  html = readFileSync(join(salida, 'index.html'), 'utf8')
}, 180_000)

afterAll(() => {
  if (salida) rmSync(salida, { recursive: true, force: true })
})

describe('dist/index.html', () => {
  it.each(['googletagmanager', 'gtag', 'G-87SXZX9H1M', 'dataLayer'])('no contiene %s', (rastro) => {
    expect(html).not.toContain(rastro)
  })

  it('tiene GoatCounter con su data-goatcounter exacto', () => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const gc = doc.querySelector('script[data-goatcounter]')
    expect(gc.getAttribute('data-goatcounter')).toBe('https://acantilado.goatcounter.com/count')
  })

  it('tiene el favicon', () => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    expect(doc.querySelector('link[rel="icon"]')).toBeTruthy()
  })
})
