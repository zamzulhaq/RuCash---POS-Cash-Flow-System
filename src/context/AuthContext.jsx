import { useCallback, useMemo, useRef, useState } from 'react'
import {
  ADMIN_AUTH_STORAGE_KEY,
  ADMIN_GRACE_PERIOD_MS,
  AuthContext,
  CASHIER_UNLOCKED_STORAGE_KEY,
} from './useAuth'

const EXPECTED_PASSWORD = import.meta.env.VITE_STAND_PASSWORD || 'ruhana2026'

function readLastAdminAuthAt() {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(ADMIN_AUTH_STORAGE_KEY)
  if (!raw) return null
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function readIsCashierUnlocked() {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(CASHIER_UNLOCKED_STORAGE_KEY) === 'true'
}

export function AuthProvider({ children }) {
  const [lastAdminAuthAt, setLastAdminAuthAt] = useState(readLastAdminAuthAt)
  const [isCashierUnlocked, setIsCashierUnlocked] = useState(
    readIsCashierUnlocked,
  )
  const lastTouchRef = useRef(0)

  const authenticate = useCallback((passwordInput) => {
    if (passwordInput !== EXPECTED_PASSWORD) {
      return {
        ok: false,
        error: 'Password stand tidak sesuai. Silakan periksa kembali.',
      }
    }

    const now = Date.now()
    window.localStorage.setItem(ADMIN_AUTH_STORAGE_KEY, String(now))
    window.localStorage.setItem(CASHIER_UNLOCKED_STORAGE_KEY, 'true')
    lastTouchRef.current = now
    setLastAdminAuthAt(now)
    setIsCashierUnlocked(true)

    return { ok: true }
  }, [])

  const touchAdminSession = useCallback((force = false) => {
    const now = Date.now()
    // Throttle pembaruan otomatis dari event interaksi agar tidak berlebihan menulis localStorage
    if (!force && now - lastTouchRef.current < 3000) {
      return
    }
    lastTouchRef.current = now
    window.localStorage.setItem(ADMIN_AUTH_STORAGE_KEY, String(now))
    setLastAdminAuthAt(now)
  }, [])

  const isAdminSessionValid = useCallback(
    (referenceTime = Date.now()) => {
      if (!lastAdminAuthAt) return false
      return referenceTime - lastAdminAuthAt <= ADMIN_GRACE_PERIOD_MS
    },
    [lastAdminAuthAt],
  )

  const lockDashboardNow = useCallback(() => {
    // Mundurkan timestamp > 5 menit agar modal verifikasi langsung muncul (kasir tetap terbuka)
    const expiredTimestamp = Date.now() - (ADMIN_GRACE_PERIOD_MS + 60_000)
    window.localStorage.setItem(
      ADMIN_AUTH_STORAGE_KEY,
      String(expiredTimestamp),
    )
    setLastAdminAuthAt(expiredTimestamp)
  }, [])

  const resetFullSession = useCallback(() => {
    window.localStorage.removeItem(ADMIN_AUTH_STORAGE_KEY)
    window.localStorage.removeItem(CASHIER_UNLOCKED_STORAGE_KEY)
    lastTouchRef.current = 0
    setLastAdminAuthAt(null)
    setIsCashierUnlocked(false)
  }, [])

  const value = useMemo(
    () => ({
      lastAdminAuthAt,
      isCashierUnlocked,
      hasInitialAuth: Boolean(lastAdminAuthAt),
      authenticate,
      touchAdminSession,
      isAdminSessionValid,
      lockDashboardNow,
      resetFullSession,
    }),
    [
      lastAdminAuthAt,
      isCashierUnlocked,
      authenticate,
      touchAdminSession,
      isAdminSessionValid,
      lockDashboardNow,
      resetFullSession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
