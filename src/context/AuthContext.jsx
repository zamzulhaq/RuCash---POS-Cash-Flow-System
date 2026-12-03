import { useCallback, useMemo, useState } from 'react'
import {
  ADMIN_AUTH_STORAGE_KEY,
  ADMIN_GRACE_PERIOD_MS,
  AuthContext,
  CASHIER_UNLOCKED_STORAGE_KEY,
  ENTERED_CASHIER_STORAGE_KEY,
} from './useAuth'

const EXPECTED_PASSWORD = import.meta.env.VITE_STAND_PASSWORD || 'ruhana2026'

function readTimestamp(key) {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(key)
  if (!raw) return null
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function readIsCashierUnlocked() {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(CASHIER_UNLOCKED_STORAGE_KEY) === 'true'
}

export function AuthProvider({ children }) {
  const [lastAdminAuthAt, setLastAdminAuthAt] = useState(() =>
    readTimestamp(ADMIN_AUTH_STORAGE_KEY),
  )
  const [isCashierUnlocked, setIsCashierUnlocked] = useState(
    readIsCashierUnlocked,
  )
  const [enteredCashierAt, setEnteredCashierAt] = useState(() =>
    readTimestamp(ENTERED_CASHIER_STORAGE_KEY),
  )

  const isAuthenticated = Boolean(lastAdminAuthAt)

  const verifyPassword = useCallback((passwordInput) => {
    if (passwordInput !== EXPECTED_PASSWORD) {
      return {
        ok: false,
        error: 'Password stand tidak sesuai. Silakan periksa kembali.',
      }
    }
    return { ok: true }
  }, [])

  const authenticate = useCallback(
    (passwordInput) => {
      const check = verifyPassword(passwordInput)
      if (!check.ok) return check

      const now = Date.now()
      window.localStorage.setItem(ADMIN_AUTH_STORAGE_KEY, String(now))
      window.localStorage.setItem(CASHIER_UNLOCKED_STORAGE_KEY, 'true')
      window.localStorage.removeItem(ENTERED_CASHIER_STORAGE_KEY)

      setLastAdminAuthAt(now)
      setIsCashierUnlocked(true)
      setEnteredCashierAt(null)

      return { ok: true }
    },
    [verifyPassword],
  )

  // Dipanggil saat masuk ke /kasir; tidak menimpa jika sudah tercatat (aman saat refresh di /kasir)
  const markEnteredCashier = useCallback(() => {
    const existing = readTimestamp(ENTERED_CASHIER_STORAGE_KEY)
    if (existing) {
      setEnteredCashierAt(existing)
      return existing
    }
    const now = Date.now()
    window.localStorage.setItem(ENTERED_CASHIER_STORAGE_KEY, String(now))
    setEnteredCashierAt(now)
    return now
  }, [])

  // Dipanggil saat kembali ke /dashboard dalam <= 5 menit sehingga timer berhenti
  const clearCashierTimer = useCallback(() => {
    window.localStorage.removeItem(ENTERED_CASHIER_STORAGE_KEY)
    setEnteredCashierAt(null)
  }, [])

  // No-op untuk kompatibilitas komponen yang masih memanggil touchAdminSession
  const touchAdminSession = useCallback(() => {}, [])

  // True hanya jika pernah masuk /kasir dan durasi sejak masuk > 5 menit
  const needsAdminReauth = useCallback(() => {
    const ts = readTimestamp(ENTERED_CASHIER_STORAGE_KEY) ?? enteredCashierAt
    if (!ts) return false
    return Date.now() - ts > ADMIN_GRACE_PERIOD_MS
  }, [enteredCashierAt])

  // Kunci manual Dashboard dari tab Setup (kasir tetap bisa dibuka)
  const lockDashboardNow = useCallback(() => {
    const expiredTimestamp = Date.now() - (ADMIN_GRACE_PERIOD_MS + 60_000)
    window.localStorage.setItem(
      ENTERED_CASHIER_STORAGE_KEY,
      String(expiredTimestamp),
    )
    setEnteredCashierAt(expiredTimestamp)
  }, [])

  // Keluar penuh kembali ke /login
  const resetFullSession = useCallback(() => {
    window.localStorage.removeItem(ADMIN_AUTH_STORAGE_KEY)
    window.localStorage.removeItem(CASHIER_UNLOCKED_STORAGE_KEY)
    window.localStorage.removeItem(ENTERED_CASHIER_STORAGE_KEY)
    setLastAdminAuthAt(null)
    setIsCashierUnlocked(false)
    setEnteredCashierAt(null)
  }, [])

  const value = useMemo(
    () => ({
      lastAdminAuthAt,
      isCashierUnlocked,
      enteredCashierAt,
      isAuthenticated,
      hasInitialAuth: isAuthenticated,
      verifyPassword,
      authenticate,
      markEnteredCashier,
      clearCashierTimer,
      touchAdminSession,
      needsAdminReauth,
      lockDashboardNow,
      resetFullSession,
    }),
    [
      lastAdminAuthAt,
      isCashierUnlocked,
      enteredCashierAt,
      isAuthenticated,
      verifyPassword,
      authenticate,
      markEnteredCashier,
      clearCashierTimer,
      touchAdminSession,
      needsAdminReauth,
      lockDashboardNow,
      resetFullSession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
