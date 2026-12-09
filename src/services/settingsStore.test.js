import { describe, expect, it, vi } from 'vitest'
import { createSettingsStore } from './settingsStore.js'

function memoryStorage() {
  const data = new Map()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  }
}

describe('settingsStore', () => {
  it('começa com Marcenaria e sem pendência', () => {
    const s = createSettingsStore(memoryStorage())
    expect(s.getSettings().businessName).toBe('Marcenaria')
    expect(s.getPending()).toBeNull()
  })

  it('salva o nome aparado, marca pendente, avisa e persiste', () => {
    const storage = memoryStorage()
    const s = createSettingsStore(storage)
    const listener = vi.fn()
    s.subscribe(listener)
    s.setBusinessName('  Borracharia   do  Zé ')
    expect(s.getSettings().businessName).toBe('Borracharia do Zé')
    expect(s.getPending()).not.toBeNull()
    expect(listener).toHaveBeenCalledWith({ source: 'local' })
    expect(createSettingsStore(storage).getSettings().businessName).toBe('Borracharia do Zé')
  })

  it('recusa nome vazio ou longo demais', () => {
    const s = createSettingsStore(memoryStorage())
    expect(() => s.setBusinessName('   ')).toThrow('Informe')
    expect(() => s.setBusinessName('x'.repeat(41))).toThrow('máximo')
  })

  it('markPushed só limpa a pendência da versão enviada', () => {
    const s = createSettingsStore(memoryStorage())
    s.setBusinessName('Oficina')
    const sent = s.getPending()
    s.markPushed({ ...sent, updatedAt: '1999-01-01T00:00:00.000Z' })
    expect(s.getPending()).not.toBeNull()
    s.markPushed(sent)
    expect(s.getPending()).toBeNull()
  })

  it('applyRemote: vence o mais recente', () => {
    const s = createSettingsStore(memoryStorage())
    s.applyRemote({ businessName: 'Loja', updatedAt: '2026-01-01T00:00:00.000Z' })
    expect(s.getSettings().businessName).toBe('Loja')
    s.setBusinessName('Salão')
    s.applyRemote({ businessName: 'Velho', updatedAt: '2026-01-02T00:00:00.000Z' })
    expect(s.getSettings().businessName).toBe('Salão')
  })

  it('reset volta ao padrão', () => {
    const s = createSettingsStore(memoryStorage())
    s.setBusinessName('Oficina')
    s.reset()
    expect(s.getSettings()).toMatchObject({ businessName: 'Marcenaria', pending: false })
  })
})
