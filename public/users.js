(async () => {
  const ctx = OurBakoShell.initShell({
    pageId: "users",
    pageTitle: "Kelola Pengguna",
    pageCrumb: "Akun & Panduan / Manajemen Role"
  });
  if (!ctx) return;

  const { user, perms } = ctx;
  const guard = document.getElementById("admin-guard");
  const workspace = document.getElementById("users-workspace");

  if (!perms.canManageUsers) {
    guard.classList.remove("hidden");
    workspace.classList.add("hidden");
    return;
  }

  const tbody = document.getElementById("users-tbody");
  const form = document.getElementById("create-user-form");
  const feedback = document.getElementById("user-feedback");

  function showFeedback(ok, msg) {
    feedback.className = `alert ${ok ? "alert-success" : "alert-error"}`;
    feedback.textContent = msg;
  }

  async function renderUsers() {
    const users = await OurBakoAPI.listUsers();
    tbody.innerHTML = users
      .map((u) => {
        const isSelf = u.username === user.username;
        return `
          <tr>
            <td><code>${OurBakoAPI.escapeHtml(u.username)}</code></td>
            <td><strong>${OurBakoAPI.escapeHtml(u.namaLengkap)}</strong></td>
            <td><span class="role-pill role-${OurBakoAPI.escapeHtml(u.role)}">${OurBakoAPI.roleLabel(u.role)}</span></td>
            <td>
              <select class="role-select" data-id="${u.id}" ${isSelf ? "disabled" : ""} style="padding: 5px 8px; border-radius: 6px; border: 1px solid var(--border-strong);">
                <option value="admin" ${u.role === "admin" ? "selected" : ""}>Admin</option>
                <option value="operator" ${u.role === "operator" ? "selected" : ""}>Operator</option>
                <option value="guest" ${u.role === "guest" ? "selected" : ""}>Guest</option>
              </select>
              ${isSelf ? `<span class="field-hint" style="margin-left: 6px;">(Akun aktif)</span>` : ""}
            </td>
          </tr>
        `;
      })
      .join("");
  }

  tbody.addEventListener("change", async (e) => {
    const select = e.target.closest(".role-select");
    if (!select) return;
    try {
      await OurBakoAPI.updateUserRole(select.dataset.id, select.value);
      showFeedback(true, "Role pengguna berhasil diperbarui.");
      await renderUsers();
    } catch (err) {
      showFeedback(false, err.message);
      await renderUsers();
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedback.classList.add("hidden");
    try {
      await OurBakoAPI.createUser({
        username: document.getElementById("new-username").value,
        namaLengkap: document.getElementById("new-nama").value,
        password: document.getElementById("new-password").value,
        role: document.getElementById("new-role").value
      });
      form.reset();
      showFeedback(true, "Pengguna baru berhasil ditambahkan.");
      await renderUsers();
    } catch (err) {
      showFeedback(false, err.message);
    }
  });

  await renderUsers();
})();
