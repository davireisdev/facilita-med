import { openDB } from 'idb'

export const DB_NAME = 'facilita-med'
export const STORES = Object.freeze({
  TRANSACTIONS: 'transactions',
  OUTBOX: 'outbox',
  META: 'meta',
})

/**
 * IndexedDB local do app.
 * - transactions: lançamentos (inclusive os excluídos, com deletedAt), chave id
 * - outbox: ids com alteração local ainda não enviada, com o updatedAt da alteração
 * - meta: valores soltos de controle (cursor da sincronização)
 */
export function openAppDb(name = DB_NAME) {
  return openDB(name, 1, {
    upgrade(db) {
      db.createObjectStore(STORES.TRANSACTIONS, { keyPath: 'id' })
      db.createObjectStore(STORES.OUTBOX, { keyPath: 'id' })
      db.createObjectStore(STORES.META)
    },
  })
}
