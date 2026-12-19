# Sistem Manajemen Gudang Tembakau (Our-Bako)

Aplikasi web **Sistem Manajemen Gudang Tembakau (Bal Bako)** menggunakan **Scala 3 + Cask** sebagai backend REST API dan **HTML/CSS/JS** sebagai frontend.

## Arsitektur & Struktur Proyek

```text
ourbako/
├── main.scala            # Konfigurasi Scala CLI (Cask + uPickle), model & logika SistemBalBako
├── Server.scala          # Backend HTTP server & REST API (Cask)
├── Database.scala        # Model data & inisialisasi modul database SQLite
├── schema.sql            # Skema tabel SQLite (users, sessions, batch_proses, bal_giling)
└── public/               # Frontend web (dilayani otomatis oleh Cask di /static)
    ├── index.html        # Dashboard operasional
    ├── login.html        # Halaman masuk (Admin, Operator, Guest)
    ├── grading.html      # Input & olah grading bal tembakau
    ├── gudang.html       # Riwayat batch & filter data gudang
    ├── users.html        # Kelola akun & role (khusus Admin)
    ├── profil.html       # Informasi akun & ubah profil
    ├── help.html         # Pusat bantuan & matriks hak akses
    ├── style.css         # Stylesheet utama
    ├── api.js            # Layer API & fallback penyimpanan lokal
    ├── shell.js          # Layout sidebar, topbar, status server, & guard sesi
    └── *.js              # Script halaman (login, dashboard, app, gudang, users, profil)
```

## Prasyarat Sistem

Pastikan perangkat Anda telah terinstal:
- **JDK 17** atau lebih baru (Scala CLI juga dapat mengunduh JVM secara otomatis).
- **Scala CLI** (`scala-cli`). Jika belum terinstal di Windows:
  ```powershell
  winget install VirtusLab.ScalaCLI
  ```

## Cara Menjalankan Aplikasi Web

1. Masuk ke folder proyek di terminal, lalu jalankan server dengan Scala CLI:
   ```bash
   scala-cli run .
   ```
   *(Opsional: ganti port dengan environment variable `PORT`, default `8080`.)*

2. Buka browser dan akses:
   ```text
   http://localhost:8080
   ```

## Daftar Endpoint API

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/` | Redirect ke halaman utama (`/static/index.html`) |
| `GET` | `/static/*` | Menyajikan file statis HTML, CSS, dan JS dari folder `public/` |
| `GET` | `/api/health` | Mengecek status kesehatan backend |
| `POST` | `/api/proses` | Menerima JSON array `BalBako` dan mengembalikan hasil analisis gudang |
| `POST` | `/api/auth/login` | Autentikasi pengguna (`LoginRequest`) |
| `POST` | `/api/auth/logout` | Mengakhiri sesi pengguna |
| `GET` | `/api/auth/me` | Mengambil data pengguna dari sesi aktif |
| `PUT` | `/api/profile` | Memperbarui nama & kata sandi profil (`ProfileUpdateRequest`) |
| `GET` | `/api/batches` | Mengambil daftar riwayat batch gudang (`List[BatchRecord]`) |
| `POST` | `/api/batches` | Menyimpan batch hasil olahan (`BatchSimpanRequest`) |
| `DELETE` | `/api/batches/:id` | Menghapus batch berdasarkan ID (khusus Admin) |
| `GET` | `/api/users` | Mengambil daftar akun pengguna (khusus Admin) |
| `POST` | `/api/users` | Menambahkan akun pengguna baru (`CreateUserRequest`, khusus Admin) |
| `PUT` | `/api/users/:id/role` | Mengubah role akun pengguna (khusus Admin) |

### Contoh Request `POST /api/proses`

```json
[
  { "id": "TB-01", "berat": 100.5, "kadarair": 15.0, "posisidaun": "atas" },
  { "id": "TB-02", "berat": 95.0, "kadarair": 19.5, "posisidaun": "bawah" }
]
```

## Role & Hak Akses

- **Admin:** Akses penuh (Dashboard, Olah & Grading, Data Gudang + Hapus Batch, Kelola Pengguna & Role, Profil, Bantuan).
- **Operator:** Operasional harian (Dashboard, Olah & Grading, Data Gudang, Profil, Bantuan).
- **Guest:** Hanya lihat (Dashboard, Data Gudang, Profil info akses, Bantuan).

## Aturan Bisnis

- **Penentuan Grade & Susut Fermentasi**:
  - `atas` → **Grade A** (loss rate 15%)
  - `tengah` → **Grade B** (loss rate 12%)
  - `bawah` → **Grade C** (loss rate 10%)
- **Tindakan Gudang (Kadar Air)**:
  - `> 18%` → **Diperlukan Penjemuran**
  - `< 12%` → **Diperlukan Proses Oven**
  - `12% – 18%` → **Siap Digiling** (kadar air ideal)

horeee selesai

