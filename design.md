# DESIGN.md — RuCash Design System (Fresh Lime & Sage Minimalist)
**Aesthetic Direction:** Minimalist Soft-Surface, Fresh Lime & Sage, Airy & Mobile-First
**Target Device:** Mobile (iOS/Android) — Single Column (`max-w-md` / `max-w-xl`)

---

## 1. Color Tokens
- **Background Utama (`bg-app`):** `#F4F7F2` (Soft mint-cream)
- **Primary Brand (`primary`):** `#A6F46E` (Fresh lime — tombol aksi utama, kartu sorotan, tombol tengah Kasir)
- **On Primary (`on-primary`):** `#18181B` (Teks kontras di atas warna primary)
- **Primary Light / Dark:** `#C4F89B` (hover) / `#3C7A14` (teks aksen & label positif)
- **Dark Surface (`dark-surface`):** `#1E1F23` (Pil aktif navigasi, floating cart bar, tombol aksi sekunder pekat)
- **Surface / Card (`surface`):** `#FFFFFF` (Putih bersih dengan whisper-soft shadow)
- **Surface Tints:**
  - Sage Tint (`surface-tint`): `#E8F1E2` (badge stok, ikon Milik Stand)
  - Pastel Lavender (`surface-lavender`): `#F3EFFA` (badge Barang Titipan, ikon modal)
  - Soft Aqua (`surface-aqua`): `#E7F4F6` (aksen dekoratif & kategori minuman)
- **Teks Utama (`text-main`):** `#18181B`
- **Teks Sekunder (`text-muted`):** `#5E646E`
- **Outline / Variant:** `#D4DCD0` / `#E5EBE2`
- **Semantic Success:** `#16A34A` (`success-surface`: `#DCFCE7`, `on-success-surface`: `#14532D`)
- **Semantic Error:** `#DC2626` (`error-surface`: `#FEE2E2`, `on-error-surface`: `#7F1D1D`)

---

## 2. Tipografi
- **Font Family:** `Plus Jakarta Sans` (500, 600, 700, 800) dengan `tabular-nums` untuk seluruh nominal Rupiah, stok, dan countdown sesi.
- **Display Large:** `28px` ExtraBold (`800`), Line-height `34px`.
- **Headline Large:** `22px` Bold (`700`), Line-height `28px`.
- **Title Large / Medium:** `18px` / `15px` Bold (`700`).
- **Body Medium / Small:** `14px` / `12px` Medium (`500`).
- **Label Large / Small:** `14px` / `12px` SemiBold (`600`).

---

## 3. Komponen Utama & Tata Letak
- **Cards (`rounded-card`):** Border-radius `24px`, Background `#FFFFFF`, Shadow `0 4px 20px rgba(24, 24, 27, 0.04)`.
- **Inputs (`rounded-md`):** Border-radius `16px`, Background `#F4F7F2`, Border `1px solid #E5EBE2`, fokus ring `#A6F46E`.
- **Pill Buttons & Badges (`rounded-pill`):** Border-radius `9999px` (Fully rounded).
- **Bottom Sheet (`rounded-t-header`):** Border-radius `28px` di sudut atas dengan drag handle dan shadow `0 12px 28px rgba(24, 24, 27, 0.14)`.
- **Fixed Bottom Navigation Bar (`pb-safe`):** Navigasi bawah tetap di `/dashboard` dengan 5 slot (`Home`, `Produk`, tombol tengah menonjol **Elevated FAB `Kasir`**, `Laporan`, `Setup`) serta pil aktif charcoal (`#1E1F23`).
- **Stepper Kartu Produk `/kasir`:** Tombol `＋ Tambah` berubah menjadi stepper `− [qty] ＋` langsung di kartu produk depan saat `qty >= 1`, dengan validasi batas stok real-time.
- **Onboarding Screen (`/setup`):** Layar penuh bersih setelah Gate Password bila profil stand belum lengkap.
