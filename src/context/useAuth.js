import { createContext, useContext } from 'react'

export const ADMIN_AUTH_STORAGE_KEY = 'lastAdminAuthAt'
export const CASHIER_UNLOCKED_STORAGE_KEY = 'isCashierUnlocked'
export const ENTERED_CASHIER_STORAGE_KEY = 'enteredCashierAt'
export const ADMIN_GRACE_PERIOD_MS = 5 * 60 * 1000 // 5 menit di /kasir

export const AuthContext = createContext(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider')
  }
  return ctx
}
