export const BUSINESS_NAME = 'Marcenaria'

export const TRANSACTION_TYPES = Object.freeze({
  SALARY_IN: 'salary_in',
  SALARY_OUT: 'salary_out',
  BUSINESS_EXPENSE: 'business_expense',
})

export const TRANSACTION_TYPE_META = Object.freeze({
  [TRANSACTION_TYPES.SALARY_IN]: {
    label: 'Meu Salário',
    shortLabel: 'Salário',
    tone: 'salary',
  },
  [TRANSACTION_TYPES.SALARY_OUT]: {
    label: 'Saída do Meu Salário',
    shortLabel: 'Saídas Salário',
    tone: 'expense',
  },
  [TRANSACTION_TYPES.BUSINESS_EXPENSE]: {
    label: `Gasto da ${BUSINESS_NAME}`,
    shortLabel: BUSINESS_NAME,
    tone: 'business',
  },
})

export const DEDUCT_FROM_SALARY_LABEL = 'Descontar este valor do meu salário pessoal'

export function isTransactionType(value) {
  return Object.values(TRANSACTION_TYPES).includes(value)
}
