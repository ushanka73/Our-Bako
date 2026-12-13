(() => {
  const ICONS = {
    dashboard: `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`,
    grading: `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>`,
    gudang: `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>`,
    users: `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    profil: `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    help: `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    logout: `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`
  };

  function getInitials(name) {
    const parts = String(name || "OB").trim().split(/\s+/);
    return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || "").join("") || "OB";
  }

  function buildNavItems(role) {
    const perms = OurBakoAPI.getPermissions(role);

    const operasional = [
      {
        id: "dashboard",
        label: "Dashboard",
        href: "/static/index.html",
        icon: ICONS.dashboard,
        visible: true
      },
      {
        id: "grading",
        label: "Olah & Grading Bal",
        href: "/static/grading.html",
        icon: ICONS.grading,
        visible: perms.canEdit
      },
      {
        id: "gudang",
        label: "Data Gudang",
        href: "/static/gudang.html",
        icon: ICONS.gudang,
        tag: perms.isGuest ? "Lihat" : "",
        visible: true
      }
    ];

    const sistem = [
      {
        id: "users",
        label: "Kelola Pengguna",
        href: "/static/users.html",
        icon: ICONS.users,
        visible: perms.canManageUsers
      },
      {
        id: "profil",
        label: "Profil Saya",
        href: "/static/profil.html",
        icon: ICONS.profil,
        visible: true
      },
      {
        id: "help",
        label: "Bantuan (Help)",
        href: "/static/help.html",
        icon: ICONS.help,
        visible: true
      }
    ];

    return {
      operasional: operasional.filter((i) => i.visible),
      sistem: sistem.filter((i) => i.visible)
    };
  }

  function renderNavGroup(title, items, activePage) {
    if (!items.length) return "";
    const links = items
      .map(
        (item) => `
        <li>
          <a href="${item.href}" class="nav-link ${item.id === activePage ? "active" : ""}">
            <span class="nav-link-inner">${item.icon}<span>${item.label}</span></span>
            ${item.tag ? `<span class="nav-tag">${item.tag}</span>` : ""}
          </a>
        </li>
      `
      )
      .join("");
    return `
      <div>
        <div class="nav-group-label">${title}</div>
        <ul class="nav-list">${links}</ul>
      </div>
    `;
  }

  function initShell({ pageId, pageTitle, pageCrumb }) {
    const user = OurBakoAPI.getSession();
    if (!user) {
      window.location.replace("/static/login.html");
      return null;
    }

    const perms = OurBakoAPI.getPermissions(user.role);
    const navGroups = buildNavItems(user.role);
    const contentNode = document.getElementById("app-page-content");
    if (!contentNode) return { user, perms };

    const shell = document.createElement("div");
    shell.className = "app-shell";

    shell.innerHTML = `
      <aside class="sidebar" id="app-sidebar" aria-label="Navigasi Utama">
        <div class="sidebar-brand">
          <div class="brand-mark">OB</div>
          <div>
            <div class="brand-title">Our-Bako</div>
            <div class="brand-sub">Manajemen Gudang Tembakau</div>
          </div>
        </div>
        <nav class="sidebar-nav">
          ${renderNavGroup("Operasional Gudang", navGroups.operasional, pageId)}
          ${renderNavGroup("Akun & Panduan", navGroups.sistem, pageId)}
        </nav>
        <div class="sidebar-footer">
          <button type="button" id="btn-logout" class="btn-sidebar-logout">
            ${ICONS.logout}
            <span>${perms.isGuest ? "Ganti Akun / Login" : "Logout"}</span>
          </button>
        </div>
      </aside>
      <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="menu-toggle" id="btn-menu-toggle" aria-label="Buka menu navigasi">
              ${ICONS.menu}
            </button>
            <div class="page-heading">
              <div class="page-title">${OurBakoAPI.escapeHtml(pageTitle)}</div>
              <div class="page-crumb">${OurBakoAPI.escapeHtml(pageCrumb || "Our-Bako")}</div>
            </div>
          </div>
          <div class="topbar-right">
            <div id="server-status" class="status-pill" title="Status koneksi server">
              <span class="dot"></span>
              <span class="status-text-long">Memeriksa server...</span>
            </div>
            <a href="/static/profil.html" class="user-chip" title="Lihat profil & hak akses">
              <span class="user-avatar">${OurBakoAPI.escapeHtml(getInitials(user.namaLengkap))}</span>
              <span>${OurBakoAPI.escapeHtml(user.namaLengkap)}</span>
              <span class="role-pill role-${OurBakoAPI.escapeHtml(user.role)}">${OurBakoAPI.roleLabel(user.role)}</span>
            </a>
            <button type="button" id="btn-topbar-logout" class="btn btn-sm btn-topbar-logout" title="${perms.isGuest ? "Ganti akun / Login" : "Keluar dari akun"}">
              ${ICONS.logout}
              <span class="logout-text-long">${perms.isGuest ? "Login" : "Logout"}</span>
            </button>
          </div>
        </header>
        ${
          perms.isGuest
            ? `<div class="guest-banner" role="status">
                <span><strong>Mode Guest (Hanya Lihat):</strong> Anda dapat memantau ringkasan, data gudang, dan panduan, namun tidak dapat menambah, mengolah, atau menghapus data.</span>
                <a href="/static/login.html">Masuk dengan akun petugas</a>
              </div>`
            : ""
        }
        <main class="page-content" id="shell-main-slot"></main>
        <footer class="footer">
          <span>Our-Bako 2026</span>
          <span>Sistem Manajemen Gudang Tembakau</span>
        </footer>
      </div>
    `;

    document.body.innerHTML = "";
    document.body.appendChild(shell);

    const mainSlot = document.getElementById("shell-main-slot");
    while (contentNode.firstChild) {
      mainSlot.appendChild(contentNode.firstChild);
    }

    document.getElementById("btn-menu-toggle")?.addEventListener("click", () => {
      document.body.classList.toggle("sidebar-open");
    });

    document.getElementById("sidebar-backdrop")?.addEventListener("click", () => {
      document.body.classList.remove("sidebar-open");
    });

    const handleLogout = async () => {
      await OurBakoAPI.logout();
      window.location.href = "/static/login.html";
    };

    document.getElementById("btn-logout")?.addEventListener("click", handleLogout);
    document.getElementById("btn-topbar-logout")?.addEventListener("click", handleLogout);

    const statusEl = document.getElementById("server-status");
    OurBakoAPI.checkHealth().then((health) => {
      if (!statusEl) return;
      if (health.online) {
        statusEl.className = "status-pill status-online";
        statusEl.innerHTML = `<span class="dot"></span><span class="status-text-long">Server aktif</span>`;
      } else {
        statusEl.className = "status-pill status-offline";
        statusEl.innerHTML = `<span class="dot"></span><span class="status-text-long">Server terputus</span>`;
      }
    });

    return { user, perms };
  }

  window.OurBakoShell = { initShell };
})();
