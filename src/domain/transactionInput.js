import { TRANSACTION_TYPES, isTransactionType } from './transactionTypes.js'

/** Valida e normaliza os campos editáveis de um lançamento. Lança Error com mensagem para a tela. */
export function normalizeTransactionInput({ type, amountCents, description, occurredAt, deductFromSalary }) {
  if (!isTransactionType(type)) throw new Error(`Tipo de Pix inválido: ${type}`)
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error('O valor precisa ser maior que zero')
  }
  const date = new Date(occurredAt)
  if (Number.isNaN(date.getTime())) throw new Error('Data inválida')

  return {
    type,
    amountCents,
    description: String(description ?? '').trim(),
    occurredAt: date.toISOString(),
    deductFromSalary: type === TRANSACTION_TYPES.BUSINESS_EXPENSE && Boolean(deductFromSalary),
  }
}
