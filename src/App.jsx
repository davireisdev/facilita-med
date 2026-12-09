import { useMemo, useState } from 'react'
import { FILTER_ALL, FilterTabs } from './components/FilterTabs.jsx'
import { MonthSelector } from './components/MonthSelector.jsx'
import { SyncBadge } from './components/SyncBadge.jsx'
import { SummaryCards } from './components/SummaryCards.jsx'
import { TransactionList } from './components/TransactionList.jsx'
import { computeSummary, filterByMonth, sortByOccurredAtDesc, toMonthKey } from './domain/summary.js'
import { useTransactions } from './hooks/useTransactions.js'

export default function App() {
  const { transactions, isLoading, error, sync } = useTransactions()
  const [monthKey, setMonthKey] = useState(() => toMonthKey(new Date()))
  const [filter, setFilter] = useState(FILTER_ALL)

  const monthTransactions = useMemo(
    () => sortByOccurredAtDesc(filterByMonth(transactions, monthKey)),
    [transactions, monthKey],
  )
  const summary = useMemo(() => computeSummary(monthTransactions), [monthTransactions])
  const visible = useMemo(
    () => (filter === FILTER_ALL ? monthTransactions : monthTransactions.filter((t) => t.type === filter)),
    [monthTransactions, filter],
  )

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
          <h2 className="text-base font-semibold">Extrato</h2>
          <FilterTabs value={filter} onChange={setFilter} />
          {error ? (
            <p className="rounded-xl bg-white p-4 text-sm text-expense">Não foi possível carregar os lançamentos.</p>
          ) : isLoading ? (
            <p className="p-4 text-sm text-slate-500">Carregando…</p>
          ) : (
            <TransactionList transactions={visible} />
          )}
        </section>
      </main>
    </div>
  )
}
