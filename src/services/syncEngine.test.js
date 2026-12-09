import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeRemote } from '../test/fakeRemote.js'
import { makeStore, validInput } from '../test/makeStore.js'
import { createSyncEngine } from './syncEngine.js'

describe('syncEngine', () => {
  let store
  let remote
  let online

  beforeEach(() => {
    store = makeStore()
    remote = createFakeRemote()
    online = true
  })

  const engine = () => createSyncEngine({ store, remote, isOnline: () => online })

  it('envia o que foi criado offline quando a internet volta', async () => {
    const sync = engine()
    online = false
    const created = await store.addTransaction(validInput)

    await sync.sync()
    expect(remote.calls.push).toEqual([])
    expect(await store.countPending()).toBe(1)

    online = true
    await sync.sync()

    expect(remote.calls.push).toEqual([[created.id]])
    expect(remote.rows.get(created.id).record).toEqual(created)
    expect(await store.countPending()).toBe(0)
    expect(sync.getState()).toMatchObject({ isSyncing: false, lastError: null, lastSyncedAt: expect.any(String) })
  })

  it('exclusão offline chega ao servidor como deletedAt', async () => {
    const sync = engine()
    const created = await store.addTransaction(validInput)
    await sync.sync()

    online = false
    await store.deleteTransaction(created.id)
    online = true
    await sync.sync()

    expect(remote.rows.get(created.id).record.deletedAt).toEqual(expect.any(String))
    expect(await store.countPending()).toBe(0)
  })

  it('baixa o que outro aparelho gravou e avança o cursor', async () => {
    const sync = engine()
    const other = {
      ...validInput,
      id: 'outro-1',
      amountCents: 300,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      deletedAt: null,
    }
    remote.writeFromOtherDevice(other)

    await sync.sync()
    expect(await store.getTransactions()).toEqual([other])
    expect(await store.getSyncCursor()).toBe(1)

    await sync.sync()
    expect(remote.calls.pull).toEqual([null, 1])
  })

  it('falha no envio mantém a pendência e registra o erro, e o próximo ciclo recupera', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const sync = engine()
    await store.addTransaction(validInput)
    remote.failNext = new Error('rede caiu')

    await sync.sync()

    expect(await store.countPending()).toBe(1)
    expect(sync.getState().lastError).toBe('rede caiu')
    expect(warn).toHaveBeenCalledWith('[sync] falha ao sincronizar', { message: 'rede caiu' })

    await sync.sync()
    expect(await store.countPending()).toBe(0)
    expect(sync.getState().lastError).toBeNull()
    warn.mockRestore()
  })

  it('chamada durante um ciclo não abre outro em paralelo, mas ganha uma passada extra', async () => {
    const sync = engine()
    await store.addTransaction(validInput)

    const first = sync.sync()
    const second = sync.sync()

    expect(second).toBe(first)
    await first
    expect(remote.calls.push).toHaveLength(1)
    expect(remote.calls.pull).toHaveLength(2)
  })

  it('sem remote não envia nada e a pendência continua guardada', async () => {
    const sync = createSyncEngine({ store, remote: null, isOnline: () => true })
    await store.addTransaction(validInput)

    await sync.sync()

    expect(sync.hasRemote).toBe(false)
    expect(sync.getState().lastSyncedAt).toBeNull()
    expect(await store.countPending()).toBe(1)
  })

  it('sem usuário logado (isReady false) não envia nada', async () => {
    let ready = false
    remote.isReady = () => ready
    const sync = engine()
    await store.addTransaction(validInput)
    await sync.sync()
    expect(remote.calls.push).toEqual([])
    ready = true
    await sync.sync()
    expect(remote.calls.push).toHaveLength(1)
  })

  it('envia e recebe o nome do negócio junto com os lançamentos', async () => {
    const sent = []
    remote.pushSettings = async (s) => sent.push(s.businessName)
    remote.pullSettings = async () => ({ businessName: 'Do servidor', updatedAt: '2000-01-01T00:00:00.000Z' })
    let pending = { businessName: 'Borracharia', updatedAt: '2026-12-09T10:00:00.000Z' }
    const settings = {
      getPending: () => pending,
      markPushed: vi.fn(() => (pending = null)),
      applyRemote: vi.fn(),
      subscribe: () => () => {},
    }
    await createSyncEngine({ store, remote, settings, isOnline: () => true }).sync()
    expect(sent).toEqual(['Borracharia'])
    expect(settings.markPushed).toHaveBeenCalled()
    expect(settings.applyRemote).toHaveBeenCalledWith({ businessName: 'Do servidor', updatedAt: '2000-01-01T00:00:00.000Z' })
  })
})
