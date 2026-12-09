import { openAppDb } from './db.js'
import { createLocalTransactionsStore } from './localTransactionsStore.js'
import { createSyncEngine } from './syncEngine.js'

/** Adaptador remoto (Supabase). Enquanto for null, o app funciona só com o IndexedDB. */
const remote = null

export const transactionsStore = createLocalTransactionsStore(openAppDb())
export const syncEngine = createSyncEngine({ store: transactionsStore, remote })
