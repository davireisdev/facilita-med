import { Download, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { FILTER_ALL, FilterTabs } from './components/FilterTabs.jsx'
import { MonthSelector } from './components/MonthSelector.jsx'
import { SyncBadge } from './components/SyncBadge.jsx'
import { SummaryCards } from './components/SummaryCards.jsx'
import { TransactionList } from './components/TransactionList.jsx'
import { TransactionSheet } from './components/TransactionSheet.jsx'
import { CSV_MIME_TYPE, buildTransactionsCsv, buildTransactionsCsvFileName } from './domain/csv.js'
import { computeSummary, filterByMonth, sortByOccurredAtDesc, toMonthKey } from './domain/summary.js'
import { useTransactions } from './hooks/useTransactions.js'
import { downloadTextFile } from './lib/download.js'

/** `store` e `syncEngine` são opcionais: sem eles, valem os do app (services/index.js). */
export default function App({ store, syncEngine } = {}) {
  const { transactions, isLoading, error, sync, addTransaction, updateTransaction, deleteTransaction } =
    useTransactions({ store, syncEngine })
  const [monthKey, setMonthKey] = useState(() => toMonthKey(new Date()))
  const [filter, setFilter] = useState(FILTER_ALL)
  // null = gaveta fechada; { transaction: null } = novo Pix; { transaction } = edição
  const [sheet, setSheet] = useState(null)

  const monthTransactions = useMemo(
    () => sortByOccurredAtDesc(filterByMonth(transactions, monthKey)),
    [transactions, monthKey],
  )
  const summary = useMemo(() => computeSummary(monthTransactions), [monthTransactions])
  const visible = useMemo(
    () => (filter === FILTER_ALL ? monthTransactions : monthTransactions.filter((t) => t.type === filter)),
    [monthTransactions, filter],
  )

  function exportCsv() {
    const fileName = buildTransactionsCsvFileName(monthKey, filter === FILTER_ALL ? null : filter)
    downloadTextFile(fileName, buildTransactionsCsv(visible), CSV_MIME_TYPE)
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <header className="bg-slate-900 px-4 pb-16 pt-[max(1rem,env(safe-area-inset-top))] text-white">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h1 className="text-lg font-semibold">Controle de Pix</h1>
          <SyncBadge sync={sync} />
        </div>
        <MonthSelector value={monthKey} onChange={setMonthKey} />
      </header>

      <main className="-mt-12 space-y-6 px-4">
        <SummaryCards summary={summary} />

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Extrato</h2>
            <button
              type="button"
              onClick={exportCsv}
              disabled={visible.length === 0}
              aria-label="Exportar extrato em CSV"
              title="Exportar extrato em CSV"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition active:scale-95 disabled:opacity-40"
            >
              <Download className="size-4" />
              CSV
            </button>
          </div>
          <FilterTabs value={filter} onChange={setFilter} />
          {error ? (
            <p className="rounded-xl bg-white p-4 text-sm text-expense">Não foi possível carregar os lançamentos.</p>
          ) : isLoading ? (
            <p className="p-4 text-sm text-slate-500">Carregando…</p>
          ) : (
            <TransactionList transactions={visible} onSelect={(transaction) => setSheet({ transaction })} />
          )}
        </section>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setSheet({ transaction: null })}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-slate-900/30 transition active:scale-95"
        >
          <Plus className="size-5" />
          Novo Pix
        </button>
      </div>

      {sheet && (
        <TransactionSheet
          key={sheet.transaction?.id ?? 'new'}
          transaction={sheet.transaction}
          onClose={() => setSheet(null)}
          onAdd={addTransaction}
          onUpdate={updateTransaction}
          onDelete={deleteTransaction}
        />
      )}
    </div>
  )
}
