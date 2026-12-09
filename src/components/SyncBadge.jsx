import { CloudOff, HardDrive, RefreshCw, TriangleAlert, WifiOff } from 'lucide-react'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'

function pendingLabel(count) {
  return count === 1 ? '1 pendente' : `${count} pendentes`
}

export function SyncBadge({ sync }) {
  const isOnline = useOnlineStatus()

  let Icon = null
  let label = null

  if (!sync.hasRemote) {
    Icon = HardDrive
    label = 'Salvo neste aparelho'
  } else if (!isOnline) {
    Icon = WifiOff
    label = sync.pendingCount > 0 ? `Offline · ${pendingLabel(sync.pendingCount)}` : 'Offline'
  } else if (sync.isSyncing) {
    Icon = RefreshCw
    label = 'Sincronizando…'
  } else if (sync.lastError) {
    Icon = TriangleAlert
    label = `Falha ao sincronizar · ${pendingLabel(sync.pendingCount)}`
  } else if (sync.pendingCount > 0) {
    Icon = CloudOff
    label = pendingLabel(sync.pendingCount)
  }

  if (!label) return null

  const content = (
    <>
      <Icon className={`size-3.5 ${sync.isSyncing ? 'animate-spin' : ''}`} />
      {label}
    </>
  )
  const className = 'inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs text-white/80'

  return sync.lastError && isOnline ? (
    <button type="button" onClick={sync.syncNow} className={className} aria-label="Tentar sincronizar de novo">
      {content}
    </button>
  ) : (
    <span className={className} role="status">
      {content}
    </span>
  )
}
