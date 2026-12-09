import { describe, expect, it } from 'vitest'
import { formatBRL, formatBRLInput, parseBRLInput } from './money.js'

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

describe('formatBRLInput', () => {
  it('vazio, sem dígitos ou só zeros devolve vazio', () => {
    expect(formatBRLInput('')).toBe('')
    expect(formatBRLInput(undefined)).toBe('')
    expect(formatBRLInput('R$ ')).toBe('')
    expect(formatBRLInput('R$ 0,0')).toBe('')
  })

  it('os dígitos entram pela direita como centavos', () => {
    expect(formatBRLInput('1')).toBe('R$\u00a00,01')
    expect(formatBRLInput('12')).toBe('R$\u00a00,12')
    expect(formatBRLInput('1234')).toBe('R$\u00a012,34')
  })

  it('acrescenta um dígito ao valor já formatado', () => {
    expect(formatBRLInput('R$\u00a00,015')).toBe('R$\u00a00,15')
    expect(formatBRLInput('R$\u00a012,345')).toBe('R$\u00a0123,45')
  })

  it('apagar o último dígito desloca para a direita', () => {
    expect(formatBRLInput('R$\u00a012,3')).toBe('R$\u00a01,23')
  })

  it('separa o milhar', () => {
    expect(formatBRLInput('123456')).toBe('R$\u00a01.234,56')
    expect(formatBRLInput('12345678')).toBe('R$\u00a0123.456,78')
  })

  it('ao colar texto com letras, fica só com os dígitos', () => {
    expect(formatBRLInput('abc 12x3,4 reais')).toBe('R$\u00a012,34')
  })

  it('ignora dígitos além do limite', () => {
    expect(formatBRLInput('99999999999')).toBe('R$\u00a0999.999.999,99')
    expect(formatBRLInput('999999999991')).toBe('R$\u00a0999.999.999,99')
  })
})
