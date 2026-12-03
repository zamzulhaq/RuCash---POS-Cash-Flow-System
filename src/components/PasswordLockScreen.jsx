import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Store,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'
import {
  getStandProfileOnce,
  isStandProfileComplete,
} from '../lib/firestoreService'
import ConnectionStatusBadge from './ConnectionStatusBadge'

export default function PasswordLockScreen() {
  const { verifyPassword, authenticate } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isCheckingProfile, setIsCheckingProfile] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isCheckingProfile) return

    const check = verifyPassword(password)
    if (!check.ok) {
      setError(check.error)
      return
    }
    setError('')
    setIsCheckingProfile(true)

    try {
      const profile = await getStandProfileOnce()
      const targetRoute = isStandProfileComplete(profile)
        ? '/dashboard'
        : '/setup'
      authenticate(password)
      navigate(targetRoute, { replace: true })
    } catch {
      authenticate(password)
      navigate('/dashboard', { replace: true })
    } finally {
      setIsCheckingProfile(false)
    }
  }

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-6 overflow-hidden bg-bg-app px-5 py-8">
      {/* Organic Geometric Visuals (Fresh Lime & Sage Palette) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-16 -left-14 h-56 w-56 rounded-full bg-surface-tint" />
        <div className="absolute top-12 -right-12 h-40 w-40 rounded-full bg-surface-lavender" />
        <div className="absolute top-28 left-8 h-20 w-20 rounded-full border-4 border-primary/40" />
        <div className="absolute top-20 right-12 h-4 w-4 rounded-full bg-primary" />
        <div className="absolute top-1/2 -right-16 h-48 w-48 rounded-full bg-surface-aqua" />
        <div className="absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-primary/20" />
        <div className="absolute right-6 bottom-14 h-14 w-14 rotate-12 rounded-[24px] border-2 border-outline" />
      </div>

      {/* Top Status & Brand Header */}
      <header className="relative z-10 flex flex-col items-center gap-4 text-center">
        <div className="flex w-full justify-end">
          <ConnectionStatusBadge compact />
        </div>

        <div className="mt-1 flex h-20 w-20 items-center justify-center rounded-full bg-primary/35 p-2.5">
          <div className="shadow-soft flex h-full w-full items-center justify-center rounded-full bg-primary text-on-primary">
            <Store className="h-8 w-8 stroke-[2.2]" />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1">
          <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight text-text-main">
            RuCash
          </h1>
          <p className="text-[14px] font-medium text-text-muted">
            Muslimahpreneur Day • Banat Takwin Huffazh
          </p>
        </div>
      </header>

      {/* Password Card */}
      <main className="relative z-10 flex flex-1 flex-col justify-center">
        <article className="shadow-soft flex flex-col gap-6 rounded-[24px] bg-surface p-6">
          <div className="flex flex-col items-center gap-1 text-center">
            <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-surface-tint px-3 py-1 text-[12px] font-semibold text-primary-dark">
              <Lock className="h-3.5 w-3.5" />
              <span>Tema: BERKAH</span>
            </span>
            <h2 className="text-[22px] leading-[28px] font-bold text-text-main">
              Akses Terkunci
            </h2>
            <p className="text-[14px] font-medium text-text-muted">
              Masukkan password stand untuk memulai
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="stand-password"
                className="text-center text-[12px] font-semibold text-text-muted"
              >
                Password / PIN Stand
              </label>
              <div className="relative flex items-center">
                <input
                  id="stand-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  autoFocus
                  className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-11 py-3.5 text-center text-[18px] font-bold tracking-widest text-text-main placeholder:text-text-muted/50 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? 'Sembunyikan password'
                      : 'Tampilkan password'
                  }
                  className="absolute right-2.5 flex h-9 w-9 items-center justify-center rounded-full text-text-muted transition hover:text-text-main"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center justify-center gap-2 rounded-[16px] bg-error-surface px-4 py-2.5 text-[12px] font-semibold text-on-error-surface"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!password || isCheckingProfile}
              className="shadow-soft inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[14px] font-semibold text-on-primary transition hover:bg-primary-light active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>
                {isCheckingProfile
                  ? 'Memeriksa Data Stand...'
                  : 'Masuk ke Dashboard'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="flex items-center justify-center border-t border-outline-variant pt-3">
            <span className="text-[12px] font-semibold text-primary-dark">
              Mode Offline PWA Siap • Sinkron Otomatis
            </span>
          </div>
        </article>
      </main>

      {/* Footer */}
      <footer className="relative z-10 flex flex-col gap-1 text-center">
        <p className="text-[12px] font-medium text-text-muted">
          Data tersimpan aman di perangkat lokal
        </p>
        <p className="text-[12px] font-semibold text-text-muted">
          © 2026 RuCash • Developed by Azzam Khalifatulhaq
        </p>
      </footer>
    </div>
  )
}
