# Ucapan Tahun Baru 2027 — Auto-Publish Edition

Versi ini sudah dilengkapi **GitHub Auto-Publish** langsung dari halaman Admin Studio (`/admin/`), sehingga ketika kamu **upload foto** dan **simpan ucapan**, foto (`assets/images/uploads/`) dan file JSON penerima (`data/gifts/<slug>.json`) langsung otomatis ter-upload ke web—**tanpa perlu download JSON atau deploy manual berulang kali**.

## Struktur Folder

```text
ucapan-tahun-baru-2027/
├── index.html                  # Halaman PELIHAT publik (bersih, nol kode admin/edit)
├── css/
│   └── styles.css              # Styling utama tema malam & emas
├── js/
│   ├── cloud-config.js         # Info repo GitHub publik (otomatis terisi dari Admin, tanpa token)
│   ├── default-data.js         # Data default fallback
│   ├── data-loader.js          # Resolver link unik (?to=, fallback instan GitHub Raw, #gz=, preview)
│   └── core.js                 # Engine renderer, audio player, animasi langit & kembang api
├── data/
│   └── gifts/                  # 1 file JSON = 1 penerima (otomatis ter-upload dari Admin)
│       ├── contoh-dinda.json   # Contoh -> https://domainmu.com/?to=contoh-dinda
│       └── contoh-budi.json    # Contoh -> https://domainmu.com/?to=contoh-budi
├── assets/
│   ├── audio/                  # Taruh file musik .mp3 kamu di sini
│   └── images/
│       └── uploads/            # Foto yang di-upload dari Admin otomatis masuk ke sini
├── admin/                      # Studio Admin untuk membuat banyak link berbeda
│   ├── index.html              # Dashboard multi-link + editor + preview + Auto-Publish
│   ├── admin.css               # Styling dashboard admin
│   ├── github-sync.js          # Modul upload foto & JSON otomatis via GitHub API
│   └── admin.js                # Logika CRUD, slug unik, kompresi foto, ZIP & WA share
├── netlify.toml                # Siap deploy ke Netlify
├── vercel.json                 # Siap deploy ke Vercel
└── README.md
```

## Setup Sekali Saja (Otomatis Tanpa Deploy Ulang)

### Langkah 1 — Push Folder Ini ke GitHub & Hubungkan ke Hosting
1. Push isi folder `ucapan-tahun-baru-2027/` ke repositori GitHub milikmu (disarankan **Public** agar link & foto baru langsung tayang seketika tanpa menunggu rebuild).
2. Hubungkan repositori GitHub tersebut ke **Vercel**, **Netlify**, atau aktifkan **GitHub Pages** (*Settings → Pages → branch main*).

### Langkah 2 — Buat Token GitHub (Fine-grained PAT)
1. Buka **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Pada **Repository access**, pilih **Only select repositories** → pilih repo proyek ini.
3. Pada **Repository permissions**, ubah **Contents** menjadi **Read and write**.
4. Klik **Generate token** dan salin tokennya (`github_pat_...`).

### Langkah 3 — Aktifkan Auto-Publish di Halaman Admin
1. Buka `https://domainmu.com/admin/` dan login dengan PIN default **`2027`** *(ubah di `admin/admin.js` baris 3)*.
2. Klik tombol **Setup Auto-Publish** di kanan atas (atau **⚙ Auto-Publish & Backup**).
3. Centang **Aktifkan upload foto & JSON otomatis ke GitHub**, isi:
   - **Username GitHub**
   - **Nama Repository**
   - **Branch** (`main`)
   - **GitHub Token**
4. Klik **🔌 Tes Koneksi** untuk memastikan terhubung, lalu klik **Simpan Pengaturan**.

### Selesai! Cara Pakai Sehari-hari
- Klik **+ Link Baru** → isi nama penerima & pesan.
- Klik **Upload** di kolom foto → foto otomatis dikompres dan langsung ter-upload ke `assets/images/uploads/` di web!
- Klik **Simpan Perubahan** → file `data/gifts/<slug>.json` langsung otomatis ter-publish ke web!
- Klik **Salin Link** atau **Salin Pesan WA** dan langsung kirim ke penerima. Tidak perlu `git commit` atau deploy manual lagi.

## Catatan Keamanan
- **GitHub Token hanya disimpan di `localStorage` browser Admin kamu** dan tidak pernah di-upload ke repositori.
- File `js/cloud-config.js` hanya menyimpan nama username/repo publik agar halaman utama bisa langsung membaca ucapan baru secara instan.
- Jangan lupa ganti PIN default (`2027`) di `admin/admin.js` sebelum di-push ke GitHub.
