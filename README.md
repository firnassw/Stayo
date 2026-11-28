<div align="center">

<img src="./src/app/icon.svg" alt="Stayo Logo" width="68" height="68" />

# Stayo — Guesthouse Reservation & Operations System

**Sistem informasi pemesanan kamar dan operasional penginapan *full-stack* untuk Stayo Yogyakarta (7 Pintu, dekat Malioboro & Stasiun Lempuyangan).**

[![Live App](https://img.shields.io/badge/Live_Production-stayo--zeta.vercel.app-111111?style=for-the-badge&logo=vercel&logoColor=F7FA8C)](https://stayo-zeta.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.4-111111?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-111111?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-111111?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com)
[![Turso](https://img.shields.io/badge/Database-Turso_libSQL-111111?style=for-the-badge&logo=sqlite&logoColor=4FF8D2)](https://turso.tech)
[![Midtrans](https://img.shields.io/badge/Payment-Midtrans_Snap-111111?style=for-the-badge)](https://midtrans.com)

<br />

<img src="./public/images/kamar-1.jpg" alt="Stayo Yogyakarta Boutique Guesthouse" width="760" style="border-radius: 16px;" />

</div>

---

## Ringkasan Proyek

**Stayo** dirancang untuk menggantikan pencatatan manual berbasis pesan WhatsApp dan spreadsheet pada penginapan skala butik menjadi satu platform web responsif yang menghubungkan **Tamu**, **Penjaga Meja Depan**, **Petugas Kebersihan**, dan **Pemilik** secara *real-time*.

Dengan mengusung bahasa visual **"Pintu Hangat"** (Warm Ivory `#FBF7EF`, Charcoal `#111111`, dan aksen Lime `#F7FA8C`), aplikasi ini menghadirkan pengalaman reservasi langsung (*direct booking*) tanpa komisi pihak ketiga sekaligus menjaga keteraturan operasional harian dari check-in hingga laporan keuangan bulanan.

---

## Sorotan Rekayasa (*Engineering Highlights*)

- **Transaksi Anti-Bentrok Atomik (`FR-008`)**  
  Pemesanan online maupun *walk-in* dieksekusi dalam transaksi tulis terisolasi (`client.transaction("write")`) untuk memeriksa tumpang tindih rentang tanggal (`tgl_checkin < checkOut AND tgl_checkout > checkIn`), mencegah *double booking* di bawah kondisi bersamaan (*race condition*).
- **Kunci Waktu Otomatis 10 Menit (`batas_bayar`)**  
  Kamar dikunci sementara saat tamu melanjutkan ke pembayaran. Jika belum lunas setelah 10 menit, fungsi `expirePendingBookings` otomatis membatalkan pesanan dan membuka kembali ketersediaan pintu tersebut.
- **Mesin Tarif Dinamis & Kalender Musim Libur**  
  Menghitung total biaya secara akurat malam-per-malam berdasarkan tipe kamar (*Kecil Kipas* vs *Keluarga*), jumlah tamu, opsi pendingin (**AC / Non-AC**), dan tumpang tindih kalender **Musim Libur** yang dikelola langsung oleh Pemilik.
- **Integrasi Pembayaran Ketat Midtrans Snap (`R-03`)**  
  Mendukung **QRIS, Virtual Account (BCA, Mandiri, BNI, BRI), dan E-Wallet** melalui Midtrans Snap API. Endpoint `/api/payments/webhook` memverifikasi *signature* `SHA-512(order_id + status_code + gross_amount + serverKey)` secara kriptografis sebelum mengubah status menjadi **Lunas**.
- **Keamanan Autentikasi Produksi & Verifikasi Email OTP**  
  - Hashing kata sandi menggunakan `crypto.scryptSync` (salt unik per pengguna) dan perbandingan `crypto.timingSafeEqual`.  
  - Sesi login memakai cookie `HttpOnly` bertanda tangan **HMAC-SHA256**.  
  - Registrasi tamu mewajibkan verifikasi **OTP 6 digit** via Gmail SMTP (`nodemailer`, masa berlaku 10 menit) serta dilengkapi alur **Lupa Kata Sandi (`/lupa-sandi`)**.
- **Arsitektur Hybrid Cloud / Lokal**  
  Menggunakan `@libsql/client/web` + **Cloudinary** *(signed SHA-1 upload)* di lingkungan serverless Vercel, dengan *fallback* otomatis ke database SQLite lokal (`web/data/stayo.db`) dan direktori `public/uploads/` saat dijalankan secara lokal.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    U["Tamu & Staf (Browser Mobile / Desktop)"] --> N["Next.js 16 App Router (Server Components & API Routes)"]
    N -->|Auth HMAC + RBAC| DB[("Turso libSQL Cloud / SQLite Lokal")]
    N -->|Create Snap Token| MT["Midtrans Snap API"]
    MT -->|Webhook SHA-512 Lunas / Gagal| N
    N -->|OTP 6 Digit Verifikasi & Reset| GM["Gmail SMTP (Nodemailer)"]
    N -->|Signed Image Upload| CL["Cloudinary CDN / Local Uploads"]
```

---

## Peran & Alur Fitur (4 Role RBAC)

| Peran | Akses Rute | Kemampuan Utama |
| :--- | :--- | :--- |
| **Tamu** | `/`, `/kamar`, `/kamar/[no]`, `/pesan/[no]`, `/bayar/[kode]`, `/pesanan`, `/pesanan/[kode]` | Cek ketersediaan real-time 7 pintu, rincian harga per malam, booking anti-bentrok, pelunasan Midtrans Snap, Digital Keycard, **Cetak Bukti Pemesanan PDF**, serta pembatalan gratis ≥ 24 jam sebelum check-in `13.00 WIB` (`R-05`). |
| **Penjaga** | `/penjaga`, `/penjaga/ketersediaan`, `/penjaga/pembayaran`, `/penjaga/walk-in`, `/penjaga/checkin`, `/penjaga/perpanjangan`, `/penjaga/refund` | Papan status 7 pintu real-time, monitoring pembayaran gateway (*read-only* sesuai aturan `R-03`), input tamu *walk-in*, check-in wajib lunas + verifikasi KTP fisik tanpa menyimpan NIK (`R-08`), perpanjangan menginap anti-bentrok, dan konfirmasi transfer refund manual. |
| **Petugas Kebersihan** | `/petugas`, `/petugas/kerusakan` | Tampilan *mobile-first* untuk antrean kamar berstatus `Dibersihkan` (target siap `13.00 WIB`) dan pelaporan kerusakan kamar lengkap dengan unggah foto bukti yang otomatis mengunci status kamar menjadi `Diperbaiki`. |
| **Pemilik** | `/pemilik`, `/pemilik/kamar`, `/pemilik/perbaikan`, `/pemilik/laporan`, `/pemilik/staf` | Ringkasan KPI keuangan, CRUD kamar & unggah foto kamar, editor tarif harian/libur, kalender musim libur, tindak lanjut perbaikan, manajemen akun staf (Penjaga & Petugas), serta laporan keuangan & okupansi dengan ekspor **Excel (`.csv`)** dan **PDF**. |

---

## Skema Basis Data Relasional (9 Tabel)

| Tabel | Peran dalam Sistem |
| :--- | :--- |
| `pengguna` | Menyimpan akun 4 peran (`TAMU`, `PENJAGA`, `PETUGAS`, `PEMILIK`) beserta status `email_verified`. |
| `otp_tokens` | Menyimpan kode OTP 6 digit (`VERIFY_EMAIL` & `RESET_PASSWORD`) dengan masa kedaluwarsa 10 menit. |
| `tipe_kamar` | Master tipe kamar (*Kecil (Kipas)* maks. 2 tamu, *Keluarga* maks. 5 tamu). |
| `tarif` | Matriks tarif berdasarkan tipe kamar, opsi AC/Non-AC, rentang jumlah tamu, harga biasa, dan harga musim libur. |
| `musim_libur` | Rentang tanggal periode liburan yang otomatis memengaruhi kalkulasi tarif malam menginap. |
| `kamar` | Inventori pintu kamar (`01`–`07`), lantai, foto URL, dan status siklus hidup (`Tersedia`, `Dipesan`, `Ditempati`, `Dibersihkan`, `Diperbaiki`). |
| `pemesanan` | Data reservasi *Online* dan *Walk-in*, batas waktu bayar 10 menit, total tagihan, dan status pemesanan. |
| `pembayaran` | Catatan transaksi pelunasan, perpanjangan, dan refund (*gateway* maupun antrean transfer rekening manual). |
| `kerusakan` | Laporan kerusakan dari Petugas Kebersihan beserta foto bukti dan status penyelesaian Pemilik. |

---

## Struktur Direktori

```text
├── public/
│   ├── images/                 # Aset foto properti & kamar Stayo Yogyakarta
│   └── uploads/                # Direktori unggahan lokal (fallback mode lokal)
├── src/
│   ├── app/
│   │   ├── api/                # 21+ REST API Route Handlers (Auth, Bookings, Midtrans, Penjaga, Petugas, Pemilik, Upload, Health)
│   │   ├── bayar/[kode]/       # Halaman instruksi & redirect pembayaran Midtrans Snap
│   │   ├── kamar/              # Katalog kamar tersedia & detail kalkulasi tarif
│   │   ├── login/ & register/  # Autentikasi produksi + verifikasi OTP 6 digit
│   │   ├── lupa-sandi/         # Pemulihan kata sandi berbasis OTP Email
│   │   ├── pemilik/            # Dashboard eksekutif, CRUD kamar/tarif, perbaikan, laporan Excel/PDF, & staf
│   │   ├── penjaga/            # Operasional meja depan (walk-in, check-in/out, perpanjangan, refund)
│   │   ├── pesan/[no]/         # Checkout reservasi & proteksi double-booking
│   │   ├── pesanan/            # Riwayat tamu, Digital Keycard, E-Tiket PDF & pembatalan
│   │   └── petugas/            # Antrean kebersihan & lapor kerusakan mobile-first
│   ├── components/             # Komponen UI modular (Navbar, SevenDoorsPanel, StatusPill, Printable Receipt)
│   └── lib/                    # Auth HMAC/scrypt, Turso/libSQL client, OTP manager, Mailer, Midtrans, Pricing Engine
├── .env.example                # Template seluruh Environment Variables produksi
├── Dockerfile                  # Konfigurasi container opsional untuk deployment berbasis Docker
└── next.config.ts              # Konfigurasi Next.js & external package @libsql/client
```

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js **v20+** (disarankan v22/v24 LTS)
- Akun Gmail dengan **App Password** aktif (untuk OTP email)
- Akun **Midtrans Sandbox** (untuk uji pembayaran)

### Langkah Instalasi

1. **Clone repository & pasang dependensi**
   ```bash
   git clone https://github.com/firnassw/Stayo.git
   cd Stayo
   npm install
   ```

2. **Siapkan `.env.local`**
   ```bash
   cp .env.example .env.local
   ```
   Isi variabel berikut di `.env.local` (biarkan `TURSO_*` dan `CLOUDINARY_*` kosong jika ingin memakai SQLite & folder upload lokal):
   - `STAYO_AUTH_SECRET`: string acak minimal 32 karakter
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: akun **Pemilik** awal yang otomatis dibuat saat database masih kosong
   - `SMTP_USER` & `SMTP_APP_PASSWORD`: akun Gmail pengirim & App Password 16 huruf
   - `MIDTRANS_SERVER_KEY` & `MIDTRANS_CLIENT_KEY`: kunci Midtrans Sandbox/Production

3. **Jalankan server development**
   ```bash
   npm run dev
   ```
   Buka **[http://localhost:3000](http://localhost:3000)**. Login sebagai Pemilik memakai `ADMIN_EMAIL` di `/login`, lalu buka menu **Staf (`/pemilik/staf`)** untuk membuat akun Penjaga dan Petugas Kebersihan.

---

## Environment Variables & Deploy ke Vercel

| Variabel | Wajib di Vercel | Keterangan |
| :--- | :---: | :--- |
| `STAYO_AUTH_SECRET` | Ya | Kunci penandatanganan cookie sesi HMAC-SHA256. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Ya | Kredensial Pemilik awal saat database pertama kali diinisialisasi. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Ya | URL (`libsql://...`) & token *Read/Write* dari [Turso](https://turso.tech). |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Ya | Kredensial [Cloudinary](https://cloudinary.com) untuk penyimpanan foto kamar & kerusakan. |
| `SMTP_USER`, `SMTP_APP_PASSWORD`, `SMTP_FROM_NAME` | Ya | Kredensial Gmail SMTP untuk pengiriman OTP verifikasi email & reset kata sandi. |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` | Ya | Kredensial [Midtrans](https://dashboard.midtrans.com) (`false` untuk Sandbox, `true` untuk Production). |

Setelah deploy di **Vercel**, daftarkan endpoint berikut di **Midtrans Dashboard → Settings → Payment → Payment Notification URL**:

```text
https://<domain-vercel-anda>.vercel.app/api/payments/webhook
```

Untuk memeriksa status koneksi database produksi kapan saja, kunjungi `GET /api/health`.

---

<div align="center">

Dibangun untuk **Stayo Yogyakarta** · Dikembangkan oleh [@firnassw](https://github.com/firnassw)

</div>
