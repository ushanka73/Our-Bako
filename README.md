# Sistem Manajemen Gudang Tembakau (Our-Bako)

Aplikasi web **Sistem Manajemen Gudang Tembakau (Bal Bako)** menggunakan **Scala 3 + Cask** sebagai backend REST API dan **HTML/CSS/JS** sebagai frontend.

## Arsitektur & Struktur Proyek

```text
Our-Bako/
├── main.scala            # Konfigurasi Scala CLI (Cask + uPickle), model & logika SistemBalBako
├── Server.scala          # Backend HTTP server & REST API (Cask)
└── public/               # Frontend web (dilayani otomatis oleh Cask di /static)
    ├── index.html
    ├── style.css
    └── app.js
```

## Prasyarat Sistem

Pastikan perangkat Anda telah terinstal:
- **JDK 17** atau lebih baru (Scala CLI juga dapat mengunduh JVM secara otomatis).
- **Scala CLI** (`scala-cli`). Jika belum terinstal di Windows:
  ```powershell
  winget install VirtusLab.ScalaCLI
  ```

## Cara Menjalankan Aplikasi Web

1. Masuk ke folder proyek di terminal:
   ```powershell
   cd "d:\2 Kodingan\Our-Bako"
   ```

2. Jalankan server dengan Scala CLI:
   ```powershell
   scala-cli run .
   ```
   *(Opsional: ganti port dengan environment variable `PORT`, default `8080`.)*

3. Buka browser dan akses:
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

### Contoh Request `POST /api/proses`

```json
[
  { "id": "TB-01", "berat": 100.5, "kadarair": 15.0, "posisidaun": "atas" },
  { "id": "TB-02", "berat": 95.0, "kadarair": 19.5, "posisidaun": "bawah" }
]
```

## Aturan Bisnis

- **Penentuan Grade & Susut Fermentasi**:
  - `atas` → **Grade A** (loss rate 15%)
  - `tengah` → **Grade B** (loss rate 12%)
  - `bawah` → **Grade C** (loss rate 10%)
- **Tindakan Gudang (Kadar Air)**:
  - `> 18%` → **Diperlukan Penjemuran**
  - `< 12%` → **Diperlukan Proses Oven**
  - `12% – 18%` → **Siap Digiling** (kadar air ideal)
