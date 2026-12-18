// El panel de Abril se descarga aparte: el bundle del lector no lleva sus textos.
import { execSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const raiz = join(import.meta.dirname, '..')
let salida
let js = []

beforeAll(() => {
  salida = mkdtempSync(join(tmpdir(), 'acantilado-build-panel-'))
  execSync(`npx vite build --outDir "${salida}" --emptyOutDir`, { cwd: raiz, stdio: 'pipe' })
  const dir = join(salida, 'assets')
  js = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => ({ f, t: readFileSync(join(dir, f), 'utf8') }))
}, 180_000)

afterAll(() => {
  if (salida) rmSync(salida, { recursive: true, force: true })
})

describe('build del panel', () => {
  it('los textos del panel están en un chunk aparte', () => {
    expect(js.filter((x) => x.t.includes('Entrar al panel'))).toHaveLength(1)
  })

  it('el bundle que carga index.html no incluye textos del panel', () => {
    const html = readFileSync(join(salida, 'index.html'), 'utf8')
    const cargados = [...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map((m) => m[1])
    expect(cargados.length).toBeGreaterThan(0)
    for (const f of cargados) {
      const t = js.find((x) => x.f === f)?.t ?? ''
      expect(t, f).not.toContain('Entrar al panel')
      expect(t, f).not.toContain('Cambiar la contraseña')
      expect(t, f).not.toContain('Panel · Acantilado')
    }
  })

  it('el chunk del panel no está entre los que carga index.html', () => {
    const html = readFileSync(join(salida, 'index.html'), 'utf8')
    const chunk = js.find((x) => x.t.includes('Entrar al panel')).f
    expect(html.includes(chunk)).toBe(false)
  })
})
