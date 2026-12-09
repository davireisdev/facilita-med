import { describe, expect, it } from 'vitest'
import { computeSummary, filterByMonth, sortByOccurredAtDesc, toMonthKey } from './summary.js'

const tx = (type, amountCents, extra = {}) => ({
  id: `${type}-${amountCents}`,
  type,
  amountCents,
  occurredAt: '2026-12-10T12:00:00.000Z',
  deductFromSalary: false,
  ...extra,
})

describe('computeSummary', () => {
  it('retorna zeros sem lançamentos', () => {
    expect(computeSummary([])).toEqual({
      receivedCents: 0,
      personalOutCents: 0,
      businessCents: 0,
      balanceCents: 0,
    })
  })

  it('gasto do negócio não abate do saldo pessoal', () => {
    const summary = computeSummary([
      tx('salary_in', 500000),
      tx('salary_out', 120000),
      tx('business_expense', 80000),
    ])
    expect(summary).toEqual({
      receivedCents: 500000,
      personalOutCents: 120000,
      businessCents: 80000,
      balanceCents: 380000,
    })
  })

  it('gasto do negócio descontado do salário conta nos dois totais', () => {
    const summary = computeSummary([
      tx('salary_in', 500000),
      tx('business_expense', 30000, { deductFromSalary: true }),
      tx('business_expense', 70000),
    ])
    expect(summary).toEqual({
      receivedCents: 500000,
      personalOutCents: 30000,
      businessCents: 100000,
      balanceCents: 470000,
    })
  })

  it('saldo fica negativo quando as saídas passam do recebido', () => {
    expect(computeSummary([tx('salary_in', 100), tx('salary_out', 250)]).balanceCents).toBe(-150)
  })
})

describe('filterByMonth / toMonthKey', () => {
  it('filtra pelo mês local da data do Pix', () => {
    const inMonth = tx('salary_in', 1, { occurredAt: new Date(2026, 11, 1, 0, 5).toISOString() })
    const lastDayPrev = tx('salary_in', 2, { occurredAt: new Date(2026, 10, 30, 23, 59).toISOString() })
    const nextMonth = tx('salary_in', 3, { occurredAt: new Date(2027, 0, 1, 0, 0).toISOString() })

    expect(filterByMonth([inMonth, lastDayPrev, nextMonth], '2026-12')).toEqual([inMonth])
  })

  it('formata a chave com mês em dois dígitos', () => {
    expect(toMonthKey(new Date(2026, 0, 15))).toBe('2026-01')
  })
})

describe('sortByOccurredAtDesc', () => {
  it('ordena do mais recente para o mais antigo sem mutar a entrada', () => {
    const a = tx('salary_in', 1, { occurredAt: '2026-12-01T10:00:00.000Z' })
    const b = tx('salary_in', 2, { occurredAt: '2026-12-05T10:00:00.000Z' })
    const input = [a, b]
    expect(sortByOccurredAtDesc(input)).toEqual([b, a])
    expect(input).toEqual([a, b])
  })
})
