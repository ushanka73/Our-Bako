(() => {
  const ctx = OurBakoShell.initShell({
    pageId: "grading",
    pageTitle: "Olah & Grading Bal",
    pageCrumb: "Operasional Gudang / Input & Olah"
  });
  if (!ctx) return;

  const { perms } = ctx;
  const guestGuard = document.getElementById("guest-guard");
  const workspace = document.getElementById("grading-workspace");

  if (!perms.canEdit) {
    guestGuard.classList.remove("hidden");
    workspace.classList.add("hidden");
    return;
  }

  const daftarBal = [];
  let hasilTerakhir = null;

  const form = document.getElementById("bal-form");
  const inputId = document.getElementById("input-id");
  const inputBerat = document.getElementById("input-berat");
  const inputKadar = document.getElementById("input-kadar");
  const inputPosisi = document.getElementById("input-posisi");
  const formError = document.getElementById("form-error");

  const queueCount = document.getElementById("queue-count");
  const queueTbody = document.getElementById("queue-tbody");
  const btnClear = document.getElementById("btn-clear");
  const btnSample = document.getElementById("btn-sample");
  const btnProses = document.getElementById("btn-proses");

  const resultPlaceholder = document.getElementById("result-placeholder");
  const resultContent = document.getElementById("result-content");
  const resultTbody = document.getElementById("result-tbody");
  const idealList = document.getElementById("ideal-list");
  const infoList = document.getElementById("info-list");

  const statJumlah = document.getElementById("stat-jumlah");
  const statAwal = document.getElementById("stat-awal");
  const statAkhir = document.getElementById("stat-akhir");
  const statSusut = document.getElementById("stat-susut");
  const countSiap = document.getElementById("count-siap");
  const countJemur = document.getElementById("count-jemur");
  const countOven = document.getElementById("count-oven");

  const inputCatatan = document.getElementById("input-catatan");
  const btnSimpanBatch = document.getElementById("btn-simpan-batch");
  const saveFeedback = document.getElementById("save-feedback");

  function showError(msg) {
    formError.textContent = msg;
    formError.classList.remove("hidden");
  }

  function clearError() {
    formError.textContent = "";
    formError.classList.add("hidden");
  }

  function suggestNextId() {
    const nextNumber = daftarBal.length + 1;
    inputId.value = `TB-${String(nextNumber).padStart(2, "0")}`;
  }

  function renderQueue() {
    queueCount.textContent = daftarBal.length;
    btnClear.disabled = daftarBal.length === 0;
    btnProses.disabled = daftarBal.length === 0;

    if (daftarBal.length === 0) {
      queueTbody.innerHTML = `
        <tr class="empty-row">
          <td colspan="5">Belum ada bal ditambahkan. Isi form di atas atau klik "Isi Contoh Data".</td>
        </tr>
      `;
      return;
    }

    queueTbody.innerHTML = daftarBal
      .map(
        (b, idx) => `
        <tr>
          <td><strong>${OurBakoAPI.escapeHtml(b.id)}</strong></td>
          <td class="num-col">${b.berat.toFixed(2)} kg</td>
          <td class="num-col">${b.kadarair.toFixed(1)}%</td>
          <td>${OurBakoAPI.escapeHtml(b.posisidaun)}</td>
          <td class="col-action">
            <button type="button" class="btn btn-danger-outline btn-sm btn-remove" data-index="${idx}">Hapus</button>
          </td>
        </tr>
      `
      )
      .join("");
  }

  function renderHasil(data) {
    hasilTerakhir = data;
    saveFeedback.classList.add("hidden");
    btnSimpanBatch.disabled = false;
    resultPlaceholder.classList.add("hidden");
    resultContent.classList.remove("hidden");

    statJumlah.textContent = `${data.jumlahBal} bal`;
    statAwal.textContent = `${data.totalBeratAwal.toFixed(2)} kg`;
    statAkhir.textContent = `${data.totalBeratAkhir.toFixed(2)} kg`;
    statSusut.textContent = `${data.totalSusut.toFixed(2)} kg`;

    countSiap.textContent = data.jumlahSiapDigiling;
    countJemur.textContent = data.jumlahPerluPenjemuran;
    countOven.textContent = data.jumlahPerluOven;

    resultTbody.innerHTML = data.daftarBalGiling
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
      .join("");

    idealList.innerHTML =
      data.balIdeal.length === 0
        ? `<li>Tidak ada bal dengan kadar air ideal (12% - 18%).</li>`
        : data.balIdeal.map((item) => `<li>${OurBakoAPI.escapeHtml(item)}</li>`).join("");

    infoList.innerHTML = data.infoLengkap
      .map((info) => `<li>${OurBakoAPI.escapeHtml(info)}</li>`)
      .join("");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearError();

    const id = inputId.value.trim();
    const berat = parseFloat(inputBerat.value);
    const kadarair = parseFloat(inputKadar.value);
    const posisidaun = inputPosisi.value;

    if (!id) {
      showError("ID Bal tidak boleh kosong.");
      return;
    }
    if (Number.isNaN(berat) || berat <= 0) {
      showError("Berat awal harus berupa angka lebih dari 0.");
      return;
    }
    if (Number.isNaN(kadarair) || kadarair < 0 || kadarair > 100) {
      showError("Kadar air harus antara 0% sampai 100%.");
      return;
    }

    daftarBal.push({ id, berat, kadarair, posisidaun });
    renderQueue();

    inputBerat.value = "";
    inputKadar.value = "";
    suggestNextId();
    inputBerat.focus();
  });

  queueTbody.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-remove");
    if (!btn) return;
    const idx = Number(btn.dataset.index);
    daftarBal.splice(idx, 1);
    renderQueue();
  });

  btnClear.addEventListener("click", () => {
    if (!confirm("Kosongkan semua bal di antrean saat ini?")) return;
    daftarBal.length = 0;
    hasilTerakhir = null;
    renderQueue();
    resultContent.classList.add("hidden");
    resultPlaceholder.classList.remove("hidden");
    clearError();
    suggestNextId();
  });

  btnSample.addEventListener("click", () => {
    clearError();
    daftarBal.length = 0;
    daftarBal.push(
      { id: "TB-01", berat: 100.5, kadarair: 15.0, posisidaun: "atas" },
      { id: "TB-02", berat: 95.0, kadarair: 19.5, posisidaun: "bawah" },
      { id: "TB-03", berat: 80.0, kadarair: 10.5, posisidaun: "tengah" }
    );
    renderQueue();
    suggestNextId();
  });

  btnProses.addEventListener("click", async () => {
    clearError();
    btnProses.disabled = true;
    const originalText = btnProses.textContent;
    btnProses.textContent = "Memproses...";

    try {
      const data = await OurBakoAPI.prosesBal(daftarBal);
      renderHasil(data);
    } catch (err) {
      showError(err.message || "Gagal terhubung ke server.");
    } finally {
      btnProses.disabled = daftarBal.length === 0;
      btnProses.textContent = originalText;
    }
  });

  btnSimpanBatch.addEventListener("click", async () => {
    if (!hasilTerakhir) return;
    btnSimpanBatch.disabled = true;
    saveFeedback.classList.add("hidden");

    try {
      const { record } = await OurBakoAPI.saveBatch({
        daftarBal: [...daftarBal],
        hasil: hasilTerakhir,
        catatan: inputCatatan.value
      });
      saveFeedback.className = "alert alert-success";
      saveFeedback.innerHTML = `Batch <strong>${OurBakoAPI.escapeHtml(record.kodeBatch)}</strong> berhasil disimpan. <a href="/static/gudang.html" style="color: inherit; font-weight: 700;">Lihat Data Gudang</a>`;
      inputCatatan.value = "";
    } catch (err) {
      saveFeedback.className = "alert alert-error";
      saveFeedback.textContent = err.message || "Gagal menyimpan batch.";
      btnSimpanBatch.disabled = false;
    }
  });

  suggestNextId();
  renderQueue();
})();
