import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeStore, validInput } from '../test/makeStore.js'

describe('localTransactionsStore', () => {
  let store

  beforeEach(() => {
    store = makeStore()
  })

  it('cria normalizado, lista e marca pendente', async () => {
    const created = await store.addTransaction(validInput)

    expect(created).toEqual({
      id: expect.any(String),
      type: 'business_expense',
      amountCents: 4500,
      description: 'Compra de MDF',
      occurredAt: '2026-12-08T15:30:00.000Z',
      deductFromSalary: true,
      createdAt: expect.any(String),
      updatedAt: created.createdAt,
      deletedAt: null,
    })
    expect(await store.getTransactions()).toEqual([created])
    expect(await store.countPending()).toBe(1)
    expect(await store.getPendingTransactions()).toEqual([created])
  })

  it('ignora deductFromSalary em tipos que não são do negócio', async () => {
    const created = await store.addTransaction({ ...validInput, type: 'salary_out' })
    expect(created.deductFromSalary).toBe(false)
  })

  it.each([
    ['tipo inválido', { type: 'outro' }],
    ['valor zero', { amountCents: 0 }],
    ['valor negativo', { amountCents: -1 }],
    ['valor fracionado', { amountCents: 10.5 }],
    ['data inválida', { occurredAt: 'ontem' }],
  ])('recusa %s sem gravar nada', async (_, patch) => {
    await expect(store.addTransaction({ ...validInput, ...patch })).rejects.toThrow()
    expect(await store.getTransactions()).toEqual([])
    expect(await store.countPending()).toBe(0)
  })

  it('atualiza mantendo id e createdAt, e o tipo novo zera deductFromSalary', async () => {
    const created = await store.addTransaction(validInput)
    const updated = await store.updateTransaction(created.id, { amountCents: 9900, type: 'salary_out' })

    expect(updated).toMatchObject({
      id: created.id,
      createdAt: created.createdAt,
      amountCents: 9900,
      type: 'salary_out',
      deductFromSalary: false,
      description: 'Compra de MDF',
    })
    expect(await store.getTransactions()).toEqual([updated])
    expect(await store.countPending()).toBe(1)
  })

  it('exclusão é lógica: some da lista e fica pendente para sincronizar', async () => {
    const a = await store.addTransaction(validInput)
    const b = await store.addTransaction({ ...validInput, amountCents: 100 })
    await store.markPushed([a, b])

    await store.deleteTransaction(a.id)

    expect(await store.getTransactions()).toEqual([b])
    const [pending] = await store.getPendingTransactions()
    expect(pending).toMatchObject({ id: a.id, deletedAt: expect.any(String) })
    expect(pending.updatedAt).toBe(pending.deletedAt)
  })

  it('não edita nem exclui lançamento excluído ou inexistente', async () => {
    const created = await store.addTransaction(validInput)
    await store.deleteTransaction(created.id)

    await expect(store.updateTransaction(created.id, { amountCents: 1 })).rejects.toThrow()
    await expect(store.deleteTransaction(created.id)).rejects.toThrow()
    await expect(store.updateTransaction('nao-existe', { amountCents: 1 })).rejects.toThrow()
  })

  it('markPushed mantém pendente o que mudou de novo durante o envio', async () => {
    const created = await store.addTransaction(validInput)
    const [sent] = await store.getPendingTransactions()
    await new Promise((resolve) => setTimeout(resolve, 2))
    await store.updateTransaction(created.id, { amountCents: 7700 })

    await store.markPushed([sent])

    const pending = await store.getPendingTransactions()
    expect(pending).toHaveLength(1)
    expect(pending[0].amountCents).toBe(7700)
  })

  it('applyRemote: remoto mais novo vence a pendência local e sai da outbox', async () => {
    const created = await store.addTransaction(validInput)
    const remote = { ...created, amountCents: 1234, updatedAt: '2999-01-01T00:00:00.000Z' }

    await store.applyRemote([remote])

    expect(await store.getTransactions()).toEqual([remote])
    expect(await store.countPending()).toBe(0)
  })

  it('applyRemote: pendência local mais nova é mantida e segue na outbox', async () => {
    const created = await store.addTransaction(validInput)
    const remote = { ...created, amountCents: 1234, updatedAt: '2000-01-01T00:00:00.000Z' }

    await store.applyRemote([remote])

    expect(await store.getTransactions()).toEqual([created])
    expect(await store.countPending()).toBe(1)
  })

  it('applyRemote com deletedAt tira o lançamento da lista', async () => {
    const created = await store.addTransaction(validInput)
    await store.markPushed([created])
    const deletedAt = '2999-01-01T00:00:00.000Z'

    await store.applyRemote([{ ...created, deletedAt, updatedAt: deletedAt }])

    expect(await store.getTransactions()).toEqual([])
  })

  it('avisa a origem da mudança: local para o app, sync para a sincronização', async () => {
    const listener = vi.fn()
    store.subscribe(listener)

    const created = await store.addTransaction(validInput)
    await store.markPushed([created])
    await store.applyRemote([])

    expect(listener.mock.calls).toEqual([[{ source: 'local' }], [{ source: 'sync' }], [{ source: 'sync' }]])
  })

  it('guarda o cursor da sincronização', async () => {
    expect(await store.getSyncCursor()).toBeNull()
    await store.setSyncCursor(42)
    expect(await store.getSyncCursor()).toBe(42)
  })
})
