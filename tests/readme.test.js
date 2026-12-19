import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const rutasQueNombra = [
  'netlify/functions',
  'netlify/lib',
  'src/panel',
  'src/estadisticas',
  'src/pages/Portada.jsx',
  'src/pages/Entrega.jsx',
  'src/pages/PaginaCapitulo.jsx',
  'scripts/crear-indices.mjs',
  'scripts/migrar-a-base.mjs',
  'scripts/crear-cuenta.mjs',
  'docs/guia-abril.md',
  'docs/arquitectura.md',
  'docs/backend.md',
  'public/_redirects',
  'src/data/textos.js',
  'src/data/entregas.js',
  'src/legacy',
  'contenido',
]

describe.each(['README.md', 'README.es.md'])('%s', (archivo) => {
  it('existe', () => {
    expect(existsSync(archivo)).toBe(true)
  })

  const texto = existsSync(archivo) ? readFileSync(archivo, 'utf8') : ''

  it('menciona src/legacy/ y la redirección de /capitulo/ a la portada', () => {
    expect(texto).toContain('src/legacy/')
    expect(texto).toContain('/capitulo/')
    expect(texto).toContain('<Navigate to="/" replace />')
  })

  it('todos los links relativos apuntan a archivos que existen', () => {
    const links = [...texto.matchAll(/\]\(([^)#\s]+)\)/g)]
      .map((m) => m[1])
      .filter((l) => !/^[a-z]+:/i.test(l))
    expect(links.length).toBeGreaterThan(0)
    for (const l of links) expect(existsSync(l), l).toBe(true)
  })

  it.each(rutasQueNombra)('la ruta %s que nombra existe', (ruta) => {
    expect(existsSync(ruta)).toBe(true)
  })

  it('menciona la guía, GoatCounter y sin Google Analytics, y el stack real', () => {
    expect(texto).toContain('docs/guia-abril.md')
    expect(texto).toContain('GoatCounter')
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
    const deps = { ...pkg.dependencies, ...pkg.devDependencies }
    for (const d of ['mongodb', 'bcryptjs', 'mongodb-memory-server', 'react-markdown', 'vitest']) {
      expect(deps[d], d).toBeDefined()
    }
  })

  it('los comandos coinciden con package.json', () => {
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'))
    for (const c of ['dev', 'build', 'test', 'lint']) {
      expect(texto).toContain(`npm ${c === 'test' ? '' : 'run '}${c}`)
      expect(scripts[c]).toBeDefined()
    }
    expect(scripts.build).toBe('vite build')
  })

  it('no contiene "sorteo", secretos ni URIs de conexión', () => {
    expect(texto.toLowerCase()).not.toContain('sorteo')
    expect(texto).not.toMatch(/mongodb(\+srv)?:\/\//i)
    expect(texto).not.toMatch(/(password|contrase[ñn]a)\s*[=:]\s*\S+/i)
  })
})

describe('index.html y vite.config.js', () => {
  it('index.html usa GoatCounter y no Google Analytics', () => {
    const html = readFileSync('index.html', 'utf8')
    expect(html).toContain('goatcounter')
    expect(html).not.toMatch(/googletagmanager|google-analytics|gtag\(/i)
  })

  it('vite.config.js tiene el proxy de /api', () => {
    expect(readFileSync('vite.config.js', 'utf8')).toMatch(/proxy[\s\S]*'\/api'/)
  })
})
