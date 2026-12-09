import 'fake-indexeddb/auto'
import { openAppDb } from '../services/db.js'
import { createLocalTransactionsStore } from '../services/localTransactionsStore.js'

let counter = 0

export function makeStore() {
  return createLocalTransactionsStore(openAppDb(`test-${Date.now()}-${++counter}`))
}

export const validInput = Object.freeze({
  type: 'business_expense',
  amountCents: 4500,
  description: '  Compra de MDF  ',
  occurredAt: '2026-12-08T15:30:00.000Z',
  deductFromSalary: true,
})
