import { ArrowDownLeft, ArrowUpRight, Hammer } from 'lucide-react'
import { BUSINESS_NAME } from '../domain/transactionTypes.js'
import { TONE_CLASSES } from '../domain/tones.js'
import { formatBRL } from '../lib/money.js'

export function SummaryCards({ summary }) {
  const secondary = [
    { label: 'Recebido (Salário)', cents: summary.receivedCents, tone: 'salary', Icon: ArrowDownLeft },
    { label: 'Saídas Pessoais', cents: summary.personalOutCents, tone: 'expense', Icon: ArrowUpRight },
    { label: `Gasto ${BUSINESS_NAME}`, cents: summary.businessCents, tone: 'business', Icon: Hammer },
  ]

  return (
    <section className="space-y-3">
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-500">Saldo Pessoal Atual</p>
        <p
          className={`mt-1 text-3xl font-semibold tabular-nums ${
            summary.balanceCents < 0 ? 'text-expense' : 'text-slate-900'
          }`}
        >
          {formatBRL(summary.balanceCents)}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {secondary.map(({ label, cents, tone, Icon }) => (
          <div key={label} className="rounded-xl bg-white p-3 shadow-sm">
            <span
              className={`inline-flex size-7 items-center justify-center rounded-lg ${TONE_CLASSES[tone].soft} ${TONE_CLASSES[tone].text}`}
            >
              <Icon className="size-4" />
            </span>
            <p className="mt-2 text-[11px] leading-tight text-slate-500">{label}</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums">{formatBRL(cents)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
