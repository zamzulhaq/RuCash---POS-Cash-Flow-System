import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import AdminReauthModal from './AdminReauthModal'

export function PublicLoginRoute({ children }) {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

export function DashboardRouteGuard({ children }) {
  const {
    isAuthenticated,
    enteredCashierAt,
    needsAdminReauth,
    clearCashierTimer,
  } = useAuth()

  const requiresReauth = isAuthenticated && needsAdminReauth()

  // Jika kembali dari /kasir dalam <= 5 menit, hentikan timer agar Dashboard bebas timeout
  useEffect(() => {
    if (isAuthenticated && enteredCashierAt && !requiresReauth) {
      clearCashierTimer()
    }
  }, [isAuthenticated, enteredCashierAt, requiresReauth, clearCashierTimer])

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <>
      <div
        className={
          requiresReauth ? 'pointer-events-none select-none blur-[2px]' : ''
        }
        aria-hidden={requiresReauth}
      >
        {children}
      </div>
      {requiresReauth && <AdminReauthModal />}
    </>
  )
}

export function CashierRouteGuard({ children }) {
  const { isAuthenticated, isCashierUnlocked, markEnteredCashier } = useAuth()

  // Mulai hitung timer 5 menit tepat saat masuk ke /kasir
  useEffect(() => {
    if (isAuthenticated && isCashierUnlocked) {
      markEnteredCashier()
    }
  }, [isAuthenticated, isCashierUnlocked, markEnteredCashier])

  if (!isAuthenticated || !isCashierUnlocked) {
    return <Navigate to="/login" replace />
  }

  return children
}
