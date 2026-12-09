import { TRANSACTION_TYPES, TRANSACTION_TYPE_META } from '../domain/transactionTypes.js'

export const FILTER_ALL = 'all'

const TABS = [
  { value: FILTER_ALL, label: 'Todos' },
  ...Object.values(TRANSACTION_TYPES).map((type) => ({
    value: type,
    label: TRANSACTION_TYPE_META[type].shortLabel,
  })),
]

export function FilterTabs({ value, onChange }) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist">
      {TABS.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
            value === tab.value ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
