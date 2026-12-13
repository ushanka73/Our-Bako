(async () => {
  const ctx = OurBakoShell.initShell({
    pageId: "gudang",
    pageTitle: "Data & Riwayat Gudang",
    pageCrumb: "Operasional Gudang / Penyimpanan Batch"
  });
  if (!ctx) return;

  const { perms } = ctx;
  const headerActions = document.getElementById("gudang-header-actions");
  if (perms.canEdit) {
    headerActions.innerHTML = `<a href="/static/grading.html" class="btn btn-primary btn-sm">+ Input Batch Baru</a>`;
  }

  const filterSearch = document.getElementById("filter-search");
  const filterGrade = document.getElementById("filter-grade");
  const filterTindakan = document.getElementById("filter-tindakan");
  const batchTbody = document.getElementById("batch-tbody");
  const flatBalTbody = document.getElementById("flat-bal-tbody");
  const flatBalCount = document.getElementById("flat-bal-count");

  const modal = document.getElementById("batch-modal");
  const modalTitle = document.getElementById("modal-batch-title");
  const modalMeta = document.getElementById("modal-batch-meta");
  const modalBody = document.getElementById("modal-batch-body");
  const btnCloseModal = document.getElementById("btn-close-modal");

  let allBatches = [];

  async function loadBatches() {
    const res = await OurBakoAPI.listBatches();
    allBatches = res.items || [];
    render();
  }

  function render() {
    const query = filterSearch.value.trim().toLowerCase();
    const grade = filterGrade.value;
    const tindakan = filterTindakan.value;

    const filteredBatches = allBatches.filter((b) => {
      const bals = b.hasil?.daftarBalGiling || [];
      const matchQuery =
        !query ||
        b.kodeBatch.toLowerCase().includes(query) ||
        b.dibuatOleh.toLowerCase().includes(query) ||
        bals.some((item) => item.id.toLowerCase().includes(query));

      const matchGrade = !grade || bals.some((item) => item.grade === grade);
      const matchTindakan = !tindakan || bals.some((item) => item.tindakan === tindakan);
      return matchQuery && matchGrade && matchTindakan;
    });

    if (!filteredBatches.length) {
      batchTbody.innerHTML = `<tr class="empty-row"><td colspan="8">Tidak ada batch yang sesuai dengan filter.</td></tr>`;
    } else {
      batchTbody.innerHTML = filteredBatches
        .map((b) => {
          const h = b.hasil;
          return `
            <tr>
              <td><strong>${OurBakoAPI.escapeHtml(b.kodeBatch)}</strong></td>
              <td class="num-col">${OurBakoAPI.escapeHtml(b.createdAt)}</td>
              <td>${OurBakoAPI.escapeHtml(b.dibuatOleh)}</td>
              <td class="num-col">${h.jumlahBal}</td>
              <td class="num-col">${h.totalBeratAwal.toFixed(2)} kg</td>
              <td class="num-col"><strong>${h.totalBeratAkhir.toFixed(2)} kg</strong></td>
              <td class="num-col">${h.totalSusut.toFixed(2)} kg</td>
              <td class="col-action">
                <button type="button" class="btn btn-ghost btn-sm btn-detail" data-id="${b.id}">Detail</button>
                ${
                  perms.canDelete
                    ? `<button type="button" class="btn btn-danger-outline btn-sm btn-delete" data-id="${b.id}" data-code="${OurBakoAPI.escapeHtml(b.kodeBatch)}">Hapus</button>`
                    : ""
                }
              </td>
            </tr>
          `;
        })
        .join("");
    }

    const flatBals = [];
    filteredBatches.forEach((b) => {
      (b.hasil?.daftarBalGiling || []).forEach((bal) => {
        const matchQuery =
          !query ||
          b.kodeBatch.toLowerCase().includes(query) ||
          b.dibuatOleh.toLowerCase().includes(query) ||
          bal.id.toLowerCase().includes(query);
        const matchGrade = !grade || bal.grade === grade;
        const matchTindakan = !tindakan || bal.tindakan === tindakan;
        if (matchQuery && matchGrade && matchTindakan) {
          flatBals.push({ kodeBatch: b.kodeBatch, ...bal });
        }
      });
    });

    flatBalCount.textContent = String(flatBals.length);
    if (!flatBals.length) {
      flatBalTbody.innerHTML = `<tr class="empty-row"><td colspan="8">Tidak ada data bal yang cocok.</td></tr>`;
    } else {
      flatBalTbody.innerHTML = flatBals
        .map(
          (item) => `
          <tr>
            <td>${OurBakoAPI.escapeHtml(item.kodeBatch)}</td>
            <td><strong>${OurBakoAPI.escapeHtml(item.id)}</strong></td>
            <td>${OurBakoAPI.escapeHtml(item.posisidaun)}</td>
            <td><span class="badge badge-grade">${OurBakoAPI.escapeHtml(item.grade)}</span></td>
            <td class="num-col">${item.kadarair.toFixed(1)}%</td>
            <td class="num-col">${item.beratawal.toFixed(2)} kg</td>
            <td class="num-col"><strong>${item.estimasiberatakhir.toFixed(2)} kg</strong></td>
            <td><span class="${OurBakoAPI.badgeClassTindakan(item.tindakan)}">${OurBakoAPI.escapeHtml(item.tindakan)}</span></td>
          </tr>
        `
        )
        .join("");
    }
  }

  function openModal(batch) {
    const h = batch.hasil;
    modalTitle.textContent = `Detail Batch ${batch.kodeBatch}`;
    modalMeta.textContent = `Dibuat oleh ${batch.dibuatOleh} pada ${batch.createdAt}${batch.catatan ? " — " + batch.catatan : ""}`;

    modalBody.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card stat-card-soft">
          <span class="stat-label">Jumlah Bal</span>
          <strong class="stat-value">${h.jumlahBal} bal</strong>
        </div>
        <div class="stat-card stat-card-soft">
          <span class="stat-label">Berat Awal</span>
          <strong class="stat-value">${h.totalBeratAwal.toFixed(2)} kg</strong>
        </div>
        <div class="stat-card stat-highlight">
          <span class="stat-label">Estimasi Akhir</span>
          <strong class="stat-value">${h.totalBeratAkhir.toFixed(2)} kg</strong>
        </div>
        <div class="stat-card stat-card-soft">
          <span class="stat-label">Total Susut</span>
          <strong class="stat-value">${h.totalSusut.toFixed(2)} kg</strong>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Posisi</th>
              <th>Grade</th>
              <th>Kadar Air</th>
              <th>Berat Awal</th>
              <th>Susut</th>
              <th>Estimasi Akhir</th>
              <th>Tindakan</th>
            </tr>
          </thead>
          <tbody>
            ${h.daftarBalGiling
              .map(
                (bg) => `
              <tr>
                <td><strong>${OurBakoAPI.escapeHtml(bg.id)}</strong></td>
                <td>${OurBakoAPI.escapeHtml(bg.posisidaun)}</td>
                <td><span class="badge badge-grade">${OurBakoAPI.escapeHtml(bg.grade)}</span></td>
                <td class="num-col">${bg.kadarair.toFixed(1)}%</td>
                <td class="num-col">${bg.beratawal.toFixed(2)} kg</td>
                <td class="num-col">${(bg.lossrate * 100).toFixed(0)}%</td>
                <td class="num-col"><strong>${bg.estimasiberatakhir.toFixed(2)} kg</strong></td>
                <td><span class="${OurBakoAPI.badgeClassTindakan(bg.tindakan)}">${OurBakoAPI.escapeHtml(bg.tindakan)}</span></td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
    modal.classList.remove("hidden");
  }

  batchTbody.addEventListener("click", async (e) => {
    const detailBtn = e.target.closest(".btn-detail");
    if (detailBtn) {
      const target = allBatches.find((b) => String(b.id) === String(detailBtn.dataset.id));
      if (target) openModal(target);
      return;
    }

    const deleteBtn = e.target.closest(".btn-delete");
    if (deleteBtn) {
      const code = deleteBtn.dataset.code || "";
      if (!confirm(`Hapus batch ${code} dari penyimpanan gudang?`)) return;
      await OurBakoAPI.deleteBatch(deleteBtn.dataset.id);
      await loadBatches();
    }
  });

  btnCloseModal.addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });

  filterSearch.addEventListener("input", render);
  filterGrade.addEventListener("change", render);
  filterTindakan.addEventListener("change", render);

  await loadBatches();
})();
