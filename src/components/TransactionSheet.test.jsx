// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.jsx'
import { normalizeTransactionInput } from '../domain/transactionInput.js'
import { createSettingsStore } from '../services/settingsStore.js'
import { createSyncEngine } from '../services/syncEngine.js'

// Os testes rodam em America/Sao_Paulo (UTC−3), definido no vite.config.js.
const NOW = '2026-12-08T13:30:00.000Z'

/** Store em memória com o contrato que o useTransactions usa, validando como o store real. */
function makeFakeStore(initial = []) {
  let records = [...initial]
  const listeners = new Set()
  const notify = () => listeners.forEach((listener) => listener({ source: 'local' }))

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getTransactions: vi.fn(async () => records),
    countPending: vi.fn(async () => 0),
    addTransaction: vi.fn(async (input) => {
      const record = { id: `new-${records.length + 1}`, ...normalizeTransactionInput(input) }
      records = [...records, record]
      notify()
      return record
    }),
    updateTransaction: vi.fn(async (id, input) => {
      const record = { id, ...normalizeTransactionInput(input) }
      records = records.map((r) => (r.id === id ? record : r))
      notify()
      return record
    }),
    deleteTransaction: vi.fn(async (id) => {
      records = records.filter((r) => r.id !== id)
      notify()
    }),
  }
}

const seeded = [
  {
    id: 'tx-1',
    type: 'salary_in',
    amountCents: 500000,
    description: 'Pagamento Quinzena',
    occurredAt: '2026-12-05T15:00:00.000Z',
    deductFromSalary: false,
  },
  {
    id: 'tx-2',
    type: 'salary_out',
    amountCents: 12345,
    description: 'Mercado',
    occurredAt: '2026-12-06T22:15:00.000Z',
    deductFromSalary: false,
  },
]

async function renderApp(initial = []) {
  const store = makeFakeStore(initial)
  const user = userEvent.setup()
  const settingsStore = createSettingsStore(null)
  render(<App store={store} syncEngine={createSyncEngine({ store, remote: null })} settingsStore={settingsStore} />)
  await waitFor(() => expect(store.getTransactions).toHaveBeenCalled())
  return { store, user }
}

async function openNew(user) {
  await user.click(screen.getByRole('button', { name: 'Novo Pix' }))
  return screen.getByRole('dialog', { name: 'Novo Pix' })
}

async function openExisting(user, description) {
  await user.click(await screen.findByRole('button', { name: new RegExp(description) }))
  return screen.getByRole('dialog', { name: 'Editar Pix' })
}

const typeButton = (sheet, label) => within(sheet).getByRole('button', { name: label })
const deductCheckbox = (sheet) => within(sheet).queryByRole('checkbox', { name: 'Descontar este valor do meu salário pessoal' })

beforeAll(() => {
  // O jsdom não implementa showModal/close do <dialog>.
  HTMLDialogElement.prototype.showModal ??= function showModal() {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close ??= function close() {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(NOW))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('TransactionSheet', () => {
  it('cria o Pix com o payload exato e fecha a gaveta', async () => {
    const { store, user } = await renderApp()
    const sheet = await openNew(user)

    expect(within(sheet).queryByRole('button', { name: /Excluir/ })).toBeNull()
    expect(within(sheet).getByLabelText('Data e hora').value).toBe('2026-12-08T10:30')

    await user.click(typeButton(sheet, 'Gasto Marcenaria'))
    const amount = within(sheet).getByLabelText('Valor')
    await user.type(amount, '4500')
    expect(amount.value).toBe('R$\u00a045,00')
    await user.type(within(sheet).getByLabelText('Descrição / destinatário'), 'Compra de MDF')
    await user.click(deductCheckbox(sheet))
    await user.click(within(sheet).getByRole('button', { name: 'Salvar' }))

    expect(store.addTransaction.mock.calls).toEqual([
      [
        {
          type: 'business_expense',
          amountCents: 4500,
          description: 'Compra de MDF',
          occurredAt: '2026-12-08T13:30:00.000Z',
          deductFromSalary: true,
        },
      ],
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByRole('button', { name: /Compra de MDF/ })).toBeTruthy()
  })

  it('salva a data e hora digitadas como horário local', async () => {
    const { store, user } = await renderApp()
    const sheet = await openNew(user)

    await user.click(typeButton(sheet, 'Meu Salário'))
    await user.type(within(sheet).getByLabelText('Valor'), '100')
    fireEvent.change(within(sheet).getByLabelText('Data e hora'), { target: { value: '2026-12-01T08:15' } })
    await user.click(within(sheet).getByRole('button', { name: 'Salvar' }))

    expect(store.addTransaction.mock.calls[0][0].occurredAt).toBe('2026-12-01T11:15:00.000Z')
  })

  it('checkbox de desconto só aparece em marcenaria e desmarca ao trocar de tipo', async () => {
    const { user } = await renderApp()
    const sheet = await openNew(user)

    expect(deductCheckbox(sheet)).toBeNull()
    await user.click(typeButton(sheet, 'Meu Salário'))
    expect(deductCheckbox(sheet)).toBeNull()
    await user.click(typeButton(sheet, 'Saída do Meu Salário'))
    expect(deductCheckbox(sheet)).toBeNull()

    await user.click(typeButton(sheet, 'Gasto Marcenaria'))
    await user.click(deductCheckbox(sheet))
    expect(deductCheckbox(sheet).checked).toBe(true)

    await user.click(typeButton(sheet, 'Saída do Meu Salário'))
    expect(deductCheckbox(sheet)).toBeNull()
    await user.click(typeButton(sheet, 'Gasto Marcenaria'))
    expect(deductCheckbox(sheet).checked).toBe(false)
  })

  it('mostra o erro do store para valor zero e mantém a gaveta aberta', async () => {
    const { store, user } = await renderApp()
    const sheet = await openNew(user)

    await user.click(typeButton(sheet, 'Saída do Meu Salário'))
    await user.click(within(sheet).getByRole('button', { name: 'Salvar' }))

    expect(await within(sheet).findByRole('alert')).toHaveProperty('textContent', 'O valor precisa ser maior que zero')
    expect(store.addTransaction).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('dialog', { name: 'Novo Pix' })).toBeTruthy()
  })

  it('sem tipo escolhido, mostra erro e não chama o store', async () => {
    const { store, user } = await renderApp()
    const sheet = await openNew(user)

    await user.type(within(sheet).getByLabelText('Valor'), '100')
    await user.click(within(sheet).getByRole('button', { name: 'Salvar' }))

    expect(within(sheet).getByRole('alert').textContent).toBe('Escolha o tipo do Pix')
    expect(store.addTransaction).not.toHaveBeenCalled()
  })

  it('edição abre preenchida e chama updateTransaction com o id do item tocado', async () => {
    const { store, user } = await renderApp(seeded)
    const sheet = await openExisting(user, 'Mercado')

    expect(within(sheet).getByLabelText('Valor').value).toBe('R$\u00a0123,45')
    expect(within(sheet).getByLabelText('Descrição / destinatário').value).toBe('Mercado')
    expect(within(sheet).getByLabelText('Data e hora').value).toBe('2026-12-06T19:15')
    expect(typeButton(sheet, 'Saída do Meu Salário').getAttribute('aria-pressed')).toBe('true')

    const description = within(sheet).getByLabelText('Descrição / destinatário')
    await user.clear(description)
    await user.type(description, 'Feira')
    await user.click(within(sheet).getByRole('button', { name: 'Salvar' }))

    expect(store.updateTransaction.mock.calls).toEqual([
      [
        'tx-2',
        {
          type: 'salary_out',
          amountCents: 12345,
          description: 'Feira',
          occurredAt: '2026-12-06T22:15:00.000Z',
          deductFromSalary: false,
        },
      ],
    ])
    expect(store.addTransaction).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('exclui só no segundo toque, com o id do item tocado', async () => {
    const { store, user } = await renderApp(seeded)
    const sheet = await openExisting(user, 'Mercado')

    await user.click(within(sheet).getByRole('button', { name: 'Excluir' }))
    expect(store.deleteTransaction).not.toHaveBeenCalled()

    await user.click(within(sheet).getByRole('button', { name: 'Toque de novo para excluir' }))
    expect(store.deleteTransaction.mock.calls).toEqual([['tx-2']])
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(screen.queryByRole('button', { name: /Mercado/ })).toBeNull())
  })

  it('reabrir a gaveta começa a exclusão do zero', async () => {
    const { store, user } = await renderApp(seeded)
    let sheet = await openExisting(user, 'Mercado')

    await user.click(within(sheet).getByRole('button', { name: 'Excluir' }))
    await user.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    sheet = await openExisting(user, 'Mercado')
    await user.click(within(sheet).getByRole('button', { name: 'Excluir' }))
    expect(store.deleteTransaction).not.toHaveBeenCalled()
  })

describe('nome do negócio', () => {
  it('trocar para Borracharia muda o tipo, o card e a aba', async () => {
    const { user } = await renderApp(seeded)
    await user.click(screen.getByRole('button', { name: 'Configurações' }))
    const dialog = screen.getByRole('dialog', { name: 'Configurações' })
    await user.click(within(dialog).getByRole('button', { name: 'Borracharia' }))
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(screen.getByText('Gasto Borracharia')).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Borracharia' })).toBeTruthy()
    const sheet = await openNew(user)
    expect(typeButton(sheet, 'Gasto Borracharia')).toBeTruthy()
  })

  it('não aceita nome vazio', async () => {
    const { user } = await renderApp()
    await user.click(screen.getByRole('button', { name: 'Configurações' }))
    const dialog = screen.getByRole('dialog', { name: 'Configurações' })
    await user.clear(within(dialog).getByRole('textbox', { name: 'Nome do seu negócio' }))
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))
    expect(within(dialog).getByRole('alert').textContent).toMatch('Informe')
  })
})
})
