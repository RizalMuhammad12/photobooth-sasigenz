# Photo Booth Web (Kawaii Edition)

Aplikasi photo booth berbasis web dalam satu file `index.html` dan backend Google Apps Script `Code.gs`. Seluruh tamu memakai satu HP yang sama secara bergantian, foto otomatis tersimpan ke Google Drive admin acara, dan tamu mengambil fotonya lewat QR code.

---

## 1. Deploy Backend Google Apps Script (`Code.gs`)

Jika kamu membantu membuatkan aplikasi (pihak ketiga) dan **tidak bisa login ke akun Google pemilik proyek**, kamu bisa men-deploy script memakai **email Google kamu sendiri**, lalu mengarahkan penyimpanan ke **folder Drive milik pemilik**:

### Langkah A — Dari Pemilik Proyek (Sekali Saja)
1. Pemilik membuat satu folder di Google Drive miliknya (misalnya `Photo Booth`).
2. Pemilik mengklik **Bagikan (Share)** pada folder tersebut, memasukkan **email Google kamu**, dan memberi akses sebagai **Editor**.
3. Pemilik menyalin **link folder Google Drive** tersebut dan mengirimkannya kepadamu.

### Langkah B — Deploy Script dari Akun Google Kamu
1. Buka [script.google.com](https://script.google.com) dan login dengan akun Google kamu (yang sudah diberi akses Editor ke folder pemilik).
2. Klik **Project baru** (**New project**).
3. Hapus kode bawaan di editor, lalu salin seluruh isi file `Code.gs` ke dalamnya.
4. Di bagian paling atas `Code.gs`:
   - Tempel link folder Google Drive dari pemilik ke `TARGET_FOLDER` (contoh: `'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz'`). Jika `TARGET_FOLDER` dibiarkan kosong `''`, foto akan masuk ke folder `"Photo Booth"` di Drive akun penyebar script.
   - Ubah `SECRET_TOKEN` menjadi string acak rahasia milikmu sendiri (misalnya `'acara-ulang-tahun-2026-xyz'`).
   - Simpan (`Ctrl+S`).
5. Klik **Deploy** → **New deployment** (Deployment baru).
6. Pada ikon roda gigi di sebelah *Select type*, pilih **Web app**.
7. Atur konfigurasi berikut:
   - **Description**: `Photo Booth Backend` (opsional)
   - **Execute as**: **Me** (akun Google penyebar script)
   - **Who has access**: **Anyone** (Siapa saja — wajib agar HP photo booth bisa mengirim foto tanpa login)
8. Klik **Deploy**, lalu klik **Authorize access** dan izinkan akses Google Drive untuk script tersebut.
9. Salin **Web app URL** (berakhiran `/exec`).

> **Catatan:**
> - Setiap kali kamu mengubah `Code.gs` (termasuk mengganti `TARGET_FOLDER` atau `SECRET_TOKEN`), buat deployment baru atau kelola deployment dengan memilih **New version** agar perubahan aktif.
> - Subfolder tiap sesi tetap muncul langsung di dalam folder Drive pemilik sehingga pemilik bisa melihat dan mengunduh semua foto, sementara kuota penyimpanan file baru secara teknis dihitung ke akun Google pengunggah (akun penyebar script) selama file masih dimiliki oleh pembuatnya.

---

## 2. Pasang `DRIVE_URL` dan `SECRET_TOKEN` di `index.html`

1. Buka file `index.html`.
2. Cari bagian `KONFIGURASI UTAMA` di awal tag `<script>`.
3. Ganti nilai `DRIVE_URL` dengan Web App URL dari langkah sebelumnya dan samakan `SECRET_TOKEN` dengan yang ada di `Code.gs`:
   ```js
   const DRIVE_URL = 'https://script.google.com/macros/s/ID_DEPLOYMENT_KAMU/exec';
   const SECRET_TOKEN = 'acara-ulang-tahun-2026-xyz';
   ```

> **Catatan keamanan:** `SECRET_TOKEN` di sisi klien berfungsi sebagai pengaman sederhana agar endpoint Apps Script tidak menerima kiriman sembarangan dari pihak luar yang tidak memiliki token.

---

## 3. Ubah Hitung Mundur & Waktu Tampil QR

Di bagian `KONFIGURASI UTAMA` pada `index.html`:
- `COUNTDOWN_SECONDS = 3` — durasi hitung mundur sebelum tiap jepretan (ubah menjadi `4` jika ingin 4 detik).
- `SCAN_TIMEOUT_SECONDS = 60` — durasi tampil QR code sebelum layar otomatis reset ke awal untuk tamu berikutnya.

Untuk menambah desain frame baru, cukup tambahkan objek baru ke array `FRAMES` di `index.html`.

---

## 4. Deploy Statis ke Vercel (HTTPS, Tanpa Build)

Akses kamera (`getUserMedia`) pada browser HP **wajib** berjalan di HTTPS. Proyek ini murni file statis (`index.html`), jadi **tidak perlu `package.json`, tidak perlu `vercel.json`, dan tidak ada konfigurasi build**.

### Cara A: Lewat GitHub + Dashboard Vercel
1. Unggah `index.html` dan folder `frame-web/` ke repository GitHub (di folder root repository).
2. Buka [vercel.com/new](https://vercel.com/new) dan pilih repository tersebut.
3. Pada bagian **Configure Project**, biarkan pengaturan default tanpa build:
   - **Framework Preset**: `Other`
   - **Build Command**: kosongkan (atau biarkan nonaktif/default)
   - **Output Directory**: kosongkan (atau `.`)
   - **Install Command**: kosongkan
4. Klik **Deploy**. Dalam beberapa detik, Vercel menyediakan URL HTTPS (`https://nama-proyek.vercel.app`) dan langsung menyajikan `index.html`.

### Cara B: Langsung dari Komputer lewat Vercel CLI
1. Pastikan Node.js terpasang, lalu jalankan di folder proyek ini:
   ```bash
   npx vercel --prod
   ```
2. Saat ditanya pengaturan proyek:
   - Set up and deploy? → **Y**
   - Link to existing project? → **N**
   - In which directory is your code located? → `./` (tekan Enter)
   - Want to modify these settings? (build/output) → **N**
3. Vercel langsung menerbitkan URL HTTPS siap pakai di HP.

---

## 5. Catatan & Asumsi yang Diambil

- **Token rahasia sederhana:** `SECRET_TOKEN` dikirim di body JSON (`token`) pada `POST` ke `Code.gs`. Karena aplikasi berjalan statis di browser tanpa server perantara, token ini bersifat pengaman ringan untuk menolak request yang tidak cocok, bukan rahasia kriptografis tingkat tinggi.
- **Nama folder & file foto:** Sebelum foto, pengguna memasukkan nama yang dipakai sebagai nama subfolder di Google Drive (karakter tidak aman dibersihkan; jika kosong, fallback ke `booth-YYYY-MM-DD-HH-mm-ss`), berisi `strip.jpg` dan `foto-1.jpg`, `foto-2.jpg`, dst.
- **Kualitas & ukuran:** Tiap foto satuan berdimensi `640×480` px (rasio 4:3, dipotong dari tengah video dan dicerminkan seperti pratinjau), diekspor sebagai JPEG kualitas `0.9`. Strip memakai template `1200×1800` px dari folder `frame-web/` (hasil potongan transparan & optimalisasi web dari gambar asli di `frame/` agar stiker di tepi bingkai tetap berada di atas foto dan aman dari batas memori canvas iOS Safari), lalu diekspor sebagai JPEG kualitas `0.9`.
- **Frame & ganti frame di akhir:** Pilihan 2, 3, dan 4 foto telah diganti seluruhnya menjadi 4 frame dari `frame/` (`Retro Pop` 4 pose, `Navy Lace` 3 pose, `Coquette` 3 pose, dan `Satu Karya` 3 pose). Urutan foto kolom kiri menurun berurutan (`1, 2, 3` / `1, 2, 3, 4`) dan kolom kanan menurun terbalik (`3, 2, 1` / `4, 3, 2, 1`). Pengguna memilih frame di awal, dan setelah memotret dapat langsung mengganti frame di Layar Pratinjau. Jika sesi awal mengambil 3 pose lalu diganti ke frame 4 pose (`Retro Pop`), slot ke-4 otomatis mengulang foto ke-1 (atau pengguna dapat menekan **Ulangi foto**).
- **Akses folder Drive:** Subfolder diatur ke `Anyone with the link` (hanya lihat / `VIEW`) agar tamu dapat memindai QR dan mengunduh foto tanpa login Google, sementara folder induk `Photo Booth` tetap privat milik admin.
- **Privasi & memori:** Semua foto hanya disimpan di memori JavaScript selama sesi aktif, tidak ditulis ke `localStorage`, `sessionStorage`, atau penyimpanan browser lain, dan langsung dibersihkan saat tombol **Sesi baru** ditekan atau waktu reset otomatis habis.
- **Cadangan kegagalan & fallback kamera:** Jika library `qrcodejs` gagal dimuat dari CDN, URL folder Drive ditampilkan sebagai teks/tautan biasa. Jika unggah ke Drive gagal, foto tetap dipertahankan di layar sampai pengguna menekan **Coba lagi**, **Unduh strip**, atau **Sesi baru**. Jika inisialisasi kamera/driver grafis macet lebih dari 10 detik, layar menampilkan pesan error beserta tombol **Coba lagi** alih-alih macet di *"Menyiapkan kamera…"*.
