const daftarBal = [];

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
const serverStatus = document.getElementById("server-status");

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

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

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
        <td><strong>${escapeHtml(b.id)}</strong></td>
        <td>${b.berat.toFixed(2)} kg</td>
        <td>${b.kadarair.toFixed(1)}%</td>
        <td>${escapeHtml(b.posisidaun)}</td>
        <td class="col-action">
          <button type="button" class="btn-remove" data-index="${idx}">Hapus</button>
        </td>
      </tr>
    `
    )
    .join("");
}

function badgeClassTindakan(tindakan) {
  if (tindakan === "Siap digiling") return "badge badge-success";
  if (tindakan === "Diperlukan Penjemuran") return "badge badge-warn";
  return "badge badge-danger";
}

function renderHasil(data) {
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
        <td><strong>${escapeHtml(bg.id)}</strong></td>
        <td>${escapeHtml(bg.posisidaun)}</td>
        <td><span class="badge badge-grade">${escapeHtml(bg.grade)}</span></td>
        <td>${bg.kadarair.toFixed(1)}%</td>
        <td>${bg.beratawal.toFixed(2)} kg</td>
        <td>${(bg.lossrate * 100).toFixed(0)}%</td>
        <td><strong>${bg.estimasiberatakhir.toFixed(2)} kg</strong></td>
        <td><span class="${badgeClassTindakan(bg.tindakan)}">${escapeHtml(bg.tindakan)}</span></td>
      </tr>
    `
    )
    .join("");

  if (data.balIdeal.length === 0) {
    idealList.innerHTML = `<li>Tidak ada bal dengan kadar air ideal (12% – 18%).</li>`;
  } else {
    idealList.innerHTML = data.balIdeal
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
  }

  infoList.innerHTML = data.infoLengkap
    .map((info) => `<li>${escapeHtml(info)}</li>`)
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
  daftarBal.length = 0;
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
    const res = await fetch("/api/proses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(daftarBal)
    });

    const data = await res.json();
    if (!res.ok) {
      showError(data.error || "Terjadi kesalahan saat memproses data.");
      return;
    }

    renderHasil(data);
  } catch (err) {
    showError("Gagal terhubung ke server Scala Cask. Pastikan server sedang berjalan.");
  } finally {
    btnProses.disabled = daftarBal.length === 0;
    btnProses.textContent = originalText;
  }
});

async function checkServerHealth() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) throw new Error("Unhealthy");
    serverStatus.className = "status-pill status-online";
    serverStatus.innerHTML = `<span class="dot"></span><span>Backend Cask aktif</span>`;
  } catch {
    serverStatus.className = "status-pill status-offline";
    serverStatus.innerHTML = `<span class="dot"></span><span>Backend tidak terhubung</span>`;
  }
}

suggestNextId();
renderQueue();
checkServerHealth();
