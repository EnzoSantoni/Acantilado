import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const raiz = resolve(import.meta.dirname, '..')
const leer = (ruta) => readFileSync(resolve(raiz, ruta), 'utf8')

const html = leer('index.html')
const css = leer('src/index.css')

const TITULO = 'Acantilado — novela por entregas'
const DESCRIPCION = 'Una novela que se publica por entregas, mientras se escribe.'

describe('index.html', () => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const meta = (attr, nombre) =>
    doc.querySelector(`meta[${attr}="${nombre}"]`)?.getAttribute('content')

  it('tiene el título exacto', () => {
    expect(doc.title).toBe(TITULO)
  })

  it('tiene la descripción exacta', () => {
    expect(meta('name', 'description')).toBe(DESCRIPCION)
  })

  it('tiene Open Graph con título y descripción', () => {
    expect(meta('property', 'og:title')).toBe(TITULO)
    expect(meta('property', 'og:description')).toBe(DESCRIPCION)
  })

  it('carga EB Garamond con display=swap, pesos 400/500/600 y cursiva 400', () => {
    const link = [...doc.querySelectorAll('link[rel="stylesheet"]')].find((l) =>
      l.href.includes('fonts.googleapis.com'),
    )
    expect(link).toBeTruthy()
    const href = link.getAttribute('href')
    expect(href).toContain('EB+Garamond')
    expect(href).toContain('display=swap')
    expect(href).toMatch(/0,400/)
    expect(href).toMatch(/0,500/)
    expect(href).toMatch(/0,600/)
    expect(href).toMatch(/1,400/)
  })

  it('<html> tiene lang="es" y no tiene las clases viejas', () => {
    expect(doc.documentElement.getAttribute('lang')).toBe('es')
    expect(html).not.toContain('scroll-smooth')
    expect(html).not.toContain('scroll-pt-header')
    expect(doc.documentElement.classList.length).toBe(0)
  })

  it('conserva el formulario carta de Netlify', () => {
    const form = doc.querySelector('form[name="carta"]')
    expect(form).toBeTruthy()
    expect(form.hasAttribute('netlify')).toBe(true)
    expect(form.getAttribute('netlify-honeypot')).toBe('bot-field')
    expect(form.hasAttribute('hidden')).toBe(true)
    for (const n of ['bot-field', 'reader-name', 'reader-message', 'chapter-feedback']) {
      expect(form.querySelector(`[name="${n}"]`)).toBeTruthy()
    }
  })

  it('conserva Google Analytics, GoatCounter y el favicon', () => {
    expect(html).toContain('https://www.googletagmanager.com/gtag/js?id=G-87SXZX9H1M')
    expect(html).toContain("gtag('config', 'G-87SXZX9H1M')")
    const gc = doc.querySelector('script[data-goatcounter]')
    expect(gc.getAttribute('data-goatcounter')).toBe('https://acantilado.goatcounter.com/count')
    expect(gc.getAttribute('src')).toBe('//gc.zgo.at/count.js')
    const icon = doc.querySelector('link[rel="icon"]')
    expect(icon.getAttribute('href')).toBe('/src/assets/img/favicon.png')
  })

  it('conserva el root y main.jsx', () => {
    expect(doc.querySelector('#root')).toBeTruthy()
    expect(doc.querySelector('script[type="module"]').getAttribute('src')).toBe('/src/main.jsx')
  })
})

describe('src/index.css @theme', () => {
  const tema = css.match(/@theme\s*\{([^}]*)\}/)?.[1] ?? ''
  const token = (nombre) =>
    tema.match(new RegExp(`--${nombre}:\\s*([^;]+);`))?.[1].trim()

  it('importa tailwindcss y define @theme', () => {
    expect(css).toContain('@import "tailwindcss"')
    expect(tema).not.toBe('')
  })

  it.each([
    ['fondo', '#F7F4EC'],
    ['texto', '#1A1714'],
    ['lectura', '#231E1A'],
    ['parrafo', '#2B2520'],
    ['autora', '#4A423B'],
    ['secundario', '#6B625A'],
    ['filete', '#CFC6B6'],
    ['acento', '#8A4F14'],
    ['caja', '#EFE9DB'],
    ['acento-hover', '#5E350C'],
  ])('color %s = %s', (nombre, hex) => {
    expect(token(`color-${nombre}`)?.toUpperCase()).toBe(hex)
  })

  it('la fuente es EB Garamond con respaldo Georgia, serif', () => {
    expect(token('font-serif')).toBe('"EB Garamond", Georgia, serif')
    expect(token('font-sans')).toBe('"EB Garamond", Georgia, serif')
  })

  it('tiene foco visible', () => {
    expect(css).toContain(':focus-visible')
  })
})
