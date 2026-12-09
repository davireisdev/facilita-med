/** Nome padrão do negócio. Cada usuário troca o dele nas configurações (Marcenaria, Borracharia…). */
export const DEFAULT_BUSINESS_NAME = 'Marcenaria'

export const TRANSACTION_TYPES = Object.freeze({
  SALARY_IN: 'salary_in',
  SALARY_OUT: 'salary_out',
  BUSINESS_EXPENSE: 'business_expense',
})

/** Textos de cada tipo. O 3º tipo usa o nome do negócio escolhido pelo usuário. */
export function getTypeMeta(type, businessName = DEFAULT_BUSINESS_NAME) {
  switch (type) {
    case TRANSACTION_TYPES.SALARY_IN:
      return { label: 'Meu Salário', shortLabel: 'Salário', tone: 'salary' }
    case TRANSACTION_TYPES.SALARY_OUT:
      return { label: 'Saída do Meu Salário', shortLabel: 'Saídas Salário', tone: 'expense' }
    case TRANSACTION_TYPES.BUSINESS_EXPENSE:
      return { label: `Gasto ${businessName}`, shortLabel: businessName, tone: 'business' }
    default:
      throw new Error(`Tipo de Pix inválido: ${type}`)
  }
}

export const DEDUCT_FROM_SALARY_LABEL = 'Descontar este valor do meu salário pessoal'

export function isTransactionType(value) {
  return Object.values(TRANSACTION_TYPES).includes(value)
}
