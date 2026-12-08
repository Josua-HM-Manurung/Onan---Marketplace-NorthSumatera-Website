# Onan — Marketplace Produk Khas Sumatera Utara

**Onan** (bahasa Batak: *pasar*) adalah marketplace multi-penjual untuk produk khas Sumatera Utara: ulos dan tenun, kopi Lintong dan Sidikalang, andaliman, bika ambon, dan kerajinan Samosir. Pembeli bisa belanja dari banyak toko sekaligus dalam satu checkout, membayar lewat **Midtrans Snap (sandbox)**, melacak pesanan, lalu memberi ulasan. Penjual punya dashboard sendiri, dan admin memoderasi marketplace.

> Proyek portofolio. Semua toko, pembeli, dan transaksi di dalamnya fiktif. Tidak berafiliasi dengan merek atau marketplace mana pun.

**Stack:** Next.js 16 (App Router, React 19, Tailwind CSS 4) · NestJS 11 · PostgreSQL · TypeORM (SQL mentah + migrasi) · Midtrans Snap API · Vitest

---

## Fitur

**Pembeli**
- Beranda dengan kategori, flash sale berhitung mundur, produk terlaris
- Pencarian full-text PostgreSQL (bobot nama > deskripsi), filter kategori/kota/harga/rating, 6 urutan, paginasi
- Halaman produk: galeri, pilihan varian, stok, harga flash sale, rating per bintang, ulasan dengan balasan penjual
- Keranjang yang dikelompokkan per toko, centang sebagian item untuk checkout
- Checkout multi-toko: alamat, kurir per toko (Hemat/Reguler/Kilat, dihitung dari zona provinsi dan berat), catatan, voucher
- Pembayaran Midtrans Snap atau **mode simulasi** bila Server Key kosong; batas waktu bayar dengan hitung mundur
- Daftar pesanan per status, detail dengan riwayat status, konfirmasi diterima, ulasan bintang + komentar

**Penjual** (`/penjual`)
- Buka toko dari akun mana pun
- Ringkasan: pendapatan 30 hari (grafik harian), pesanan yang perlu diproses, produk terlaris, stok menipis, ulasan terbaru
- Kelola produk: varian (harga, stok, SKU), status aktif/draf/arsip, unggah hingga 6 foto, pilih sampul
- Proses pesanan: terima & kemas → input resi → dikirim; atau tolak dengan alasan (stok dan dana dikembalikan)
- Balas ulasan

**Admin** (`/admin`)
- Ringkasan nilai transaksi marketplace dan toko teratas
- Nonaktifkan/aktifkan toko, turunkan/pulihkan produk dengan alasan
- Buat dan nonaktifkan voucher (persen dengan batas maksimum, atau nominal; minimum belanja, kuota, batas per pembeli)
- Jadwalkan flash sale dengan harga promo dan kuota per varian

---

## Menjalankan di Windows (PowerShell)

Butuh **Node.js 20.19+** dan **PostgreSQL** (proyek ini diuji dengan PostgreSQL 16–18, tanpa Docker).

> Taruh proyek **di luar folder OneDrive**, misalnya `C:\Porto\proyek\onan`. Sinkronisasi OneDrive sering mengunci file `node_modules` dan membuat `npm install` gagal (EPERM).

Jalankan perintah **satu per satu**, tunggu tiap perintah selesai.

**1. Ekstrak dan masuk ke folder proyek**

```powershell
cd C:\Porto\proyek\onan
```

**2. Buat user dan database PostgreSQL** (masukkan password user `postgres` saat diminta; sesuaikan angka `18` dengan versi PostgreSQL-mu)

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE USER onan WITH PASSWORD 'onan';" -c "CREATE DATABASE onan OWNER onan;"
```

**3. Salin file konfigurasi**

```powershell
Copy-Item apps\api\.env.example apps\api\.env
```

```powershell
Copy-Item apps\web\.env.example apps\web\.env.local
```

Buka `apps\api\.env` dan ganti `JWT_SECRET` dengan teks acak minimal 32 karakter. Bagian lain boleh dibiarkan.

**4. Pasang dependensi**

```powershell
npm install
```

**5. Buat tabel**

```powershell
npm run db:migrate
```

**6. Isi data demo** (4 toko, 20 produk, pesanan, ulasan, voucher, flash sale yang sedang berlangsung). Foto produk dicari otomatis dari Wikimedia Commons, jadi butuh internet; tanpa internet, set `SEED_PHOTOS=false` di `.env` dan produk memakai ilustrasi bawaan.

```powershell
npm run db:seed
```

**7. Jalankan API** (biarkan jendela ini terbuka)

```powershell
npm run dev:api
```

**8. Buka jendela PowerShell kedua, lalu jalankan web**

```powershell
cd C:\Porto\proyek\onan
```

```powershell
npm run dev:web
```

Buka **http://localhost:3000**. Dokumentasi API (Swagger) ada di **http://localhost:4000/docs**.

### Akun demo

Semua akun memakai password **`horas123`**, dan di halaman Masuk ada tombol sekali klik untuk tiap peran.

| Peran | Email | Yang bisa dicoba |
|---|---|---|
| Pembeli | `pembeli@onan.local` | Keranjang sudah terisi, ada pesanan dibayar, dikirim, dan selesai |
| Penjual | `penjual@onan.local` | Toko *Rumah Tenun Horas*, ada pesanan menunggu diproses |
| Admin | `admin@onan.local` | Panel admin |

Penjual lain: `kopi@onan.local`, `dapur@onan.local`, `kriya@onan.local`.

Voucher demo: `HORAS10` (10%, maks. Rp30.000, min. belanja Rp100.000), `ONGKIRHEMAT` (potongan Rp15.000), `PEMBELIBARU` (potongan Rp25.000).

### Alur yang enak untuk didemokan

1. Masuk sebagai **pembeli** → buka produk flash sale → *Beli sekarang* → pakai voucher `HORAS10` → *Buat pesanan & bayar* → *Bayar (simulasi)*.
2. Keluar, masuk sebagai **penjual** pemilik toko itu → *Pesanan* → *Terima & kemas* → *Input resi*.
3. Masuk lagi sebagai pembeli → pesanan → *Pesanan diterima* → beri ulasan.
4. Masuk sebagai penjual → *Ulasan* → balas.

---

## Pembayaran: simulasi atau Midtrans sandbox

**Mode simulasi (bawaan).** Jika `MIDTRANS_SERVER_KEY` kosong, halaman pembayaran menampilkan tombol *Bayar (simulasi)* dan *Simulasikan gagal*. Seluruh alur setelahnya (stok, status pesanan, kuota) sama persis dengan pembayaran sungguhan.

**Midtrans sandbox.**
1. Daftar di https://dashboard.sandbox.midtrans.com, buka *Settings → Access Keys*, salin **Server Key** (diawali `SB-Mid-server-`).
2. Isi `MIDTRANS_SERVER_KEY` di `apps\api\.env`, lalu jalankan ulang API. Log API menulis `Midtrans aktif (sandbox)`.
3. Saat membayar, pembeli diarahkan ke halaman Snap. Gunakan kartu uji Midtrans (`4811 1111 1111 1114`, CVV `123`, OTP `112233`) atau VA/QRIS simulator dari dokumentasi Midtrans.
4. Setelah bayar, Midtrans mengembalikan pembeli ke `/bayar/<id>?selesai=1` dan halaman itu mengecek status ke Midtrans.

**Notifikasi (webhook).** URL notifikasinya `http://<alamat-API>/api/payments/midtrans/notification`. Midtrans tidak bisa memanggil `localhost`, jadi untuk mencobanya buka tunnel publik (misalnya `ngrok http 4000`) dan isi URL tersebut di *Settings → Payment → Notification URL*. Tanpa webhook pun aplikasi tetap benar: tombol *Saya sudah bayar, cek status* dan pekerja latar memanggil API status Midtrans.

---

## Arsitektur

```
apps/
├── api/  NestJS 11 — REST API, Swagger di /docs
│   └── src/
│       ├── database/    migrasi SQL, seed data demo, pencari foto Wikimedia Commons
│       ├── common/      ongkir per zona, voucher & alokasi diskon, kode pesanan, penyimpanan file
│       └── modules/     auth, catalog, cart, account (alamat), checkout, payments (Midtrans),
│                        orders, seller, admin, files
└── web/  Next.js 16 — App Router, server components
    └── src/
        ├── app/(shop)     beranda, cari, produk, toko, keranjang, checkout, bayar, pesanan, akun
        ├── app/(seller)   dashboard penjual
        ├── app/(admin)    panel admin
        ├── app/(auth)     masuk, daftar
        └── app/api        BFF: /api/auth/* (cookie sesi) dan /api/proxy/* (teruskan ke API)
```

- **Satu pembayaran, banyak pesanan.** Checkout membuat satu `payment` (yang dibayar lewat Midtrans) dan satu `order` per toko. Tiap toko memproses pesanannya sendiri.
- **Sesi aman.** Token JWT disimpan di cookie `httpOnly`; browser tidak pernah memegang token. Server component memanggil API langsung, komponen klien lewat `/api/proxy`.
- **Data tersimpan sebagai snapshot.** Nama produk, varian, harga, dan alamat disalin ke pesanan, jadi riwayat tidak berubah saat penjual mengedit produk.

### Jaminan stok, kuota, dan voucher

Semua dikerjakan di dalam satu transaksi database:

- Stok dikurangi dengan `UPDATE … SET stock = stock - n WHERE id = … AND stock >= n`. Jika dua pembeli berebut barang terakhir, hanya satu yang berhasil; yang lain mendapat pesan stok habis.
- Kuota flash sale dijaga dengan cara yang sama **dan** constraint `CHECK (sold <= quota)`. Harga flash hanya berlaku jika seluruh jumlah muat di sisa kuota.
- Kuota voucher dan batas per pembeli diklaim secara atomik.
- Pembayaran yang lewat batas waktu dibatalkan oleh pekerja latar (setelah mengecek status terakhir ke Midtrans); stok, kuota flash sale, dan voucher dikembalikan. Pesanan yang sudah dikirim lebih dari 7 hari otomatis selesai.

### Keamanan

- Notifikasi Midtrans diverifikasi dengan `SHA512(order_id + status_code + gross_amount + server_key)` memakai perbandingan *constant-time*, dan nominalnya dicocokkan dengan tagihan.
- Password di-hash dengan bcrypt; waktu respons login sama untuk email terdaftar maupun tidak.
- Peran diperiksa di server (guard global + `@Roles`), dan setiap query penjual dibatasi ke tokonya sendiri.
- Unggahan foto dicek dari *magic bytes* (bukan hanya ekstensi), maksimal 3 MB, disimpan dengan nama acak.
- Rate limit 300 permintaan/menit, validasi DTO di semua endpoint, header keamanan di Next.js.

---

## Perintah lain

```powershell
npm test          # unit test API (ongkir, voucher, aturan keranjang, tanda tangan Midtrans) dan web
npm run build     # build produksi API dan web
npm run db:seed   # reset data demo kapan saja
```

## Foto produk

Foto diambil dari Wikimedia Commons saat seed, lengkap dengan nama pembuat dan lisensinya yang tampil di galeri produk. Foto yang diunggah penjual disimpan di `apps/api/storage/` (tidak ikut git).
