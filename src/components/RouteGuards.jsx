import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import AdminReauthModal from './AdminReauthModal'
import PasswordLockScreen from './PasswordLockScreen'

export function InitialAuthGate({ children }) {
  const { hasInitialAuth } = useAuth()

  if (!hasInitialAuth) {
    return <PasswordLockScreen />
  }

  return children
}

export function DashboardRouteGuard({ children }) {
  const { isAdminSessionValid, touchAdminSession } = useAuth()
  const [tick, setTick] = useState(() => Date.now())

  const sessionValid = isAdminSessionValid(tick)

  // Periksa ulang tiap 5 detik agar timeout > 5 menit terdeteksi saat idle
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setTick(Date.now())
    }, 5000)

    return () => window.clearInterval(intervalId)
  }, [])

  // Perbarui timestamp lastAdminAuthAt tiap ada interaksi selama sesi masih aktif
  useEffect(() => {
    if (!sessionValid) return undefined

    const handleInteraction = () => {
      touchAdminSession(false)
    }

    window.addEventListener('pointerdown', handleInteraction, { passive: true })
    window.addEventListener('keydown', handleInteraction)

    return () => {
      window.removeEventListener('pointerdown', handleInteraction)
      window.removeEventListener('keydown', handleInteraction)
    }
  }, [sessionValid, touchAdminSession])

  return (
    <>
      <div
        className={
          sessionValid ? '' : 'pointer-events-none select-none blur-[2px]'
        }
        aria-hidden={!sessionValid}
      >
        {children}
      </div>
      {!sessionValid && <AdminReauthModal />}
    </>
  )
}

export function CashierRouteGuard({ children }) {
  const { isCashierUnlocked } = useAuth()

  if (!isCashierUnlocked) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
