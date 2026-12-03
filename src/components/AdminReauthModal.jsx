import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Lock, ShieldAlert } from 'lucide-react'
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-5 backdrop-blur-md"
    >
      <div className="rucash-card w-full max-w-sm border border-white/90 p-6 sm:p-7">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#3B82F6]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2
            id="reauth-modal-title"
            className="text-[18px] font-semibold text-[#0F172A]"
          >
            Verifikasi Sesi Dashboard
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#526077]">
            Sesi admin telah melebihi 5 menit. Masukkan kembali password stand
            untuk melanjutkan di Dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reauth-password"
              className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
            >
              Password Stand
            </label>
            <div className="relative">
              <input
                id="reauth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Masukkan password stand..."
                autoFocus
                className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 pr-11 text-[14px] text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#3B82F6] focus:bg-white focus:ring-4 focus:ring-[#3B82F6]/15 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                }
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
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
            disabled={!password}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-4 py-3 text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition hover:bg-[#2563EB] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            <span>Verifikasi &amp; Lanjutkan</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/kasir')}
            className="flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-medium text-[#526077] transition hover:bg-slate-50 hover:text-[#0F172A]"
          >
            <span>Kembali ke Mode Kasir</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  )
}
