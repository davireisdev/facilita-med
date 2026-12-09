import { ChevronLeft, ChevronRight } from 'lucide-react'

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

function shiftMonth(monthKey, delta) {
  const [year, month] = monthKey.split('-').map(Number)
  const d = new Date(year, month - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function MonthSelector({ value, onChange }) {
  const [year, month] = value.split('-').map(Number)
  const label = monthFormatter.format(new Date(year, month - 1, 1))

  return (
    <div className="flex items-center justify-between rounded-xl bg-white/10 px-1 py-1">
      <button
        type="button"
        onClick={() => onChange(shiftMonth(value, -1))}
        className="rounded-lg p-2 hover:bg-white/10"
        aria-label="Mês anterior"
      >
        <ChevronLeft className="size-5" />
      </button>
      <span className="text-sm font-medium capitalize">{label}</span>
      <button
        type="button"
        onClick={() => onChange(shiftMonth(value, 1))}
        className="rounded-lg p-2 hover:bg-white/10"
        aria-label="Próximo mês"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  )
}
