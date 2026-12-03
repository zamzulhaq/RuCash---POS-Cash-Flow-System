# PRD: POS & Cash Flow System — Muslimahpreneur Day
**nama APK proyek nya**:RuCash 
**Event:** Muslimahpreneur Day – SMP & SMA Banat Takwin Huffazh (Tema: BERKAH)
**Target Pengguna:** Single-Stand (1 Perangkat Kasir & PJ Stand)
**Tech Stack:** React (Vite), Tailwind CSS, React Router, Firebase Cloud Firestore (Offline Persistence), Vite PWA (`vite-plugin-pwa`), `pdf-lib` + Print CSS.

---

## 1. Arsitektur Data & Sinkronisasi (Hybrid Online-Offline)
- **Database:** Firebase Cloud Firestore dengan `persistentLocalCache` (`persistentSingleTabManager`) untuk efisiensi penyimpanan lokal di satu perangkat.
- **Offline-First PWA:** Dikonfigurasi menggunakan `vite-plugin-pwa` agar seluruh aset aplikasi (HTML/JS/CSS) tersimpan di *cache* browser HP. Jika WiFi mati di tengah acara, aplikasi tetap dapat dibuka/di-refresh dan transaksi tetap berjalan normal melalui antrean IndexedDB lokal, lalu otomatis tersinkronisasi ke Firestore saat koneksi kembali.
- **Firestore Security Rules:** Akses baca/tulis terbuka untuk koleksi tunggal proyek ini (karena autentikasi ditangani oleh gerbang password aplikasi).
- **Struktur Koleksi Firestore:**
  - `stand_profile/main`: Identitas stand, modal kembalian awal, biaya dekorasi, biaya jualan, catatan evaluasi, dan pembagian keuntungan akhir.
  - `products/{productId}`: Daftar produk, kategori kepemilikan (`stand` / `consignment`), nama pemilik/penitip, stok awal, harga modal/setor penitip, dan harga jual.
  - `transactions/{txId}`: Riwayat penjualan tunai (`items`, `totalAmount`, `cashReceived`, `changeAmount`, `status: 'completed' | 'voided'`, `createdAt`).

---

## 2. Routing, Autentikasi & Aturan Sesi (5-Minute Cashier Grace Period)
Aplikasi memiliki 4 rute utama (`/login`, `/setup`, `/dashboard`, `/kasir`) dengan redirect eksplisit untuk pengguna anonim:

1. **Rute `/login` (Initial Access / Gate Password):**
   - Pengguna anonim yang membuka `/`, `/dashboard`, `/setup`, atau `/kasir` sebelum login otomatis di-redirect ke **`/login`** (`PasswordLockScreen`).
   - Setelah password (`VITE_STAND_PASSWORD`) benar: simpan `lastAdminAuthAt = Date.now()`, izinkan sesi kasir (`isCashierUnlocked = true`), lalu cek dokumen `stand_profile/main`:
     - Jika `standName` atau `pjName`/`picName` masih kosong → arahkan otomatis ke **`/setup`** (Onboarding Wajib).
     - Jika sudah terisi → arahkan otomatis ke **`/dashboard`**.
2. **Rute `/setup` (Onboarding Identitas & Modal Stand):**
   - Dilindungi oleh autentikasi password dan bebas timeout selama berada di dalam halaman ini.
   - Menampilkan form identitas stand & modal awal secara penuh dengan tombol utama **"Simpan & Masuk ke Dashboard →"**.
3. **Rute `/dashboard` (Protected Admin & Laporan — Bebas Timeout):**
   - Selama berada di dalam `/dashboard`, **tidak ada batas waktu timeout**.
   - Jika profil stand belum lengkap, otomatis dialihkan ke `/setup`.
4. **Rute `/kasir` (Operational Mode & Pemicu Timer 5 Menit):**
   - Hanya dapat diakses setelah login melalui `/login`.
   - Saat memasuki `/kasir`, sistem mencatat `enteredCashierAt = Date.now()`.
   - Selama berada di `/kasir`, kasir bebas bertransaksi **tanpa timeout**.
   - Saat kembali ke `/dashboard` (klik `← Dashboard`):
     - Jika durasi di `/kasir` **≤ 5 menit** → langsung masuk `/dashboard` dan timer dihentikan.
     - Jika durasi di `/kasir` **> 5 menit** → sistem memunculkan **Modal Verifikasi Password Ulang** (`AdminReauthModal`) terlebih dahulu sebelum membuka `/dashboard`.

---

## 3. Spesifikasi Fitur per Rute

### A. Rute `/dashboard` (Pusat Kontrol, Setup & Laporan)
Menggunakan **Fixed Bottom Navigation Bar** (`pb-safe`) dengan 4 menu tab + 1 tombol aksi tengah menonjol (**Elevated FAB: Kasir → `/kasir`**):

1. **Tab `Home` (Ringkasan Dashboard):**
   - **2 Kartu Hero:** `Saldo Akhir Kas (Uang Fisik Laci)` dan `Keuntungan Bersih` (aksen emerald).
   - **3 Metrik Sekunder:** `Total Pemasukan (Omzet)`, `Setoran Barang Titipan`, dan `Total Sisa Stok`.
   - **Pintasan Cepat:** `+ Tambah Produk` dan `Unduh PDF Laporan Resmi`.
   - **Transaksi Terakhir:** Ringkasan 3 transaksi `completed` terbaru.
2. **Tab `Produk` (Master Produk — Milik Stand & Titipan):**
   - Tambah/Edit/Hapus produk dengan field:
     - Nama Produk
     - Tipe: `Milik Stand` atau `Barang Titipan`
     - Nama Pemilik / Penitip *(otomatis Nama Stand jika Milik Stand)*
     - Stok Awal (`pcs`)
     - Harga Modal / Setor ke Penitip per pcs (`Rp`)
     - Harga Jual per pcs (`Rp`) — *menampilkan preview margin/laba per pcs*.
3. **Tombol Tengah Menonjol (`Kasir`):**
   - Tombol bundar terangkat (Elevated FAB) di tengah Bottom Navbar untuk akses instan ke `/kasir`.
4. **Tab `Laporan` (Laporan Cash Flow & Export PDF):**
   - **Ringkasan Keuangan Real-Time:**
     - `Total Pemasukan` = Total pendapatan dari transaksi `completed`.
     - `Total Pengeluaran` = `Modal Dekorasi + Modal Jualan + Total Setoran Barang Titipan` *(dihitung dari `Barang Riil Terjual × Harga Setor Penitip` khusus barang titipan)*.
     - `Keuntungan Bersih` = `Total Pemasukan - Total Pengeluaran`.
     - `Saldo Akhir Kas (Uang Fisik di Laci)` = `Modal Kembalian Awal + Total Pemasukan - Total Pengeluaran`.
   - **Tabel Rekapitulasi Penjualan & Cash Flow:** Otomatis terisi sesuai struktur **Format Laporan Cash Flow Market Day**.
   - **Daftar Barang Tidak Terjual (Sisa):** Dihitung otomatis (`Stok Awal - Barang Riil Terjual`) dan dikelompokkan per Nama Penitip untuk pengembalian barang.
   - **Input Evaluasi Akhir Acara:** Kolom input manual untuk *Pembagian Keuntungan* (dicatat sebagai catatan distribusi laba akhir tanpa mengurangi nilai Keuntungan Bersih), *Kendala selama berjualan*, dan *Catatan lainnya*.
   - **Aksi Data:**
     - **Unduh PDF Resmi (Terisi):** Menggunakan `pdf-lib` (100% client-side & offline-ready) untuk mengisi data langsung ke atas `public/template-laporan.pdf` lengkap dengan kop resmi SMP & SMA Takwin Huffazh dan kolom pengesahan 3 tanda tangan (*Petugas Kasir, Penanggung Jawab Stand, Mu'allimah*), ditambah opsi pratinjau cetak (`window.print()`).
     - **Backup Data (.json):** Unduh salinan lokal seluruh data.
     - **Arsipkan & Reset Acara Baru:** Mengunduh arsip JSON otomatis lalu mengosongkan transaksi dan stok untuk acara berikutnya (dengan konfirmasi ganda).
5. **Tab `Setup` (Edit Identitas Stand & Modal):**
   - Identitas Stand: Nama Stand, Kelas, Penanggung Jawab (PJ), Petugas Kasir.
   - Modal Kembalian Awal (`Rp`): Uang receh tunai awal di laci kasir *(menambah Saldo Akhir Kas fisik, namun TIDAK dihitung sebagai Pendapatan/Keuntungan)*.
   - Biaya Operasional: Modal Dekorasi (`Rp`) dan Modal Jualan (`Rp`).

### B. Rute `/kasir` (Mesin Kasir Murni — Bebas Distraksi)
1. **Header Minimalis:**
   - Kiri: Tombol kecil `← Dashboard` *(jika keranjang berisi item, tampilkan konfirmasi pengosongan keranjang; jika waktu > 5 menit, arahkan ke verifikasi password)*.
   - Kanan: Tombol ikon **Riwayat Transaksi** + indikator status sinkronisasi (`Online` / `Offline`).
2. **Katalog Produk (dengan Stepper Langsung):**
   - Grid 2 kolom responsif menampilkan nama produk, harga jual, badge sisa stok (`Stok Awal - Terjual`), serta tombol `＋ Tambah` yang berubah menjadi stepper `− [qty] ＋` langsung di kartu produk depan (dengan validasi ketat tidak melebihi sisa stok). Produk dengan sisa stok `0` otomatis nonaktif (*Habis*).
3. **Keranjang & Kalkulator Pembayaran Tunai (100% Cash):**
   - Floating Cart Bar di bawah layar menampilkan jumlah item dan total harga.
   - Tap **"Bayar"** membuka Bottom Sheet pembayaran dengan tombol pecahan cepat (`Uang Pas`, `Rp 5.000`, `Rp 10.000`, `Rp 20.000`, `Rp 50.000`, `Rp 100.000`) serta input nominal manual.
   - Menampilkan **Uang Kembalian** dalam ukuran besar (`tabular-nums`).
   - Klik **"Selesaikan Transaksi"** menyimpan data ke Firestore dan memperbarui sisa stok.
4. **Modal Riwayat Mutasi, Edit, Void & Hapus Transaksi (Bisa diakses dari `/kasir` & `/dashboard`):**
   - Menampilkan daftar transaksi dengan filter (`Semua`, `Selesai`, `Dibatalkan`).
   - Mendukung **Edit Transaksi** (ubah `qty` item `−`/`＋`, hapus item dalam nota, atau ubah nominal uang diterima; otomatis hitung ulang `totalAmount`, `changeAmount`, dan validasi stok), **Batalkan (Void)**, serta **Hapus Permanen** (dengan konfirmasi singkat untuk mengembalikan stok dan membersihkan kesalahan input).