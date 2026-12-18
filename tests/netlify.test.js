import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const BADGE =
  '[![Netlify Status](https://api.netlify.com/api/v1/badges/313a3a11-dd24-46c5-90f7-61eb348f9544/deploy-status)](https://app.netlify.com/projects/acantilado/deploys)'

const limpiar = (t) =>
  t
    .split(/\r?\n/)
    .map((l) => l.trim().split(/\s+/).join(' '))
    .filter(Boolean)

describe('netlify.toml', () => {
  const texto = existsSync('netlify.toml') ? readFileSync('netlify.toml', 'utf8') : ''

  it('existe', () => {
    expect(existsSync('netlify.toml')).toBe(true)
  })

  it('[build] con command y publish', () => {
    const m = texto.match(/\[build\]([\s\S]*?)(?=\n\s*\[|$)/)
    expect(m).not.toBeNull()
    expect(m[1]).toMatch(/command\s*=\s*"npm run build"/)
    expect(m[1]).toMatch(/publish\s*=\s*"dist"/)
  })

  it('[build.environment] con NODE_VERSION = "24"', () => {
    const m = texto.match(/\[build\.environment\]([\s\S]*?)(?=\n\s*\[|$)/)
    expect(m).not.toBeNull()
    expect(m[1]).toMatch(/NODE_VERSION\s*=\s*"24"/)
  })

  it('[build.environment] con MONGOMS_DISABLE_POSTINSTALL = "1"', () => {
    const m = texto.match(/\[build\.environment\]([\s\S]*?)(?=\n\s*\[|$)/)
    expect(m).not.toBeNull()
    expect(m[1]).toMatch(/^\s*MONGOMS_DISABLE_POSTINSTALL\s*=\s*"1"\s*$/m)
  })

  it('[functions] con directory = "netlify/functions"', () => {
    const m = texto.match(/\[functions\]([\s\S]*?)(?=\n\s*\[|$)/)
    expect(m).not.toBeNull()
    expect(m[1]).toMatch(/directory\s*=\s*"netlify\/functions"/)
  })

  it('no tiene redirecciones', () => {
    expect(texto).not.toMatch(/\[\[\s*redirects\s*\]\]/)
  })
})

describe('package.json del backend', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  it('mongodb y bcryptjs en dependencies', () => {
    expect(pkg.dependencies).toHaveProperty('mongodb')
    expect(pkg.dependencies).toHaveProperty('bcryptjs')
  })
  it('mongodb-memory-server en devDependencies', () => {
    expect(pkg.devDependencies).toHaveProperty('mongodb-memory-server')
    expect(pkg.dependencies).not.toHaveProperty('mongodb-memory-server')
  })
})

describe('_redirects sigue igual', () => {
  const reglas = ['/capitulo/* / 302', '/* /index.html 200']
  it('public/_redirects', () => {
    expect(limpiar(readFileSync('public/_redirects', 'utf8'))).toEqual(reglas)
  })
  it.skipIf(!existsSync('dist/_redirects'))('dist/_redirects', () => {
    expect(limpiar(readFileSync('dist/_redirects', 'utf8'))).toEqual(reglas)
  })
})

describe.each(['README.md', 'README.es.md'])('%s', (archivo) => {
  it('empieza con el badge de Netlify en la primera línea', () => {
    const primera = readFileSync(archivo, 'utf8').split(/\r?\n/)[0]
    expect(primera.trim()).toBe(BADGE)
  })
})
