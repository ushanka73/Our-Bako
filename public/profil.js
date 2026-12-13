(() => {
  const ctx = OurBakoShell.initShell({
    pageId: "profil",
    pageTitle: "Profil Pengguna",
    pageCrumb: "Akun & Panduan / Profil Saya"
  });
  if (!ctx) return;

  const { user, perms } = ctx;

  document.getElementById("prof-nama").textContent = user.namaLengkap;
  document.getElementById("prof-username").textContent = user.username;

  const badge = document.getElementById("prof-role-badge");
  badge.textContent = OurBakoAPI.roleLabel(user.role);
  badge.className = `role-pill role-${user.role}`;

  const permList = document.getElementById("prof-permissions");
  const capabilities = [
    { label: "Melihat Dashboard & Statistik Gudang", allowed: true },
    { label: "Melihat Data & Riwayat Batch Gudang", allowed: true },
    { label: "Input & Olah Grading Bal Tembakau", allowed: perms.canEdit },
    { label: "Menghapus Batch dari Penyimpanan", allowed: perms.canDelete },
    { label: "Mengelola Akun & Role Pengguna", allowed: perms.canManageUsers },
    { label: "Mengubah Nama & Kata Sandi Profil", allowed: perms.canEditProfile }
  ];

  permList.innerHTML = capabilities
    .map(
      (c) => `
      <li style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
        <span>${c.label}</span>
        <span class="badge ${c.allowed ? "badge-success" : "badge-danger"}">${c.allowed ? "Diizinkan" : "Tidak"}</span>
      </li>
    `
    )
    .join("");

  const form = document.getElementById("profile-form");
  const editNama = document.getElementById("edit-nama");
  const editPassLama = document.getElementById("edit-pass-lama");
  const editPassBaru = document.getElementById("edit-pass-baru");
  const feedback = document.getElementById("prof-feedback");
  const guestNotice = document.getElementById("prof-guest-notice");

  editNama.value = user.namaLengkap;

  if (!perms.canEditProfile) {
    guestNotice.classList.remove("hidden");
    form.classList.add("hidden");
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedback.classList.add("hidden");

    try {
      const updated = await OurBakoAPI.updateProfile({
        namaLengkap: editNama.value,
        passwordLama: editPassLama.value,
        passwordBaru: editPassBaru.value
      });
      document.getElementById("prof-nama").textContent = updated.namaLengkap;
      editPassLama.value = "";
      editPassBaru.value = "";
      feedback.className = "alert alert-success";
      feedback.textContent = "Profil berhasil diperbarui. Muat ulang halaman untuk memperbarui header.";
    } catch (err) {
      feedback.className = "alert alert-error";
      feedback.textContent = err.message || "Gagal memperbarui profil.";
    }
  });
})();
