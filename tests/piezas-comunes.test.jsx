import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { aRomano } from '../src/utils/romanos'
import Versalitas from '../src/components/Versalitas'
import Filete from '../src/components/Filete'
import BotonInstagram from '../src/components/BotonInstagram'

describe('aRomano', () => {
  it.each([[1, 'I'], [2, 'II'], [3, 'III'], [4, 'IV'], [9, 'IX'], [12, 'XII']])(
    '%i -> %s',
    (n, r) => expect(aRomano(n)).toBe(r),
  )
})

describe('BotonInstagram', () => {
  it('link exacto, texto exacto y pestaña nueva', () => {
    render(<BotonInstagram />)
    const a = screen.getByRole('link', { name: '@abby.escritora_acantilado en Instagram' })
    expect(a).toHaveAttribute('href', 'https://www.instagram.com/abby.escritora_acantilado/')
    expect(a).toHaveAttribute('target', '_blank')
    expect(a.getAttribute('rel')).toContain('noopener')
  })
  it('mide al menos 44px de alto', () => {
    render(<BotonInstagram />)
    expect(screen.getByRole('link').className).toMatch(/\bmin-h-11\b/)
  })
})

describe('Versalitas', () => {
  const clases = (props) => {
    const { container } = render(<Versalitas {...props}>Hola</Versalitas>)
    return container.firstChild.className
  }
  it('13px, mayúsculas, secundario, 0.22em por defecto', () => {
    const c = clases({})
    expect(c).toContain('text-[13px]')
    expect(c).toMatch(/\buppercase\b/)
    expect(c).toContain('text-secundario')
    expect(c).toContain('tracking-[0.22em]')
  })
  it('0.2em y 0.14em con su prop', () => {
    expect(clases({ espaciado: 'medio' })).toContain('tracking-[0.2em]')
    expect(clases({ espaciado: 'corto' })).toContain('tracking-[0.14em]')
  })
})

describe('Filete', () => {
  it('línea de 1px color filete', () => {
    const { container } = render(<Filete />)
    const c = container.firstChild.className
    expect(c).toMatch(/\bh-px\b/)
    expect(c).toContain('bg-filete')
  })
})

describe('sin rounded ni shadow', () => {
  it.each(['Versalitas', 'Filete', 'BotonInstagram'])('%s', (n) => {
    const src = readFileSync(resolve(import.meta.dirname, `../src/components/${n}.jsx`), 'utf8')
    expect(src).not.toMatch(/rounded|shadow/)
  })
})
