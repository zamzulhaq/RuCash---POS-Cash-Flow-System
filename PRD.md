# PRD: POS & Cash Flow System — Muslimahpreneur Day
**nama APK proyek nya**:RuCash 
**Event:** Muslimahpreneur Day – SMP & SMA Banat Takwin Huffazh (Tema: BERKAH)
**Target Pengguna:** Single-Stand (1 Perangkat Kasir & PJ Stand)
**Tech Stack:** React (Vite), Tailwind CSS, React Router, Firebase Cloud Firestore (Offline Persistence), Vite PWA (`vite-plugin-pwa`), `html2pdf.js` / Print CSS.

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

## 2. Routing, Autentikasi & Aturan Sesi (5-Minute Grace Period)
Aplikasi memiliki 2 rute utama dengan mekanisme keamanan berbasis timestamp (`lastAdminAuthAt` di `localStorage`):

1. **Initial Access (Belum Pernah Login):**
   - Membuka root `/` atau rute mana pun saat `lastAdminAuthAt` kosong akan menampilkan **Layar Kunci Password** (`VITE_STAND_PASSWORD`).
   - Setelah password benar: simpan `lastAdminAuthAt = Date.now()`, izinkan sesi kasir (`isCashierUnlocked = true`), dan arahkan otomatis ke **`/dashboard`**.
2. **Rute `/dashboard` (Protected Admin & Laporan):**
   - Dapat diakses bebas selama `Date.now() - lastAdminAuthAt <= 5 * 60 * 1000` (5 menit).
   - Setiap interaksi/perpindahan tab di dalam `/dashboard` memperbarui timestamp `lastAdminAuthAt`.
   - Jika pengguna kembali mengakses `/dashboard` setelah lebih dari **5 menit**, sistem memunculkan **Modal Verifikasi Password** terlebih dahulu.
3. **Rute `/kasir` (Operational Mode):**
   - Dapat diakses setelah password awal berhasil dimasukkan.
   - Tidak memiliki batas waktu *timeout* selama berada di rute `/kasir` agar kasir tidak terganggu saat melayani pembeli.

---

## 3. Spesifikasi Fitur per Rute

### A. Rute `/dashboard` (Pusat Kontrol, Setup & Laporan)
Terbagi menjadi 3 tab navigasi internal + tombol utama melayang **"Buka Mesin Kasir →"** (`/kasir`):

1. **Tab 1: Setup Stand & Modal**
   - Identitas Stand: Nama Stand, Kelas, Penanggung Jawab (PJ), Petugas Kasir.
   - Modal Kembalian Awal (`Rp`): Uang receh tunai awal di laci kasir *(menambah Saldo Akhir Kas fisik, namun TIDAK dihitung sebagai Pendapatan/Keuntungan)*.
   - Biaya Operasional: Modal Dekorasi (`Rp`) dan Modal Jualan (`Rp`).
2. **Tab 2: Master Produk (Milik Stand & Titipan)**
   - Tambah/Edit/Hapus produk dengan field:
     - Nama Produk
     - Tipe: `Milik Stand` atau `Barang Titipan`
     - Nama Pemilik / Penitip *(otomatis Nama Stand jika Milik Stand)*
     - Stok Awal (`pcs`)
     - Harga Modal / Setor ke Penitip per pcs (`Rp`)
     - Harga Jual per pcs (`Rp`) — *menampilkan preview margin/laba per pcs*.
3. **Tab 3: Laporan Cash Flow & Export PDF**
   - **Ringkasan Keuangan Real-Time:**
     - `Total Pemasukan` = Total pendapatan dari transaksi `completed`.
     - `Total Pengeluaran` = `Modal Dekorasi + Modal Jualan + Total Setoran Barang Titipan` *(dihitung dari `Barang Riil Terjual × Harga Setor Penitip` khusus barang titipan)*.
     - `Keuntungan Bersih` = `Total Pemasukan - Total Pengeluaran`.
     - `Saldo Akhir Kas (Uang Fisik di Laci)` = `Modal Kembalian Awal + Total Pemasukan - Total Pengeluaran`.
   - **Tabel Rekapitulasi Penjualan & Cash Flow:** Otomatis terisi sesuai struktur **Format Laporan Cash Flow Market Day**.
   - **Daftar Barang Tidak Terjual (Sisa):** Dihitung otomatis (`Stok Awal - Barang Riil Terjual`) dan dikelompokkan per Nama Penitip untuk pengembalian barang.
   - **Input Evaluasi Akhir Acara:** Kolom input manual untuk *Pembagian Keuntungan* (dicatat sebagai catatan distribusi laba akhir tanpa mengurangi nilai Keuntungan Bersih), *Kendala selama berjualan*, dan *Catatan lainnya*.
   - **Aksi Data:**
     - **Cetak / Simpan PDF Laporan:** Menghasilkan dokumen A4 siap cetak dengan kop *MUSLIMAHPRENEUR DAY – SMP & SMA BANAT TAKWIN HUFFAZH (Tema: BERKAH)* dan kolom tanda tangan *Petugas Kasir, Penanggung Jawab Stand, Mu'allimah*.
     - **Backup Data (.json):** Unduh salinan lokal seluruh data.
     - **Arsipkan & Reset Acara Baru:** Mengunduh arsip JSON otomatis lalu mengosongkan transaksi dan stok untuk acara berikutnya (dengan konfirmasi ganda).

### B. Rute `/kasir` (Mesin Kasir Murni — Bebas Distraksi)
1. **Header Minimalis:**
   - Kiri: Tombol kecil `← Dashboard` *(jika keranjang berisi item, tampilkan konfirmasi pengosongan keranjang; jika waktu > 5 menit, arahkan ke verifikasi password)*.
   - Kanan: Tombol ikon **Riwayat Transaksi** + indikator status sinkronisasi (`Online` / `Offline`).
2. **Katalog Produk:**
   - Grid 2 kolom responsif menampilkan nama produk, harga jual, dan badge sisa stok (`Stok Awal - Terjual`). Produk dengan sisa stok `0` otomatis nonaktif (*Habis*).
3. **Keranjang & Kalkulator Pembayaran Tunai (100% Cash):**
   - Floating Cart Bar di bawah layar menampilkan jumlah item dan total harga.
   - Tap **"Bayar"** membuka Bottom Sheet pembayaran dengan tombol pecahan cepat (`Uang Pas`, `Rp 5.000`, `Rp 10.000`, `Rp 20.000`, `Rp 50.000`, `Rp 100.000`) serta input nominal manual.
   - Menampilkan **Uang Kembalian** dalam ukuran besar (`tabular-nums`).
   - Klik **"Selesaikan Transaksi"** menyimpan data ke Firestore dan memperbarui sisa stok.
4. **Modal Riwayat & Void Transaksi:**
   - Menampilkan daftar transaksi hari ini dan tombol **Batalkan (Void)** per transaksi untuk mengembalikan stok produk dan mengecualikannya dari laporan jika kasir salah input.