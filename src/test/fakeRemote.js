/** Servidor em memória que segue o contrato do syncEngine, com relógio próprio (seq). */
export function createFakeRemote() {
  const rows = new Map()
  let serverSeq = 0
  const calls = { push: [], pull: [] }

  return {
    calls,
    rows,
    failNext: null,
    async push(records) {
      calls.push.push(records.map((r) => r.id))
      if (this.failNext) {
        const error = this.failNext
        this.failNext = null
        throw error
      }
      for (const record of records) {
        const current = rows.get(record.id)
        if (current && current.record.updatedAt > record.updatedAt) continue
        rows.set(record.id, { record: { ...record }, seq: ++serverSeq })
      }
    },
    async pull(cursor) {
      calls.pull.push(cursor)
      const since = cursor ?? 0
      const changed = [...rows.values()].filter((row) => row.seq > since)
      return {
        records: changed.map((row) => ({ ...row.record })),
        cursor: changed.length ? Math.max(...changed.map((row) => row.seq)) : cursor,
      }
    },
    /** Simula outro aparelho gravando direto no servidor. */
    writeFromOtherDevice(record) {
      rows.set(record.id, { record: { ...record }, seq: ++serverSeq })
    },
  }
}
