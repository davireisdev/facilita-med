import { useSyncExternalStore } from 'react'
import { settingsStore as defaultSettingsStore } from '../services/index.js'

/** Configurações do usuário (nome do negócio), atualizadas na tela quando mudam ou chegam da sincronização. */
export function useSettings(settingsStore = defaultSettingsStore) {
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.getSettings, settingsStore.getSettings)
  return { ...settings, setBusinessName: settingsStore.setBusinessName }
}
