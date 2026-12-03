import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useAuth } from '../context/useAuth'

export default function AdminReauthModal() {
  const { authenticate } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const result = authenticate(password)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setPassword('')
    setError('')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reauth-modal-title"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-bg-app/95 p-5 backdrop-blur-md"
    >
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/kasir')}
          className="shadow-soft inline-flex items-center gap-1 rounded-full bg-surface px-3.5 py-2 text-[12px] font-semibold text-text-muted transition hover:text-text-main"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Kasir</span>
        </button>
        <span className="rounded-full bg-surface-tint px-3 py-1.5 text-[12px] font-semibold text-primary-dark">
          Sesi Admin
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center py-6">
        <div className="shadow-float flex w-full flex-col gap-5 rounded-[24px] bg-surface p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-tint text-primary-dark">
            <LockKeyhole className="h-7 w-7" />
          </div>

          <div className="flex flex-col gap-1">
            <h2
              id="reauth-modal-title"
              className="text-[22px] leading-[28px] font-bold text-text-main"
            >
              Verifikasi Password Ulang
            </h2>
            <p className="text-[13px] font-medium text-text-muted">
              Akses Dashboard terkunci setelah lebih dari 5 menit di Mode Kasir.
              Masukkan password stand untuk kembali membuka Dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="relative flex items-center">
              <input
                id="reauth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Masukkan password stand"
                autoFocus
                className="w-full rounded-[16px] border border-outline-variant bg-bg-app px-11 py-3 text-center text-[15px] font-bold text-text-main placeholder:font-medium placeholder:text-text-muted/60 transition focus:border-primary-dark focus:ring-2 focus:ring-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                }
                className="absolute right-3 text-text-muted transition hover:text-text-main"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-[16px] bg-error-surface px-3 py-2 text-[12px] font-semibold text-on-error-surface"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!password}
              className="shadow-soft w-full rounded-full bg-primary py-3.5 text-[14px] font-semibold text-on-primary transition hover:bg-primary-light active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Buka Dashboard
            </button>
          </form>
        </div>
      </div>

      <footer className="mx-auto w-full max-w-md text-center">
        <span className="text-[12px] font-semibold text-text-muted">
          © 2026 RuCash • Developed by Azzam Khalifatulhaq
        </span>
      </footer>
    </div>
  )
}
