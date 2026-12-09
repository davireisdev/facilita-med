import { TRANSACTION_TYPES } from './transactionTypes.js'

export function toMonthKey(date) {
  const d = date instanceof Date ? date : new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function filterByMonth(transactions, monthKey) {
  return transactions.filter((t) => toMonthKey(t.occurredAt) === monthKey)
}

export function sortByOccurredAtDesc(transactions) {
  return [...transactions].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
}

/**
 * Totais em centavos.
 * - receivedCents: Pix "Meu Salário"
 * - personalOutCents: "Saída do Meu Salário" + gastos do negócio com deductFromSalary
 * - businessCents: todos os gastos do negócio
 * - balanceCents: receivedCents - personalOutCents
 */
export function computeSummary(transactions) {
  let receivedCents = 0
  let personalOutCents = 0
  let businessCents = 0

  for (const t of transactions) {
    switch (t.type) {
      case TRANSACTION_TYPES.SALARY_IN:
        receivedCents += t.amountCents
        break
      case TRANSACTION_TYPES.SALARY_OUT:
        personalOutCents += t.amountCents
        break
      case TRANSACTION_TYPES.BUSINESS_EXPENSE:
        businessCents += t.amountCents
        if (t.deductFromSalary) personalOutCents += t.amountCents
        break
    }
  }

  return {
    receivedCents,
    personalOutCents,
    businessCents,
    balanceCents: receivedCents - personalOutCents,
  }
}
