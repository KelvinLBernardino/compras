import { describe, expect, it } from 'vitest'
import { normalizeName } from './text'

describe('normalizeName', () => {
  it('remove acentos, caixa e espaços extras', () => {
    expect(normalizeName('  Pão   Francês ')).toBe('pao frances')
    expect(normalizeName('AÇÚCAR')).toBe('acucar')
  })
})
