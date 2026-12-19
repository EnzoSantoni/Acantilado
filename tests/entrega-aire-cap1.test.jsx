import { beforeEach, describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../src/App.jsx'
import { esperarCarga, instalarApi } from './ayuda/api-simulada.js'

beforeEach(() => {
  instalarApi()
})

describe('/entrega/1: aire antes del capítulo 1', () => {
  it('el contenedor del article#cap1 tiene mt-[72px] y ningún ancestro tiene mt-24', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/entrega/1']}>
        <App />
      </MemoryRouter>,
    )
    await esperarCarga()
    const cap = container.querySelector('article#cap1')
    expect(cap).not.toBeNull()
    const clases = []
    for (let el = cap.parentElement; el && el.tagName !== 'MAIN'; el = el.parentElement) {
      clases.push(...el.classList)
    }
    expect(clases).toContain('mt-[72px]')
    expect(clases).not.toContain('mt-24')
  })
})
