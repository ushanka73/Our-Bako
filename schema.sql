-- Skema Database Our-Bako (SQLite)

-- 1. Tabel Pengguna & Role
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  nama_lengkap TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'operator', 'guest')),
  aktif INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Tabel Sesi Login
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Tabel Header Batch Olahan Gudang
CREATE TABLE IF NOT EXISTS batch_proses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_batch TEXT NOT NULL UNIQUE,
  dibuat_oleh_user_id INTEGER,
  dibuat_oleh_nama TEXT NOT NULL,
  jumlah_bal INTEGER NOT NULL,
  total_berat_awal REAL NOT NULL,
  total_berat_akhir REAL NOT NULL,
  total_susut REAL NOT NULL,
  catatan TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (dibuat_oleh_user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 4. Tabel Detail Bal Hasil Grading
CREATE TABLE IF NOT EXISTS bal_giling (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL,
  kode_bal TEXT NOT NULL,
  berat_awal REAL NOT NULL,
  kadar_air REAL NOT NULL,
  posisi_daun TEXT NOT NULL CHECK (posisi_daun IN ('atas', 'tengah', 'bawah')),
  grade TEXT NOT NULL,
  loss_rate REAL NOT NULL,
  estimasi_berat_akhir REAL NOT NULL,
  tindakan TEXT NOT NULL,
  FOREIGN KEY (batch_id) REFERENCES batch_proses(id) ON DELETE CASCADE
);

-- Data awal akun pengguna
INSERT OR IGNORE INTO users (username, nama_lengkap, password_hash, role) VALUES
  ('admin', 'Kepala Gudang', 'admin123', 'admin'),
  ('operator', 'Petugas Grading', 'operator123', 'operator'),
  ('guest', 'Pengunjung / Auditor', 'guest', 'guest');
