const PERIODIC_SYNC_MS = 60_000

/**
 * Sincroniza o IndexedDB local com um servidor remoto: envia a outbox e depois baixa
 * o que mudou desde o último cursor.
 *
 * Contrato do `remote` (o adaptador do Supabase implementa):
 * - push(records): grava os registros (upsert por id). Pode ser chamado de novo com os mesmos dados.
 * - pull(cursor): devolve { records, cursor } com o que mudou no servidor depois de `cursor`
 *   (null = tudo). O cursor é opaco para o app e deve vir de um relógio do servidor.
 *
 * - isReady() (opcional): false enquanto não há usuário logado; o envio espera.
 * - pushSettings / pullSettings (opcionais): configurações do usuário, junto com `settings`.
 *
 * Sem `remote`, os dados ficam só no aparelho e a outbox acumula até existir um.
 */
export function createSyncEngine({ store, remote, settings = null, isOnline = () => globalThis.navigator?.onLine !== false }) {
  const listeners = new Set()
  let state = { isSyncing: false, lastSyncedAt: null, lastError: null }
  let running = null
  let rerun = false

  function setState(patch) {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener(state))
  }

  async function runOnce() {
    const pending = await store.getPendingTransactions()
    if (pending.length > 0) {
      await remote.push(pending)
      await store.markPushed(pending)
    }

    const cursor = await store.getSyncCursor()
    const { records, cursor: nextCursor } = await remote.pull(cursor)
    if (records.length > 0) await store.applyRemote(records)
    if (nextCursor !== cursor) await store.setSyncCursor(nextCursor)

    if (settings && remote.pushSettings) {
      const pendingSettings = settings.getPending()
      if (pendingSettings) {
        await remote.pushSettings(pendingSettings)
        settings.markPushed(pendingSettings)
      }
      settings.applyRemote(await remote.pullSettings())
    }
  }

  async function loop() {
    setState({ isSyncing: true })
    try {
      do {
        rerun = false
        await runOnce()
      } while (rerun)
      setState({ isSyncing: false, lastSyncedAt: new Date().toISOString(), lastError: null })
    } catch (error) {
      console.warn('[sync] falha ao sincronizar', { message: error.message })
      setState({ isSyncing: false, lastError: error.message })
    } finally {
      running = null
    }
  }

  function sync() {
    if (!remote || !isOnline() || remote.isReady?.() === false) return Promise.resolve()
    if (running) {
      rerun = true
      return running
    }
    running = loop()
    return running
  }

  /** Liga os gatilhos: voltar a internet, voltar ao app, alteração local e um ciclo periódico. */
  function start() {
    if (!remote) return () => {}

    const onVisible = () => {
      if (document.visibilityState === 'visible') sync()
    }
    const onLocal = ({ source }) => {
      if (source === 'local') sync()
    }
    const unsubscribeStore = store.subscribe(onLocal)
    const unsubscribeSettings = settings?.subscribe(onLocal) ?? (() => {})
    window.addEventListener('online', sync)
    document.addEventListener('visibilitychange', onVisible)
    const interval = setInterval(sync, PERIODIC_SYNC_MS)
    sync()

    return () => {
      unsubscribeStore()
      unsubscribeSettings()
      window.removeEventListener('online', sync)
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(interval)
    }
  }

  return {
    hasRemote: Boolean(remote),
    sync,
    start,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
