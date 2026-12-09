import { Trash2, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { TONE_CLASSES } from '../domain/tones.js'
import { DEDUCT_FROM_SALARY_LABEL, TRANSACTION_TYPES, getTypeMeta } from '../domain/transactionTypes.js'
import { parseDateTimeLocalValue, toDateTimeLocalValue } from '../lib/dateTime.js'
import { formatBRL, formatBRLInput, parseBRLInput } from '../lib/money.js'
import { TRANSACTION_ICONS } from './transactionIcons.js'

const TYPE_REQUIRED_MESSAGE = 'Escolha o tipo do Pix'
const DATE_REQUIRED_MESSAGE = 'Informe a data e a hora'
const SAVE_FALLBACK_MESSAGE = 'Não foi possível salvar o Pix'
const DELETE_FALLBACK_MESSAGE = 'Não foi possível excluir o Pix'

function initialForm(transaction) {
  return {
    type: transaction?.type ?? null,
    amountText: transaction ? formatBRLInput(String(transaction.amountCents)) : '',
    description: transaction?.description ?? '',
    occurredAtLocal: toDateTimeLocalValue(transaction ? new Date(transaction.occurredAt) : new Date()),
    deductFromSalary: transaction?.deductFromSalary ?? false,
  }
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900'

/**
 * Gaveta de lançamento. Sem `transaction`, cria um Pix; com `transaction`, edita e permite excluir.
 * Fica montada só enquanto está aberta: fechar (Esc, X, toque fora ou após salvar) chama onClose.
 */
export function TransactionSheet({ transaction = null, businessName, onClose, onAdd, onUpdate, onDelete }) {
  const dialogRef = useRef(null)
  const pointerDownOnBackdrop = useRef(false)
  const titleId = useId()
  const isEditing = Boolean(transaction)

  const [form, setForm] = useState(() => initialForm(transaction))
  const [error, setError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  const close = () => dialogRef.current?.close()
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))

  function selectType(type) {
    if (type === form.type) return
    update({ type, deductFromSalary: false })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSaving) return
    if (!form.type) return setError(TYPE_REQUIRED_MESSAGE)
    const occurredAt = parseDateTimeLocalValue(form.occurredAtLocal)
    if (!occurredAt) return setError(DATE_REQUIRED_MESSAGE)

    const input = {
      type: form.type,
      amountCents: parseBRLInput(form.amountText),
      description: form.description,
      occurredAt: occurredAt.toISOString(),
      deductFromSalary: form.deductFromSalary,
    }

    setIsSaving(true)
    setError(null)
    try {
      await (isEditing ? onUpdate(transaction.id, input) : onAdd(input))
      close()
    } catch (err) {
      setError(err?.message || SAVE_FALLBACK_MESSAGE)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (isSaving) return
    if (!isConfirmingDelete) return setIsConfirmingDelete(true)

    setIsSaving(true)
    setError(null)
    try {
      await onDelete(transaction.id)
      close()
    } catch (err) {
      setError(err?.message || DELETE_FALLBACK_MESSAGE)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={(e) => {
        pointerDownOnBackdrop.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (pointerDownOnBackdrop.current && e.target === e.currentTarget) close()
      }}
      className="mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-md rounded-t-3xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-lg font-semibold">
            {isEditing ? 'Editar Pix' : 'Novo Pix'}
          </h2>
          <button type="button" onClick={close} aria-label="Fechar" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-600">Tipo</legend>
          <div className="grid grid-cols-3 gap-2">
            {Object.values(TRANSACTION_TYPES).map((type) => {
              const meta = getTypeMeta(type, businessName)
              const tone = TONE_CLASSES[meta.tone]
              const Icon = TRANSACTION_ICONS[type]
              const isSelected = form.type === type
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => selectType(type)}
                  className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center text-sm leading-tight font-medium transition ${
                    isSelected ? `${tone.bg} text-white shadow-sm` : `${tone.soft} ${tone.text}`
                  }`}
                >
                  <Icon className="size-5" />
                  {meta.label}
                </button>
              )
            })}
          </div>
        </fieldset>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-600">Valor</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder={formatBRL(0)}
            value={form.amountText}
            onChange={(e) => update({ amountText: formatBRLInput(e.target.value) })}
            className={`${inputClass} text-xl font-semibold tabular-nums`}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-600">Descrição / destinatário</span>
          <input
            type="text"
            autoComplete="off"
            placeholder="Ex.: Compra de MDF, Mercado"
            value={form.description}
            onChange={(e) => update({ description: e.target.value })}
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-600">Data e hora</span>
          <input
            type="datetime-local"
            value={form.occurredAtLocal}
            onChange={(e) => update({ occurredAtLocal: e.target.value })}
            className={inputClass}
          />
        </label>

        {form.type === TRANSACTION_TYPES.BUSINESS_EXPENSE && (
          <label className="flex items-start gap-3 rounded-xl bg-business-soft p-3 text-sm">
            <input
              type="checkbox"
              checked={form.deductFromSalary}
              onChange={(e) => update({ deductFromSalary: e.target.checked })}
              className="mt-0.5 size-5 accent-business"
            />
            <span>{DEDUCT_FROM_SALARY_LABEL}</span>
          </label>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-expense-soft px-3 py-2 text-sm text-expense">
            {error}
          </p>
        )}

        <div className="space-y-2">
          <button
            type="submit"
            disabled={isSaving}
            className="w-full rounded-2xl bg-slate-900 py-3.5 text-base font-semibold text-white transition active:scale-[0.99] disabled:opacity-60"
          >
            Salvar
          </button>
          {isEditing && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSaving}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition disabled:opacity-60 ${
                isConfirmingDelete ? 'bg-expense text-white' : 'text-expense'
              }`}
            >
              <Trash2 className="size-4" />
              {isConfirmingDelete ? 'Toque de novo para excluir' : 'Excluir'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
