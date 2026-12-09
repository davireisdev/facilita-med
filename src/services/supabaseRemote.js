/**
 * Adaptador remoto do Supabase, no contrato do syncEngine (push / pull).
 * Só funciona com usuário logado: sem sessão, isReady() é false e o syncEngine espera.
 * A segurança (quem vê o quê, valores válidos, conflito) está no banco: supabase/migrations.
 */

const PAGE_SIZE = 500

const toRow = (t) => ({
  id: t.id,
  type: t.type,
  amount_cents: t.amountCents,
  description: t.description ?? '',
  occurred_at: t.occurredAt,
  deduct_from_salary: Boolean(t.deductFromSalary),
  created_at: t.createdAt,
  updated_at: t.updatedAt,
  deleted_at: t.deletedAt ?? null,
})

const fromRow = (r) => ({
  id: r.id,
  type: r.type,
  amountCents: r.amount_cents,
  description: r.description,
  occurredAt: new Date(r.occurred_at).toISOString(),
  deductFromSalary: r.deduct_from_salary,
  createdAt: new Date(r.created_at).toISOString(),
  updatedAt: new Date(r.updated_at).toISOString(),
  deletedAt: r.deleted_at ? new Date(r.deleted_at).toISOString() : null,
})

export function createSupabaseRemote(client) {
  let userId = null
  client.auth.getSession().then(({ data }) => {
    userId = data.session?.user.id ?? null
  })
  client.auth.onAuthStateChange((_event, session) => {
    userId = session?.user.id ?? null
  })

  return {
    isReady: () => userId !== null,

    async push(records) {
      const { error } = await client.from('transactions').upsert(records.map(toRow), { onConflict: 'id' })
      if (error) throw new Error(error.message)
    },

    /** O cursor é o sync_seq do servidor; baixa em páginas até acabar. */
    async pull(cursor) {
      let last = cursor ?? 0
      const records = []
      for (;;) {
        const { data, error } = await client
          .from('transactions')
          .select('*')
          .gt('sync_seq', last)
          .order('sync_seq', { ascending: true })
          .limit(PAGE_SIZE)
        if (error) throw new Error(error.message)
        records.push(...data.map(fromRow))
        if (data.length > 0) last = data[data.length - 1].sync_seq
        if (data.length < PAGE_SIZE) break
      }
      return { records, cursor: records.length ? last : cursor }
    },

    async pushSettings(settings) {
      const { error } = await client
        .from('user_settings')
        .upsert({ business_name: settings.businessName, updated_at: settings.updatedAt }, { onConflict: 'user_id' })
      if (error) throw new Error(error.message)
    },

    async pullSettings() {
      const { data, error } = await client.from('user_settings').select('business_name, updated_at').maybeSingle()
      if (error) throw new Error(error.message)
      return data ? { businessName: data.business_name, updatedAt: new Date(data.updated_at).toISOString() } : null
    },
  }
}
