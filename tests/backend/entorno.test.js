import { describe, expect, it } from 'vitest'

describe('proyecto backend', () => {
  it('corre en Node, sin window', () => {
    expect(typeof window).toBe('undefined')
  })
})
