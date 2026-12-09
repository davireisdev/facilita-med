import { describe, expect, it, vi } from 'vitest'
import { createSupabaseRemote } from './supabaseRemote.js'

/** Client falso: guarda as chamadas e devolve linhas em páginas. */
function fakeClient({ rows = [], session = { user: { id: 'u1' } } } = {}) {
  const calls = []
  const query = (table) => {
    const q = { table, filters: {} }
    const chain = {
      upsert: async (data, opts) => (calls.push({ op: 'upsert', table, data, opts }), { error: null }),
      select: () => chain,
      gt: (_c, v) => ((q.filters.gt = v), chain),
      order: () => chain,
      limit: async (n) => {
        calls.push({ op: 'pull', after: q.filters.gt })
        return { data: rows.filter((r) => r.sync_seq > q.filters.gt).slice(0, n), error: null }
      },
      maybeSingle: async () => ({ data: { business_name: 'Oficina', updated_at: '2026-12-09T10:00:00+00:00' }, error: null }),
    }
    return chain
  }
  return {
    calls,
    from: query,
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange: vi.fn(),
    },
  }
}

const row = (seq) => ({
  id: `id-${seq}`,
  type: 'business_expense',
  amount_cents: 100,
  description: 'MDF',
  occurred_at: '2026-12-09T10:00:00+00:00',
  deduct_from_salary: true,
  created_at: '2026-12-09T10:00:00+00:00',
  updated_at: '2026-12-09T10:00:00+00:00',
  deleted_at: null,
  sync_seq: seq,
})

describe('supabaseRemote', () => {
  it('isReady segue a sessão', async () => {
    const remote = createSupabaseRemote(fakeClient())
    await Promise.resolve()
    expect(remote.isReady()).toBe(true)
    const anon = createSupabaseRemote(fakeClient({ session: null }))
    await Promise.resolve()
    expect(anon.isReady()).toBe(false)
  })

  it('push converte para snake_case e faz upsert por id', async () => {
    const client = fakeClient()
    await createSupabaseRemote(client).push([
      { id: 'a', type: 'salary_in', amountCents: 5, description: 'x', occurredAt: 'o', deductFromSalary: false, createdAt: 'c', updatedAt: 'u', deletedAt: null },
    ])
    expect(client.calls[0]).toMatchObject({
      table: 'transactions',
      opts: { onConflict: 'id' },
      data: [{ id: 'a', amount_cents: 5, occurred_at: 'o', deduct_from_salary: false, updated_at: 'u', deleted_at: null }],
    })
  })

  it('pull baixa em páginas, converte e devolve o último sync_seq', async () => {
    const client = fakeClient({ rows: Array.from({ length: 501 }, (_, i) => row(i + 1)) })
    const { records, cursor } = await createSupabaseRemote(client).pull(null)
    expect(records).toHaveLength(501)
    expect(cursor).toBe(501)
    expect(client.calls.map((c) => c.after)).toEqual([0, 500])
    expect(records[0]).toMatchObject({ id: 'id-1', amountCents: 100, deductFromSalary: true, occurredAt: '2026-12-09T10:00:00.000Z' })
  })

  it('pull sem novidades mantém o cursor', async () => {
    expect(await createSupabaseRemote(fakeClient()).pull(7)).toEqual({ records: [], cursor: 7 })
  })

  it('pullSettings converte o nome do negócio', async () => {
    expect(await createSupabaseRemote(fakeClient()).pullSettings()).toEqual({
      businessName: 'Oficina',
      updatedAt: '2026-12-09T10:00:00.000Z',
    })
  })
})
