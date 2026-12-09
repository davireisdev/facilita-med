import { LogOut, Mail, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { BUSINESS_NAME_MAX } from '../services/settingsStore.js'

const SUGGESTIONS = ['Marcenaria', 'Borracharia', 'Oficina', 'Serralheria', 'Loja', 'Salão']

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900'
const primaryButton =
  'w-full rounded-2xl bg-slate-900 py-3.5 text-base font-semibold text-white transition active:scale-[0.99] disabled:opacity-60'

function BusinessNameForm({ businessName, onSave, onSaved }) {
  const [name, setName] = useState(businessName)
  const [error, setError] = useState(null)

  function handleSubmit(event) {
    event.preventDefault()
    try {
      onSave(name)
      onSaved()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-slate-600">Nome do seu negócio</span>
        <input
          type="text"
          value={name}
          maxLength={BUSINESS_NAME_MAX}
          autoComplete="off"
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          className={inputClass}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => setName(suggestion)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
              name === suggestion ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {suggestion}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500">
        Aparece no 3º tipo de Pix, no card de gastos e na aba do extrato. Os lançamentos já feitos continuam iguais.
      </p>
      {error && (
        <p role="alert" className="rounded-xl bg-expense-soft px-3 py-2 text-sm text-expense">
          {error}
        </p>
      )}
      <button type="submit" className={primaryButton}>
        Salvar
      </button>
    </form>
  )
}

function AccountSection({ auth, pendingCount }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState('email')
  const [error, setError] = useState(null)
  const [isBusy, setIsBusy] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)

  async function run(action) {
    setIsBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setIsBusy(false)
    }
  }

  if (auth.email) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-600">
          Conectado como <strong className="font-semibold text-slate-900">{auth.email}</strong>. Seus Pix sincronizam
          sozinhos quando tem internet.
        </p>
        {confirmSignOut && (
          <p className="rounded-xl bg-expense-soft px-3 py-2 text-sm text-expense">
            {pendingCount > 0
              ? `Atenção: ${pendingCount} lançamento(s) ainda não foram enviados e serão perdidos. `
              : ''}
            Os dados deste aparelho serão apagados (continuam salvos na sua conta).
          </p>
        )}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => (confirmSignOut ? run(auth.signOut) : setConfirmSignOut(true))}
          className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition disabled:opacity-60 ${
            confirmSignOut ? 'bg-expense text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          <LogOut className="size-4" />
          {confirmSignOut ? 'Toque de novo para sair' : 'Sair da conta'}
        </button>
      </div>
    )
  }

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (step === 'email') run(async () => (await auth.sendCode(email), setStep('code')))
        else run(() => auth.verifyCode(email, code))
      }}
    >
      <p className="text-sm text-slate-600">
        Entre com seu e-mail para guardar os Pix na nuvem e usar em mais de um aparelho. Sem entrar, tudo fica só neste
        aparelho.
      </p>
      {step === 'email' ? (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-600">E-mail</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>
      ) : (
        <label className="block space-y-1.5">
          <span className="block text-sm text-slate-600">
            Enviamos um e-mail para <strong className="font-semibold text-slate-900">{email}</strong>. Toque no link dele
            neste mesmo aparelho ou, se veio um código, digite abaixo.
          </span>
          <span className="text-sm font-medium text-slate-600">Código</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            className={`${inputClass} tracking-widest`}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-expense-soft px-3 py-2 text-sm text-expense">
          {error}
        </p>
      )}
      <button type="submit" disabled={isBusy || (step === 'email' ? !email.includes('@') : code.length < 6)} className={primaryButton}>
        <span className="inline-flex items-center gap-2">
          {step === 'email' && <Mail className="size-4" />}
          {step === 'email' ? 'Receber código' : 'Entrar'}
        </span>
      </button>
      {step === 'code' && (
        <button type="button" onClick={() => setStep('email')} className="w-full py-2 text-sm text-slate-500">
          Trocar e-mail
        </button>
      )}
    </form>
  )
}

/** Gaveta de configurações: nome do negócio e conta (quando o Supabase está configurado). */
export function SettingsSheet({ businessName, onSaveBusinessName, auth, pendingCount, onClose }) {
  const dialogRef = useRef(null)
  const pointerDownOnBackdrop = useRef(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  const close = () => dialogRef.current?.close()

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
      <div className="space-y-6 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-lg font-semibold">
            Configurações
          </h2>
          <button type="button" onClick={close} aria-label="Fechar" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        <section className="space-y-3">
          <h3 className="text-base font-semibold">Seu negócio</h3>
          <BusinessNameForm businessName={businessName} onSave={onSaveBusinessName} onSaved={close} />
        </section>

        {auth.available && (
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <h3 className="text-base font-semibold">Conta e sincronização</h3>
            <AccountSection auth={auth} pendingCount={pendingCount} />
          </section>
        )}
      </div>
    </dialog>
  )
}
