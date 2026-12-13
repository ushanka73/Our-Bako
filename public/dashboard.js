(async () => {
  const ctx = OurBakoShell.initShell({
    pageId: "dashboard",
    pageTitle: "Dashboard Gudang",
    pageCrumb: "Ringkasan Operasional"
  });
  if (!ctx) return;

  const { user, perms } = ctx;
  const greeting = document.getElementById("dash-greeting");
  const actions = document.getElementById("dash-actions");

  greeting.textContent = `Selamat datang, ${user.namaLengkap}`;
  if (perms.canEdit) {
    actions.innerHTML = `<a href="/static/grading.html" class="btn btn-primary">+ Olah Bal Baru</a>`;
  } else {
    actions.innerHTML = `<a href="/static/help.html" class="btn btn-ghost">Panduan Sistem</a>`;
  }

  function renderMeter(container, rows, total) {
    if (total === 0) {
      container.innerHTML = `<p class="panel-sub">Belum ada data bal tersimpan.</p>`;
      return;
    }
    container.innerHTML = rows
      .map((r) => {
        const pct = Math.round((r.count / total) * 100);
        return `
          <div class="meter-row">
            <div class="meter-head">
              <span>${OurBakoAPI.escapeHtml(r.label)}</span>
              <strong class="num">${r.count} bal (${pct}%)</strong>
            </div>
            <div class="meter-track">
              <div class="meter-fill ${r.cls}" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  const { items: batches } = await OurBakoAPI.listBatches();

  let totalBal = 0;
  let totalAwal = 0;
  let totalAkhir = 0;
  let totalSusut = 0;
  let siap = 0;
  let jemur = 0;
  let oven = 0;
  let gradeA = 0;
  let gradeB = 0;
  let gradeC = 0;

  batches.forEach((b) => {
    const h = b.hasil;
    totalBal += h.jumlahBal || 0;
    totalAwal += h.totalBeratAwal || 0;
    totalAkhir += h.totalBeratAkhir || 0;
    totalSusut += h.totalSusut || 0;
    siap += h.jumlahSiapDigiling || 0;
    jemur += h.jumlahPerluPenjemuran || 0;
    oven += h.jumlahPerluOven || 0;

    (h.daftarBalGiling || []).forEach((bal) => {
      if (bal.grade === "Grade A") gradeA += 1;
      else if (bal.grade === "Grade B") gradeB += 1;
      else if (bal.grade === "Grade C") gradeC += 1;
    });
  });

  document.getElementById("kpi-batch").textContent = String(batches.length);
  document.getElementById("kpi-bal").textContent = `${totalBal} bal`;
  document.getElementById("kpi-akhir").textContent = `${totalAkhir.toFixed(2)} kg`;
  document.getElementById("kpi-awal-note").textContent = `Dari ${totalAwal.toFixed(2)} kg berat awal`;
  document.getElementById("kpi-susut").textContent = `${totalSusut.toFixed(2)} kg`;
  const pctSusut = totalAwal > 0 ? ((totalSusut / totalAwal) * 100).toFixed(1) : "0.0";
  document.getElementById("kpi-susut-pct").textContent = `${pctSusut}% rata-rata susut`;

  renderMeter(
    document.getElementById("tindakan-meters"),
    [
      { label: "Siap digiling (12% - 18%)", count: siap, cls: "fill-success" },
      { label: "Diperlukan Penjemuran (> 18%)", count: jemur, cls: "fill-warn" },
      { label: "Diperlukan proses oven (< 12%)", count: oven, cls: "fill-danger" }
    ],
    totalBal
  );

  renderMeter(
    document.getElementById("grade-meters"),
    [
      { label: "Grade A (Daun Atas - susut 15%)", count: gradeA, cls: "fill-primary" },
      { label: "Grade B (Daun Tengah - susut 12%)", count: gradeB, cls: "fill-primary" },
      { label: "Grade C (Daun Bawah - susut 10%)", count: gradeC, cls: "fill-primary" }
    ],
    totalBal
  );

  const tbody = document.getElementById("recent-batches-tbody");
  if (!batches.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Belum ada batch tersimpan.</td></tr>`;
    return;
  }

  tbody.innerHTML = batches
    .slice(0, 5)
    .map((b) => {
      const h = b.hasil;
      return `
        <tr>
          <td><strong>${OurBakoAPI.escapeHtml(b.kodeBatch)}</strong></td>
          <td class="num-col">${OurBakoAPI.escapeHtml(b.createdAt)}</td>
          <td>${OurBakoAPI.escapeHtml(b.dibuatOleh)}</td>
          <td class="num-col">${h.jumlahBal} bal</td>
          <td class="num-col">${h.totalBeratAwal.toFixed(2)} kg</td>
          <td class="num-col"><strong>${h.totalBeratAkhir.toFixed(2)} kg</strong></td>
          <td>
            <span class="badge badge-success">${h.jumlahSiapDigiling} Siap</span>
            ${h.jumlahPerluPenjemuran ? `<span class="badge badge-warn">${h.jumlahPerluPenjemuran} Jemur</span>` : ""}
            ${h.jumlahPerluOven ? `<span class="badge badge-danger">${h.jumlahPerluOven} Oven</span>` : ""}
          </td>
        </tr>
      `;
    })
    .join("");
})();
