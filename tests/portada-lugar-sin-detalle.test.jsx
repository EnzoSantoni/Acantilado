import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import Lugares from '../src/components/Lugares.jsx'

describe('Portada: lugar sin detalle', () => {
  it('muestra solo el lugar y la fecha, sin texto de detalle ni "null"', () => {
    const { container } = render(
      <Lugares
        intro="Intro"
        cierre="Cierre"
        lugares={[
          { lugar: 'Solo lugar', detalle: null, fecha: 'Nov 2026' },
          { lugar: 'Con detalle', detalle: 'El detalle', fecha: 'Dic 2026' },
        ]}
      />,
    )
    const items = within(container.querySelector('#calle')).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toBe('Solo lugarNov 2026')
    expect(items[0].textContent).not.toMatch(/null|undefined/)
    expect(items[1]).toHaveTextContent('El detalle')
    expect(screen.getByText('Solo lugar')).toBeInTheDocument()
  })
})
