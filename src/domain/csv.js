import { formatDateTimeBR } from '../lib/dateTime.js'
import { sortByOccurredAtDesc } from './summary.js'
import { TRANSACTION_TYPES, getTypeMeta } from './transactionTypes.js'

export const CSV_MIME_TYPE = 'text/csv;charset=utf-8'

const BOM = '\uFEFF'
const SEPARATOR = ';'
const LINE_BREAK = '\r\n'
const HEADER = ['Data', 'Tipo', 'Descrição', 'Valor', 'Descontado do salário']

function escapeField(value) {
  const text = String(value)
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** Entrada positiva; saída e gasto do negócio negativos. Vírgula decimal, sem milhar: "-1234,56". */
function formatSignedAmount(type, amountCents) {
  const sign = type === TRANSACTION_TYPES.SALARY_IN ? '' : '-'
  return `${sign}${Math.trunc(amountCents / 100)},${String(amountCents % 100).padStart(2, '0')}`
}

function formatDeducted(transaction) {
  if (transaction.type !== TRANSACTION_TYPES.BUSINESS_EXPENSE) return ''
  return transaction.deductFromSalary ? 'Sim' : 'Não'
}

/**
 * CSV do extrato para Excel em pt-BR: BOM UTF-8, ";" como separador, "\r\n" entre linhas
 * e lançamentos do mais recente para o mais antigo.
 */
export function buildTransactionsCsv(transactions, businessName) {
  const rows = sortByOccurredAtDesc(transactions).map((t) => [
    formatDateTimeBR(new Date(t.occurredAt)),
    getTypeMeta(t.type, businessName).label,
    t.description ?? '',
    formatSignedAmount(t.type, t.amountCents),
    formatDeducted(t),
  ])
  const lines = [HEADER, ...rows].map((row) => row.map(escapeField).join(SEPARATOR))
  return BOM + lines.join(LINE_BREAK) + LINE_BREAK
}

function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** "extrato-2026-12.csv", ou "extrato-2026-12-marcenaria.csv" quando o extrato está filtrado por tipo. */
export function buildTransactionsCsvFileName(monthKey, type = null, businessName) {
  const suffix = type ? `-${slugify(getTypeMeta(type, businessName).shortLabel)}` : ''
  return `extrato-${monthKey}${suffix}.csv`
}
