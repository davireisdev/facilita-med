import { useCallback, useEffect, useState } from 'react'
import { settingsStore, supabase, syncEngine, transactionsStore } from '../services/index.js'

/**
 * Login sem senha pelo e-mail: o usuário toca no link do e-mail ou digita o código.
 * O código só vem se o template de e-mail tiver {{ .Token }} (exige SMTP próprio no plano grátis);
 * com o e-mail padrão do Supabase vem só o link, que volta para window.location.origin.
 * Sem Supabase configurado, `available` é false e o app segue só no aparelho.
 */
export function useAuth() {
  const [session, setSession] = useState(null)
  const [isReady, setIsReady] = useState(!supabase)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setIsReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      // Deixa o adaptador ver a sessão nova antes de sincronizar.
      if (event === 'SIGNED_IN') setTimeout(() => syncEngine.sync(), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const sendCode = useCallback(async (email) => {
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: window.location.origin } })
    if (error) throw new Error(error.message)
  }, [])

  const verifyCode = useCallback(async (email, code) => {
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    if (error) throw new Error('Código inválido ou expirado')
  }, [])

  /** Sai da conta e apaga os dados deste aparelho (eles continuam no Supabase). */
  const signOut = useCallback(async () => {
    await supabase.auth.signOut({ scope: 'local' })
    await transactionsStore.clearAll()
    settingsStore.reset()
  }, [])

  return {
    available: Boolean(supabase),
    isReady,
    email: session?.user.email ?? null,
    sendCode,
    verifyCode,
    signOut,
  }
}
