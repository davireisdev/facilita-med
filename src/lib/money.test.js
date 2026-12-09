import { describe, expect, it } from 'vitest'
import { formatBRL, parseBRLInput } from './money.js'

describe('formatBRL', () => {
  it('formata centavos em reais', () => {
    expect(formatBRL(123456)).toBe('R$ 1.234,56')
    expect(formatBRL(0)).toBe('R$ 0,00')
    expect(formatBRL(-150)).toBe('-R$ 1,50')
  })
})

describe('parseBRLInput', () => {
  it('lê só os dígitos como centavos', () => {
    expect(parseBRLInput('R$ 1.234,56')).toBe(123456)
    expect(parseBRLInput('5')).toBe(5)
  })

  it('vazio vira zero', () => {
    expect(parseBRLInput('')).toBe(0)
    expect(parseBRLInput(undefined)).toBe(0)
    expect(parseBRLInput('R$ ')).toBe(0)
  })
})
