import { useCallback, useEffect, useState } from 'react'
import { syncEngine as defaultSyncEngine, transactionsStore as defaultStore } from '../services/index.js'

export function useTransactions({ store = defaultStore, syncEngine = defaultSyncEngine } = {}) {
  const [transactions, setTransactions] = useState([])
  const [pendingCount, setPendingCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [syncState, setSyncState] = useState(syncEngine.getState)

  const load = useCallback(
    () =>
      Promise.all([store.getTransactions(), store.countPending()])
        .then(([list, pending]) => {
          setTransactions(list)
          setPendingCount(pending)
          setError(null)
        })
        .catch(setError)
        .finally(() => setIsLoading(false)),
    [store],
  )

  useEffect(() => {
    load()
    return store.subscribe(load)
  }, [store, load])

  useEffect(() => {
    const unsubscribe = syncEngine.subscribe(setSyncState)
    const stop = syncEngine.start()
    return () => {
      unsubscribe()
      stop()
    }
  }, [syncEngine])

  return {
    transactions,
    isLoading,
    error,
    sync: {
      ...syncState,
      hasRemote: syncEngine.hasRemote,
      pendingCount,
      syncNow: syncEngine.sync,
    },
    getTransactions: store.getTransactions,
    addTransaction: store.addTransaction,
    updateTransaction: store.updateTransaction,
    deleteTransaction: store.deleteTransaction,
  }
}
