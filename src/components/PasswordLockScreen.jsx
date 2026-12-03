import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import {
  getStandProfileOnce,
  isStandProfileComplete,
} from '../lib/firestoreService'
import ConnectionStatusBadge from './ConnectionStatusBadge'

export default function PasswordLockScreen() {
  const { authenticate } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isCheckingProfile, setIsCheckingProfile] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isCheckingProfile) return

    const result = authenticate(password)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
    setIsCheckingProfile(true)

    try {
      const profile = await getStandProfileOnce()
      if (!isStandProfileComplete(profile)) {
        navigate('/setup', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch {
      navigate('/dashboard', { replace: true })
    } finally {
      setIsCheckingProfile(false)
    }
  }

  return (
    <div className="rucash-hero-gradient flex min-h-dvh flex-col justify-between px-5 py-6">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[12px] font-semibold text-[#0F172A] shadow-sm backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-[#3B82F6]" />
          <span>RuCash POS</span>
        </div>
        <ConnectionStatusBadge />
      </header>

      <main className="mx-auto my-auto w-full max-w-md py-8">
        <div className="rucash-card border border-white/80 p-7 sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6] shadow-inner">
              <LockKeyhole className="h-7 w-7" />
            </div>
            <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-medium text-[#3B82F6]">
              Muslimahpreneur Day • BERKAH
            </span>
            <h1 className="text-[24px] leading-[1.3] font-semibold text-[#0F172A]">
              Masuk ke Stand RuCash
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#526077]">
              Masukkan password stand untuk membuka Pusat Kontrol Dashboard dan
              mengaktifkan Mesin Kasir.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="stand-password"
                className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
              >
                Password Stand
              </label>
              <div className="relative">
                <input
                  id="stand-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Masukkan password stand..."
                  autoComplete="current-password"
                  autoFocus
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3.5 pr-12 text-[14px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? 'Sembunyikan password'
                      : 'Tampilkan password'
                  }
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {error && (
                <p
                  role="alert"
                  className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-600"
                >
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!password || isCheckingProfile}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-5 py-3.5 text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition hover:bg-[#2563EB] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {isCheckingProfile ? 'Memeriksa Data Stand...' : 'Buka Aplikasi'}
              </span>
            </button>
          </form>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-md text-center text-[11px] text-[#526077]">
        SMP &amp; SMA Banat Takwin Huffazh • Mode Offline-First PWA
      </footer>
    </div>
  )
}
