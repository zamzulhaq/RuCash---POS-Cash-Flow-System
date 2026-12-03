import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import ConnectionStatusBadge from '../components/ConnectionStatusBadge'
import StandSetupTab from '../components/dashboard/StandSetupTab'
import {
  DEFAULT_STAND_PROFILE,
  subscribeStandProfile,
} from '../lib/firestoreService'

export default function SetupOnboardingPage() {
  const navigate = useNavigate()
  const [standProfile, setStandProfile] = useState(DEFAULT_STAND_PROFILE)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const unsub = subscribeStandProfile(
      (data) => {
        setStandProfile(data)
        setIsLoading(false)
      },
      () => setIsLoading(false),
    )
    return () => unsub()
  }, [])

  return (
    <div className="min-h-dvh bg-[#F4F7FC] pb-12">
      <header className="rucash-hero-gradient rounded-b-[32px] px-5 pt-6 pb-8 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
        <div className="mx-auto max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#3B82F6] shadow-xs backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <span>RuCash • Onboarding Stand</span>
            </span>
            <ConnectionStatusBadge />
          </div>

          <div className="mt-5">
            <span className="inline-block rounded-full bg-[#3B82F6] px-3 py-1 text-[11px] font-semibold text-white">
              Langkah 1 dari 1
            </span>
            <h1 className="mt-2.5 text-[24px] leading-[1.3] font-semibold text-[#0F172A]">
              Langkah Awal: Lengkapi Identitas &amp; Modal Stand
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#526077]">
              Isi identitas stand dan modal awal sebelum membuka Dashboard dan
              Mesin Kasir. Data ini bisa diubah kapan saja melalui menu{' '}
              <strong className="text-[#0F172A]">Setup</strong>.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 pt-5">
        <StandSetupTab
          standProfile={standProfile}
          isLoading={isLoading}
          requireIdentity
          submitLabel="Simpan & Masuk ke Dashboard →"
          onSaved={() => navigate('/dashboard', { replace: true })}
        />
      </main>
    </div>
  )
}
