import { describe, expect, it } from 'vitest'
import { formatDateTimeBR, parseDateTimeLocalValue, toDateTimeLocalValue } from './dateTime.js'

// Os testes rodam em America/Sao_Paulo (UTC−3), definido no vite.config.js.

describe('toDateTimeLocalValue', () => {
  it('usa o horário local do aparelho', () => {
    expect(toDateTimeLocalValue(new Date('2026-12-08T13:05:00.000Z'))).toBe('2026-12-08T10:05')
  })

  it('vira o dia pelo fuso local', () => {
    expect(toDateTimeLocalValue(new Date('2026-12-01T02:00:00.000Z'))).toBe('2026-11-30T23:00')
  })
})

describe('parseDateTimeLocalValue', () => {
  it('lê como horário local', () => {
    expect(parseDateTimeLocalValue('2026-12-08T10:05').toISOString()).toBe('2026-12-08T13:05:00.000Z')
  })

  it('vazio ou incompleto devolve null', () => {
    expect(parseDateTimeLocalValue('')).toBeNull()
    expect(parseDateTimeLocalValue(undefined)).toBeNull()
    expect(parseDateTimeLocalValue('2026-12-08')).toBeNull()
  })
})

describe('formatDateTimeBR', () => {
  it('formata dd/mm/aaaa hh:mm no fuso local', () => {
    expect(formatDateTimeBR(new Date('2026-01-05T03:07:00.000Z'))).toBe('05/01/2026 00:07')
  })
})
