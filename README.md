# Stayo — Sistem Informasi Pemesanan & Pengelolaan Penginapan (Yogyakarta)

Aplikasi web *full-stack* responsif untuk pemesanan kamar dan operasional penginapan **Stayo Yogyakarta** dengan 4 peran pengguna (**Tamu**, **Penjaga**, **Petugas Kebersihan**, **Pemilik**) — siap *serverless deploy* gratis di **Vercel + Turso + Cloudinary**.

## Fitur Utama

- **Autentikasi Produksi + Verifikasi OTP Email (Gmail SMTP)**: Pendaftaran tamu membutuhkan verifikasi kode OTP 6 digit yang dikirim langsung melalui Gmail SMTP, dilengkapi fitur **Lupa Kata Sandi (`/lupa-sandi`)** dan **Ganti Kata Sandi**.
- **Pemesanan Online & Walk-in Anti-Bentrok (`FR-008`)**: Transaksi database (`client.transaction("write")`) mencegah dua tamu memesan kamar yang sama pada rentang tanggal tumpang tindih.
- **Kunci Waktu 10 Menit & Payment Gateway Midtrans Snap**: Integrasi resmi ke Midtrans Snap (Sandbox/Production) dengan verifikasi tanda tangan SHA-512 pada webhook `/api/payments/webhook`.
- **Tarif Dinamis & Kalender Musim Libur**: Perhitungan tarif otomatis per malam berdasarkan jumlah tamu, pilihan AC / Non-AC, serta periode musim libur.
- **Kebijakan Pembatalan & Refund 24 Jam (`R-05`)**: Validasi otomatis ≥ 24 jam sebelum check-in (`13.00 WIB`), mendukung antrean refund manual Penjaga.
- **Manajemen Staf & Upload Foto Cloud**: Pemilik dapat menambah/mengedit akun **Penjaga** dan **Petugas Kebersihan** di `/pemilik/staf`, serta mengunggah foto kamar/kerusakan ke **Cloudinary** (saat di Vercel) atau `public/uploads/` (saat lokal).
- **Laporan Keuangan & Ekspor Excel/PDF**: Laporan bulanan di `/pemilik/laporan` dilengkapi rincian transaksi, okupansi per tipe kamar, tombol unduh **Excel (.csv)**, dan cetak **PDF**.

## Teknologi

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 (*Pintu Hangat*), `lucide-react`
- **Database**: Turso Cloud SQLite / libSQL via `@libsql/client` (lokal otomatis fallback ke `web/data/stayo.db`)
- **Storage Foto**: Cloudinary API (lokal otomatis fallback ke `web/public/uploads/`)
- **Email & Payment**: `nodemailer` (Gmail SMTP) & Midtrans Snap API

## Menjalankan Secara Lokal

```bash
npm install
cp .env.example .env.local
# Isi STAYO_AUTH_SECRET, ADMIN_*, SMTP_*, dan MIDTRANS_* (biarkan TURSO_* & CLOUDINARY_* kosong untuk mode lokal)
npm run dev
```

Buka **http://localhost:3000**. Saat database masih kosong, sistem otomatis membuat **1 akun Pemilik** (`ADMIN_EMAIL`) dan **7 kamar berstatus `Tersedia`**. Login sebagai Pemilik lalu buka **Staf (`/pemilik/staf`)** untuk menambahkan Penjaga & Petugas.

## Deploy Gratis ke Vercel (Jalur B)

1. **Turso (Database SQLite Cloud gratis)**:
   - Daftar di https://turso.tech → buat 1 database (mis. `stayo-prod`).
   - Ambil `TURSO_DATABASE_URL` (`libsql://...`) dan `TURSO_AUTH_TOKEN`.
2. **Cloudinary (Penyimpanan Foto gratis)**:
   - Daftar di https://cloudinary.com → salin `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET`.
3. **Vercel**:
   - Push folder `web/` ke GitHub → Import repository di https://vercel.com (**Root Directory** atur ke `web` jika repo berisi folder `docs/` dan `web/`).
   - Masukkan seluruh Environment Variables dari `.env.example` di **Settings → Environment Variables**.
   - Klik **Deploy** → setelah URL `https://...vercel.app` aktif, masukkan `https://nama-app.vercel.app/api/payments/webhook` di **Midtrans Dashboard → Settings → Payment → Payment Notification URL**.
