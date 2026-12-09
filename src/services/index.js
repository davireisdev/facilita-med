import { openAppDb } from './db.js'
import { createLocalTransactionsStore } from './localTransactionsStore.js'
import { createSettingsStore } from './settingsStore.js'
import { supabase } from './supabaseClient.js'
import { createSupabaseRemote } from './supabaseRemote.js'
import { createSyncEngine } from './syncEngine.js'

/** Adaptador remoto (Supabase). Fica null sem o .env.local: o app funciona só com o IndexedDB. */
const remote = supabase ? createSupabaseRemote(supabase) : null

export { supabase }
export const transactionsStore = createLocalTransactionsStore(openAppDb())
export const settingsStore = createSettingsStore()
export const syncEngine = createSyncEngine({ store: transactionsStore, remote, settings: settingsStore })
