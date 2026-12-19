// El texto de los capítulos vive en la base y llega por la API: el build no lo puede incluir.
import { execSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const raiz = join(import.meta.dirname, '..')
let salida
let archivos = []

function listar(dir, acumulado = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) listar(p, acumulado)
    else acumulado.push(p)
  }
  return acumulado
}

// Un build aparte, en una carpeta temporal: no toca dist/.
beforeAll(() => {
  salida = mkdtempSync(join(tmpdir(), 'acantilado-build-'))
  execSync(`npx vite build --outDir "${salida}" --emptyOutDir`, { cwd: raiz, stdio: 'pipe' })
  archivos = listar(salida).filter((f) => /\.(js|html|css|json|txt)$/.test(f))
}, 180_000)

afterAll(() => {
  if (salida) rmSync(salida, { recursive: true, force: true })
})

// Líneas de prosa llanas (sin marcas de Markdown ni comillas/barras que el empaquetado escape).
function frases(n) {
  const md = readFileSync(join(raiz, 'contenido', 'entrega-1', `capitulo-${n}.md`), 'utf8').replace(/\r\n?/g, '\n')
  const lineas = md
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 60 && !/[*_`<>#[\]"'\\&]/.test(l))
  expect(lineas.length).toBeGreaterThan(2)
  return [lineas[0], lineas[Math.floor(lineas.length / 2)], lineas.at(-1)].map((l) => l.slice(0, 50))
}

const todo = () => archivos.map((f) => readFileSync(f, 'utf8')).join('\n')

describe('el build (vite build)', () => {
  it('genera la app', () => {
    expect(archivos.some((f) => f.endsWith('index.html'))).toBe(true)
    expect(archivos.some((f) => f.endsWith('.js'))).toBe(true)
  })

  it('control: encuentra en el build un texto fijo del sitio (si no, la búsqueda no serviría)', () => {
    const t = todo()
    expect(t).toContain('Cómo enterarte de la próxima')
    expect(t).toContain('Probar de nuevo')
  })

  it.each([1, 2, 3])('no incluye frases del capítulo %i', (n) => {
    const t = todo()
    for (const frase of frases(n)) {
      expect(t.includes(frase), `capítulo ${n}: "${frase}"`).toBe(false)
    }
  })

  it('no incluye los .md ni el texto de los capítulos como archivos', () => {
    expect(archivos.filter((f) => /capitulo-\d/.test(f))).toEqual([])
    expect(archivos.filter((f) => f.endsWith('.md'))).toEqual([])
  })
})
