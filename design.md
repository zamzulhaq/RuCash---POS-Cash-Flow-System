# Design System: Asuransi & Kesehatan App
**Aesthetic Direction:** Soft Glassmorphism, Clean, Friendly
**Target Device:** Mobile (iOS/Android)

## 1. Color Tokens
- **Background Utama:** `#F4F7FC` (Off-white dengan sedikit *tint* biru)
- **Primary Brand (Blue):** `#3B82F6` (Tombol utama, aksen kuat)
- **Gradient Latar Atas:** `linear-gradient(to bottom right, #E0E7FF, #93C5FD, #FFFFFF)`
- **Surface / Card:** `#FFFFFF` (Putih solid untuk kartu dengan *drop shadow* halus)
- **Teks Utama (H1/H2):** `#0F172A` (Slate pekat)
- **Teks Sekunder:** `#64748B` (Slate abu-abu, *perlu sedikit digelapkan untuk aksesibilitas*)
- **Aksen Kategori:**
  - Services Payment: `#EFF6FF` (Bg), `#3B82F6` (Ikon)
  - Services Hospitals: `#F0FDF4` (Bg), `#22C55E` (Ikon)
  - Services Telemed: `#FAF5FF` (Bg), `#A855F7` (Ikon)

## 2. Tipografi
- **Font Family:** `SF Pro Display`, `Inter`, atau `Plus Jakarta Sans` (Sans-serif modern geometris).
- **Heading 1 (Greeting):** `24px` SemiBold, Line-height `1.3`.
- **Heading 2 (Card Titles):** `16px` Medium.
- **Display Number (Premiums):** `28px` Bold, Tabular Nums.
- **Body / Labels:** `13px` Regular.
- **Tag / Small:** `11px` Medium.

## 3. Komponen Utama
- **Cards:** Border-radius `24px`, Background `#FFFFFF`, Shadow `0 4px 20px rgba(0,0,0,0.03)`.
- **Pill Buttons & Tags:** Border-radius `999px` (Fully rounded), Padding `8px 16px`.
- **Map Markers:** Lingkaran bersarang (titik solid di tengah, lingkaran transparan dengan border di luar) untuk memberi efek "denyut/pulse".
- **Bottom Sheet:** Border-radius `32px` di sudut atas, ditarik ke atas (*draggable*).
- **Fixed Bottom Navigation Bar (`pb-safe`):** Navigasi bawah tetap pada `/dashboard` dengan 5 slot (`Home`, `Produk`, tombol tengah menonjol **Elevated FAB `Kasir`**, `Laporan`, `Setup`) dengan latar putih transparan (*backdrop blur*) dan ring `#F4F7FC` pada tombol tengah `#3B82F6`.
- **Onboarding Screen (`/setup`):** Layar penuh bersih setelah Gate Password bila profil stand belum diisi, menggunakan *hero gradient* atas dan kartu formulir `24px`.