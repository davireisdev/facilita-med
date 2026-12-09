import { ArrowDownLeft, ArrowUpRight, Hammer } from 'lucide-react'
import { TRANSACTION_TYPES } from '../domain/transactionTypes.js'

export const TRANSACTION_ICONS = Object.freeze({
  [TRANSACTION_TYPES.SALARY_IN]: ArrowDownLeft,
  [TRANSACTION_TYPES.SALARY_OUT]: ArrowUpRight,
  [TRANSACTION_TYPES.BUSINESS_EXPENSE]: Hammer,
})
