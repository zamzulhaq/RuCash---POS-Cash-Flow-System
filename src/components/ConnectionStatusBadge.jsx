import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'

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
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-2 rounded-full border border-[#22C55E]/20 bg-[#F0FDF4] px-3 py-1.5 text-[11px] font-medium text-[#15803D] shadow-[0_2px_10px_rgba(34,197,94,0.08)]"
      >
        <span className="relative flex h-2.5 w-2.5 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-40" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
        </span>
        <Wifi className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
        <span>{compact ? 'Online' : 'Online • Tersinkron'}</span>
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800 shadow-[0_2px_10px_rgba(245,158,11,0.1)]"
    >
      <span className="relative flex h-2.5 w-2.5 items-center justify-center">
        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
      </span>
      <WifiOff className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
      <span>{compact ? 'Offline' : 'Offline • Tersimpan Lokal'}</span>
    </div>
  )
}
