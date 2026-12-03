import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'

export default function ConnectionStatusBadge({ compact = false }) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (isOnline) {
    return (
      <span
        role="status"
        aria-live="polite"
        className="shadow-soft inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-text-main"
      >
        <span className="relative flex h-2 w-2 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-45" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
        </span>
        <span className="whitespace-nowrap">
          {compact ? 'Online' : 'Online • Tersinkron'}
        </span>
      </span>
    )
  }

  return (
    <span
      role="status"
      aria-live="polite"
      className="shadow-soft inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[12px] font-semibold text-amber-800"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
      <span className="whitespace-nowrap">
        {compact ? 'Offline' : 'Offline • Tersimpan Lokal'}
      </span>
    </span>
  )
}
