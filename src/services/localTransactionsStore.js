import { normalizeTransactionInput } from '../domain/transactionInput.js'
import { STORES } from './db.js'

const { TRANSACTIONS, OUTBOX, META } = STORES
const SYNC_CURSOR_KEY = 'syncCursor'

/**
 * Fonte de verdade da tela: tudo é lido e gravado no IndexedDB, com ou sem internet.
 * Cada gravação local também marca o id na outbox, que o syncEngine envia depois.
 *
 * Lançamento:
 * { id, type, amountCents, description, occurredAt, deductFromSalary, createdAt, updatedAt, deletedAt }
 * Exclusão é lógica (deletedAt) para que ela também chegue aos outros aparelhos.
 */
export function createLocalTransactionsStore(dbPromise) {
  const listeners = new Set()
  const notify = (source) => listeners.forEach((listener) => listener({ source }))

  async function writeLocalChange(record) {
    const db = await dbPromise
    const tx = db.transaction([TRANSACTIONS, OUTBOX], 'readwrite')
    tx.objectStore(TRANSACTIONS).put(record)
    tx.objectStore(OUTBOX).put({ id: record.id, updatedAt: record.updatedAt })
    await tx.done
    notify('local')
    return record
  }

  async function getActive(id) {
    const db = await dbPromise
    const record = await db.get(TRANSACTIONS, id)
    if (!record || record.deletedAt) throw new Error(`Lançamento ${id} não encontrado`)
    return record
  }

  return {
    /** listener({ source }): 'local' para alteração feita no app, 'sync' para a vinda da sincronização. */
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    async getTransactions() {
      const db = await dbPromise
      return (await db.getAll(TRANSACTIONS)).filter((t) => !t.deletedAt)
    },

    async addTransaction(input) {
      const now = new Date().toISOString()
      return writeLocalChange({
        id: crypto.randomUUID(),
        ...normalizeTransactionInput(input),
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      })
    },

    async updateTransaction(id, input) {
      const current = await getActive(id)
      return writeLocalChange({
        ...current,
        ...normalizeTransactionInput({ ...current, ...input }),
        updatedAt: new Date().toISOString(),
      })
    },

    async deleteTransaction(id) {
      const current = await getActive(id)
      const now = new Date().toISOString()
      await writeLocalChange({ ...current, deletedAt: now, updatedAt: now })
    },

    async countPending() {
      const db = await dbPromise
      return db.count(OUTBOX)
    },

    /** Registros com alteração local ainda não enviada. */
    async getPendingTransactions() {
      const db = await dbPromise
      const tx = db.transaction([TRANSACTIONS, OUTBOX])
      const entries = await tx.objectStore(OUTBOX).getAll()
      const records = await Promise.all(entries.map((e) => tx.objectStore(TRANSACTIONS).get(e.id)))
      await tx.done
      return records.filter(Boolean)
    },

    /**
     * Tira da outbox o que foi enviado. Se o registro mudou de novo durante o envio
     * (updatedAt diferente), ele continua pendente para o próximo ciclo.
     */
    async markPushed(records) {
      const db = await dbPromise
      const tx = db.transaction(OUTBOX, 'readwrite')
      for (const record of records) {
        const entry = await tx.store.get(record.id)
        if (entry?.updatedAt === record.updatedAt) await tx.store.delete(record.id)
      }
      await tx.done
      notify('sync')
    },

    /**
     * Aplica o que veio do servidor. Conflito: vence o updatedAt mais recente; uma alteração
     * local pendente e mais nova é mantida e segue na outbox.
     */
    async applyRemote(records) {
      const db = await dbPromise
      const tx = db.transaction([TRANSACTIONS, OUTBOX], 'readwrite')
      const transactions = tx.objectStore(TRANSACTIONS)
      const outbox = tx.objectStore(OUTBOX)
      for (const remote of records) {
        const pending = await outbox.get(remote.id)
        if (pending && pending.updatedAt >= remote.updatedAt) continue
        await transactions.put(remote)
        if (pending) await outbox.delete(remote.id)
      }
      await tx.done
      notify('sync')
    },

    async getSyncCursor() {
      const db = await dbPromise
      return (await db.get(META, SYNC_CURSOR_KEY)) ?? null
    },

    /** Apaga tudo do aparelho (ao sair da conta, para o próximo usuário não ver os dados). */
    async clearAll() {
      const db = await dbPromise
      const tx = db.transaction([TRANSACTIONS, OUTBOX, META], 'readwrite')
      await Promise.all([TRANSACTIONS, OUTBOX, META].map((name) => tx.objectStore(name).clear()))
      await tx.done
      notify('sync')
    },

    async setSyncCursor(cursor) {
      const db = await dbPromise
      await db.put(META, cursor, SYNC_CURSOR_KEY)
    },
  }
}
