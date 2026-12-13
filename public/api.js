(() => {
  const STORAGE_KEYS = {
    session: "ourbako_session_v1",
    users: "ourbako_users_v1",
    batches: "ourbako_batches_v1"
  };

  const DEFAULT_USERS = [
    {
      id: 1,
      username: "admin",
      namaLengkap: "Kepala Gudang",
      password: "admin123",
      role: "admin",
      aktif: true
    },
    {
      id: 2,
      username: "operator",
      namaLengkap: "Petugas Grading",
      password: "operator123",
      role: "operator",
      aktif: true
    },
    {
      id: 3,
      username: "guest",
      namaLengkap: "Pengunjung (Tamu)",
      password: "guest",
      role: "guest",
      aktif: true
    }
  ];

  const SEED_BATCHES = [
    {
      id: 101,
      kodeBatch: "BCH-202612-01",
      dibuatOleh: "Kepala Gudang",
      createdAt: "2026-12-10 09:15",
      catatan: "Panen pagi blok timur",
      hasil: {
        daftarBalGiling: [
          {
            id: "TB-01",
            beratawal: 100.5,
            kadarair: 15.0,
            posisidaun: "atas",
            grade: "Grade A",
            lossrate: 0.15,
            estimasiberatakhir: 85.425,
            tindakan: "Siap digiling"
          },
          {
            id: "TB-02",
            beratawal: 95.0,
            kadarair: 19.5,
            posisidaun: "bawah",
            grade: "Grade C",
            lossrate: 0.1,
            estimasiberatakhir: 85.5,
            tindakan: "Diperlukan Penjemuran"
          },
          {
            id: "TB-03",
            beratawal: 80.0,
            kadarair: 10.5,
            posisidaun: "tengah",
            grade: "Grade B",
            lossrate: 0.12,
            estimasiberatakhir: 70.4,
            tindakan: "Diperlukan proses oven"
          }
        ],
        infoLengkap: [
          "ID: TB-01 / Posisi: atas / Grade: Grade A",
          "ID: TB-02 / Posisi: bawah / Grade: Grade C",
          "ID: TB-03 / Posisi: tengah / Grade: Grade B"
        ],
        balIdeal: ["Bal TB-01 (100.5 kg) siap digiling"],
        jumlahBal: 3,
        totalBeratAwal: 275.5,
        totalBeratAkhir: 241.325,
        totalSusut: 34.175,
        jumlahSiapDigiling: 1,
        jumlahPerluPenjemuran: 1,
        jumlahPerluOven: 1
      }
    },
    {
      id: 102,
      kodeBatch: "BCH-202612-02",
      dibuatOleh: "Petugas Grading",
      createdAt: "2026-12-11 14:30",
      catatan: "Sortir gudang selatan",
      hasil: {
        daftarBalGiling: [
          {
            id: "TB-04",
            beratawal: 112.0,
            kadarair: 14.2,
            posisidaun: "atas",
            grade: "Grade A",
            lossrate: 0.15,
            estimasiberatakhir: 95.2,
            tindakan: "Siap digiling"
          },
          {
            id: "TB-05",
            beratawal: 88.0,
            kadarair: 16.8,
            posisidaun: "tengah",
            grade: "Grade B",
            lossrate: 0.12,
            estimasiberatakhir: 77.44,
            tindakan: "Siap digiling"
          }
        ],
        infoLengkap: [
          "ID: TB-04 / Posisi: atas / Grade: Grade A",
          "ID: TB-05 / Posisi: tengah / Grade: Grade B"
        ],
        balIdeal: [
          "Bal TB-04 (112 kg) siap digiling",
          "Bal TB-05 (88 kg) siap digiling"
        ],
        jumlahBal: 2,
        totalBeratAwal: 200.0,
        totalBeratAkhir: 172.64,
        totalSusut: 27.36,
        jumlahSiapDigiling: 2,
        jumlahPerluPenjemuran: 0,
        jumlahPerluOven: 0
      }
    }
  ];

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function ensureInitialized() {
    if (!localStorage.getItem(STORAGE_KEYS.users)) {
      writeJson(STORAGE_KEYS.users, DEFAULT_USERS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.batches)) {
      writeJson(STORAGE_KEYS.batches, SEED_BATCHES);
    }
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = String(text ?? "");
    return div.innerHTML;
  }

  function getPermissions(role) {
    return {
      canView: true,
      canEdit: role === "admin" || role === "operator",
      canDelete: role === "admin",
      canManageUsers: role === "admin",
      canEditProfile: role === "admin" || role === "operator",
      isGuest: role === "guest"
    };
  }

  function roleLabel(role) {
    if (role === "admin") return "Admin";
    if (role === "operator") return "Operator";
    return "Guest";
  }

  function getSession() {
    ensureInitialized();
    return readJson(STORAGE_KEYS.session, null);
  }

  function setSession(user) {
    const safeUser = {
      id: user.id,
      username: user.username,
      namaLengkap: user.namaLengkap,
      role: user.role
    };
    writeJson(STORAGE_KEYS.session, safeUser);
    return safeUser;
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.session);
  }

  async function tryBackendJson(url, options) {
    try {
      const res = await fetch(url, options);
      if (res.status === 501) {
        return { unimplemented: true, data: await res.json().catch(() => ({})) };
      }
      const data = await res.json().catch(() => ({}));
      return { unimplemented: false, ok: res.ok, status: res.status, data };
    } catch {
      return { networkError: true };
    }
  }

  async function login(username, password) {
    ensureInitialized();
    const cleanUser = String(username || "").trim().toLowerCase();
    const cleanPass = String(password || "");

    const backend = await tryBackendJson("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: cleanUser, password: cleanPass })
    });

    if (!backend.unimplemented && !backend.networkError) {
      if (!backend.ok) {
        return { ok: false, error: backend.data.error || "Login gagal." };
      }
      return { ok: true, user: setSession(backend.data) };
    }

    const users = readJson(STORAGE_KEYS.users, DEFAULT_USERS);
    const found = users.find(
      (u) => u.username.toLowerCase() === cleanUser && u.password === cleanPass && u.aktif !== false
    );
    if (!found) {
      return { ok: false, error: "Username atau kata sandi salah, atau akun tidak aktif." };
    }
    return { ok: true, user: setSession(found), mode: "local" };
  }

  function loginAsGuest() {
    ensureInitialized();
    const guestUser = {
      id: 3,
      username: "guest",
      namaLengkap: "Pengunjung (Tamu)",
      role: "guest"
    };
    return setSession(guestUser);
  }

  async function logout() {
    await tryBackendJson("/api/auth/logout", { method: "POST" });
    clearSession();
  }

  async function checkHealth() {
    try {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error("Unhealthy");
      const data = await res.json();
      return {
        online: true,
        dbReady: data.dbReady === "true" || data.dbReady === true
      };
    } catch {
      return { online: false, dbReady: false };
    }
  }

  async function prosesBal(daftarBal) {
    const res = await fetch("/api/proses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(daftarBal)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Terjadi kesalahan saat memproses data.");
    }
    return data;
  }

  function formatNow() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function listBatches() {
    ensureInitialized();
    const backend = await tryBackendJson("/api/batches");
    if (!backend.unimplemented && !backend.networkError) {
      if (!backend.ok) {
        throw new Error(backend.data.error || "Gagal memuat data batch.");
      }
      return { items: backend.data, source: "database" };
    }
    return { items: readJson(STORAGE_KEYS.batches, []), source: "local" };
  }

  function nextBatchCode(existingBatches) {
    const now = new Date();
    const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prefix = `BCH-${ym}-`;
    let maxSeq = 0;
    existingBatches.forEach((b) => {
      if (typeof b.kodeBatch === "string" && b.kodeBatch.startsWith(prefix)) {
        const seq = parseInt(b.kodeBatch.slice(prefix.length), 10);
        if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(2, "0")}`;
  }

  async function saveBatch({ daftarBal, hasil, catatan }) {
    ensureInitialized();
    const user = getSession();
    if (!user || !getPermissions(user.role).canEdit) {
      throw new Error("Akses ditolak: Guest tidak dapat menyimpan data.");
    }

    const backend = await tryBackendJson("/api/batches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ catatan: catatan || "", daftarBal })
    });
    if (!backend.unimplemented && !backend.networkError) {
      if (!backend.ok) {
        throw new Error(backend.data.error || "Gagal menyimpan batch ke server.");
      }
      return { record: backend.data, source: "database" };
    }

    const current = readJson(STORAGE_KEYS.batches, []);
    const newRecord = {
      id: Date.now(),
      kodeBatch: nextBatchCode(current),
      dibuatOleh: user.namaLengkap,
      createdAt: formatNow(),
      catatan: (catatan || "").trim(),
      hasil
    };
    current.unshift(newRecord);
    writeJson(STORAGE_KEYS.batches, current);
    return { record: newRecord, source: "local" };
  }

  async function deleteBatch(id) {
    ensureInitialized();
    const user = getSession();
    if (!user || !getPermissions(user.role).canDelete) {
      throw new Error("Hanya Admin yang dapat menghapus data batch.");
    }

    const backend = await tryBackendJson(`/api/batches/${id}`, { method: "DELETE" });
    if (!backend.unimplemented && !backend.networkError) {
      if (!backend.ok) {
        throw new Error(backend.data.error || "Gagal menghapus batch dari server.");
      }
      return { source: "database" };
    }

    const current = readJson(STORAGE_KEYS.batches, []);
    writeJson(
      STORAGE_KEYS.batches,
      current.filter((item) => String(item.id) !== String(id))
    );
    return { source: "local" };
  }

  async function updateProfile({ namaLengkap, passwordLama, passwordBaru }) {
    ensureInitialized();
    const session = getSession();
    if (!session || !getPermissions(session.role).canEditProfile) {
      throw new Error("Akun Guest tidak dapat mengubah profil.");
    }

    const cleanName = String(namaLengkap || "").trim();
    if (!cleanName) throw new Error("Nama lengkap tidak boleh kosong.");
    if (passwordBaru && passwordBaru.length < 4) {
      throw new Error("Kata sandi baru minimal 4 karakter.");
    }

    const payload = { namaLengkap: cleanName };
    if (passwordBaru) {
      payload.passwordLama = passwordLama || "";
      payload.passwordBaru = passwordBaru;
    }

    const backend = await tryBackendJson("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!backend.unimplemented && !backend.networkError) {
      if (!backend.ok) {
        throw new Error(backend.data.error || "Gagal memperbarui profil.");
      }
      return setSession(backend.data);
    }

    const users = readJson(STORAGE_KEYS.users, DEFAULT_USERS);
    const idx = users.findIndex((u) => u.username === session.username);
    if (idx === -1) throw new Error("Data akun tidak ditemukan.");

    if (passwordBaru) {
      if (users[idx].password !== passwordLama) {
        throw new Error("Kata sandi lama tidak sesuai.");
      }
      users[idx].password = passwordBaru;
    }

    users[idx].namaLengkap = cleanName;

    writeJson(STORAGE_KEYS.users, users);
    return setSession(users[idx]);
  }

  async function listUsers() {
    ensureInitialized();
    const session = getSession();
    if (!session || !getPermissions(session.role).canManageUsers) {
      throw new Error("Hanya Admin yang dapat melihat daftar pengguna.");
    }

    const backend = await tryBackendJson("/api/users");
    if (!backend.unimplemented && !backend.networkError) {
      if (!backend.ok) {
        throw new Error(backend.data.error || "Gagal memuat daftar pengguna.");
      }
      return backend.data;
    }

    return readJson(STORAGE_KEYS.users, DEFAULT_USERS).map(({ password, ...rest }) => rest);
  }

  async function createUser({ username, namaLengkap, password, role }) {
    ensureInitialized();
    const session = getSession();
    if (!session || !getPermissions(session.role).canManageUsers) {
      throw new Error("Hanya Admin yang dapat menambahkan pengguna.");
    }
    const cleanUsername = String(username || "").trim().toLowerCase();
    const cleanName = String(namaLengkap || "").trim();
    if (!cleanUsername || !cleanName || !password) {
      throw new Error("Username, nama lengkap, dan kata sandi wajib diisi.");
    }
    if (!["admin", "operator", "guest"].includes(role)) {
      throw new Error("Role tidak valid.");
    }

    const backend = await tryBackendJson("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: cleanUsername,
        namaLengkap: cleanName,
        password,
        role
      })
    });
    if (!backend.unimplemented && !backend.networkError) {
      if (!backend.ok) {
        throw new Error(backend.data.error || "Gagal menambahkan pengguna.");
      }
      return backend.data;
    }

    const users = readJson(STORAGE_KEYS.users, DEFAULT_USERS);
    if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      throw new Error(`Username '${cleanUsername}' sudah digunakan.`);
    }

    const newUser = {
      id: Date.now(),
      username: cleanUsername,
      namaLengkap: cleanName,
      password,
      role,
      aktif: true
    };
    users.push(newUser);
    writeJson(STORAGE_KEYS.users, users);
    const { password: _, ...safe } = newUser;
    return safe;
  }

  async function updateUserRole(userId, newRole) {
    ensureInitialized();
    const session = getSession();
    if (!session || !getPermissions(session.role).canManageUsers) {
      throw new Error("Hanya Admin yang dapat mengubah role.");
    }

    const backend = await tryBackendJson(`/api/users/${userId}/role`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole })
    });
    if (!backend.unimplemented && !backend.networkError) {
      if (!backend.ok) {
        throw new Error(backend.data.error || "Gagal memperbarui role pengguna.");
      }
      return backend.data;
    }

    const users = readJson(STORAGE_KEYS.users, DEFAULT_USERS);
    const target = users.find((u) => String(u.id) === String(userId));
    if (!target) throw new Error("Pengguna tidak ditemukan.");
    if (target.username === session.username && newRole !== "admin") {
      throw new Error("Anda tidak dapat menurunkan role akun Anda sendiri.");
    }
    target.role = newRole;
    writeJson(STORAGE_KEYS.users, users);
    const { password: _, ...safe } = target;
    return safe;
  }

  function badgeClassTindakan(tindakan) {
    if (tindakan === "Siap digiling") return "badge badge-success";
    if (tindakan === "Diperlukan Penjemuran") return "badge badge-warn";
    return "badge badge-danger";
  }

  window.OurBakoAPI = {
    escapeHtml,
    getPermissions,
    roleLabel,
    getSession,
    login,
    loginAsGuest,
    logout,
    checkHealth,
    prosesBal,
    listBatches,
    saveBatch,
    deleteBatch,
    updateProfile,
    listUsers,
    createUser,
    updateUserRole,
    badgeClassTindakan
  };
})();
