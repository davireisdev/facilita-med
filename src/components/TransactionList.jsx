import { Inbox } from 'lucide-react'
import { TRANSACTION_TYPES, getTypeMeta } from '../domain/transactionTypes.js'
import { TONE_CLASSES } from '../domain/tones.js'
import { formatBRL } from '../lib/money.js'
import { TRANSACTION_ICONS } from './transactionIcons.js'

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export function TransactionList({ transactions, onSelect, businessName }) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl bg-white py-10 text-slate-400">
        <Inbox className="size-8" />
        <p className="text-sm">Nenhum Pix neste período</p>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm">
      {transactions.map((t) => {
        const meta = getTypeMeta(t.type, businessName)
        const tone = TONE_CLASSES[meta.tone]
        const Icon = TRANSACTION_ICONS[t.type]
        const isIncome = t.type === TRANSACTION_TYPES.SALARY_IN

        return (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => onSelect?.(t)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-slate-50"
            >
              <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full ${tone.soft} ${tone.text}`}>
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{t.description || meta.label}</span>
                <span className="block text-xs text-slate-500">
                  {dateTimeFormatter.format(new Date(t.occurredAt))}
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-medium ${tone.soft} ${tone.text}`}>
                    {meta.shortLabel}
                  </span>
                </span>
              </span>
              <span className={`text-sm font-semibold tabular-nums ${isIncome ? 'text-salary' : 'text-slate-900'}`}>
                {isIncome ? '+' : '−'} {formatBRL(t.amountCents)}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
