import { DEFAULT_BUSINESS_NAME } from '../domain/transactionTypes.js'

const KEY = 'facilita-med:settings'
export const BUSINESS_NAME_MAX = 40

/**
 * Configurações do usuário, salvas no aparelho (funciona offline).
 * `pending` = alteração local ainda não enviada ao Supabase.
 */
export function createSettingsStore(storage = globalThis.localStorage) {
  const listeners = new Set()
  let state = read()

  function read() {
    try {
      const saved = JSON.parse(storage?.getItem(KEY) ?? 'null')
      if (saved?.businessName) return saved
    } catch {
      // valor corrompido: volta ao padrão
    }
    return { businessName: DEFAULT_BUSINESS_NAME, updatedAt: null, pending: false }
  }

  function write(next, source) {
    state = next
    storage?.setItem(KEY, JSON.stringify(state))
    listeners.forEach((listener) => listener({ source }))
  }

  return {
    getSettings: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    /** Lança Error com mensagem para a tela quando o nome é inválido. */
    setBusinessName(name) {
      const businessName = String(name ?? '').trim().replace(/\s+/g, ' ')
      if (!businessName) throw new Error('Informe o nome do seu negócio')
      if (businessName.length > BUSINESS_NAME_MAX) throw new Error(`Use no máximo ${BUSINESS_NAME_MAX} letras`)
      write({ businessName, updatedAt: new Date().toISOString(), pending: true }, 'local')
    },

    getPending: () => (state.pending ? state : null),

    markPushed(sent) {
      if (state.updatedAt === sent.updatedAt) write({ ...state, pending: false }, 'sync')
    },

    /** Vence o updatedAt mais recente; alteração local pendente e mais nova é mantida. */
    applyRemote(remote) {
      if (!remote) return
      if (state.updatedAt && state.updatedAt >= remote.updatedAt) return
      write({ businessName: remote.businessName, updatedAt: remote.updatedAt, pending: false }, 'sync')
    },

    reset() {
      storage?.removeItem(KEY)
      write(read(), 'local')
    },
  }
}
