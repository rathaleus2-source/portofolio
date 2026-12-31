// Isi nomor WhatsApp (format 628xxx tanpa + atau spasi) & email saat siap tayang.
// Selama dibiarkan kosong, tombol kontak menampilkan pemberitahuan jujur alih-alih tautan mati.
const KONTAK_SHIDD = {
  whatsappNumber: "6282220147730",
  whatsappPrefill: "Halo Shidd, saya mau tanya soal pembuatan sistem/otomatisasi.",
  email: "shidd.noeg@gmail.com",
  emailSubject: "Diskusi Proyek Sistem / Bot WhatsApp",
};

const DEMO_SCENARIOS = {
  lembaga: {
    id: "IZN-2026-041",
    title: "Ahmad Fauzi — Izin Pulang 2 Hari",
    meta: "Keperluan: Kontrol dokter keluarga · Bukti transfer terlampir",
    waTarget: "Bot WA Otomatis · Tujuan: Wali Ahmad Fauzi",
    idleMessage:
      "Belum ada pesan keluar. Klik Setujui & Kirim WA atau Tolak di atas — bot hanya mengirim pesan setelah admin menekan persetujuan.",
    idleLog: "Baris #41 · Status: MENUNGGU",
    approvedMessage:
      "Assalamualaikum Bapak/Ibu Wali Ahmad Fauzi.\n\nPengajuan izin pulang 2 hari (IZN-2026-041) sudah DISETUJUI pengurus. Surat izin resmi siap dicetak dan status kehadiran otomatis tercatat Izin di rekap.",
    approvedLog: "Baris #41 · Status: SAH · WA Terkirim",
    rejectedMessage:
      "Assalamualaikum Bapak/Ibu Wali Ahmad Fauzi.\n\nMohon maaf, pengajuan izin IZN-2026-041 belum dapat disetujui karena jadwal ujian berlangsung. Silakan hubungi pengurus untuk penyesuaian.",
    rejectedLog: "Baris #41 · Status: DITOLAK · WA Terkirim",
  },
  umkm: {
    id: "ORD-2026-108",
    title: "Ibu Rina — Servis AC 2 Unit (Besok 10:00)",
    meta: "Alamat: Kec. Sukun · DP masuk Rp 100.000",
    waTarget: "Bot WA Otomatis · Tujuan: Pelanggan (Ibu Rina)",
    idleMessage:
      "Draft pesan sudah disiapkan sistem saat pesanan masuk, namun tetap menunggu konfirmasi admin sebelum terkirim ke WhatsApp pelanggan.",
    idleLog: "Sheets Baris #108 · Status: MENUNGGU ACC",
    approvedMessage:
      "Halo Ibu Rina, pesanan servis AC 2 unit (ORD-2026-108) sudah DIKONFIRMASI admin.\n\nTeknisi terjadwal besok pukul 10:00 WIB. Pengingat otomatis akan dikirim 1 jam sebelum teknisi berangkat.",
    approvedLog: "Sheets Baris #108 · Status: TERJADWAL · WA Terkirim",
    rejectedMessage:
      "Halo Ibu Rina, mohon maaf slot teknisi besok pukul 10:00 sudah penuh untuk pesanan ORD-2026-108.\n\nAdmin kami siap bantu pindahkan ke pukul 14:00 atau hari berikutnya.",
    rejectedLog: "Sheets Baris #108 · Status: JADWAL ULANG · WA Terkirim",
  },
};

function currentTimeWIB() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function setupContacts() {
  const waLinks = document.querySelectorAll('[data-contact="wa"]');
  const emailLinks = document.querySelectorAll('[data-contact="email"]');
  const notice = document.getElementById("contact-notice");
  const noticeText = document.getElementById("contact-notice-text");
  const closeBtn = document.getElementById("btn-close-notice");
  const footerStatus = document.getElementById("footer-contact-status");

  const cleanWa = KONTAK_SHIDD.whatsappNumber.replace(/\D/g, "");
  const cleanEmail = KONTAK_SHIDD.email.trim();

  if (cleanWa) {
    const waUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(KONTAK_SHIDD.whatsappPrefill)}`;
    waLinks.forEach((link) => {
      link.setAttribute("href", waUrl);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    });
  }

  if (cleanEmail) {
    const mailUrl = `mailto:${cleanEmail}?subject=${encodeURIComponent(KONTAK_SHIDD.emailSubject)}`;
    emailLinks.forEach((link) => {
      link.setAttribute("href", mailUrl);
    });
  }

  if (footerStatus) {
    footerStatus.textContent =
      cleanWa || cleanEmail ? "Kontak aktif" : "Mode draf — kontak siap diisi di script.js";
  }

  function showNotice(channel) {
    if (!notice || !noticeText) return;
    noticeText.textContent =
      channel === "wa"
        ? "Nomor WhatsApp belum dipasang (mode draf). Saat siap tayang, isi whatsappNumber di baris paling atas file script.js."
        : "Alamat email belum dipasang (mode draf). Saat siap tayang, isi email di baris paling atas file script.js.";
    notice.hidden = false;
    notice.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  waLinks.forEach((link) => {
    if (!cleanWa) {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        showNotice("wa");
      });
    }
  });

  emailLinks.forEach((link) => {
    if (!cleanEmail) {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        showNotice("email");
      });
    }
  });

  if (closeBtn && notice) {
    closeBtn.addEventListener("click", () => {
      notice.hidden = true;
    });
  }
}

function setupInteractiveDemo() {
  let currentMode = "lembaga";

  const modeButtons = document.querySelectorAll("[data-demo-mode]");
  const recordIdEl = document.getElementById("demo-record-id");
  const recordTitleEl = document.getElementById("demo-record-title");
  const recordMetaEl = document.getElementById("demo-record-meta");
  const statusBadgeEl = document.getElementById("demo-status-badge");
  const waTargetEl = document.getElementById("demo-wa-target");
  const waTimeEl = document.getElementById("demo-wa-time");
  const waBubbleEl = document.getElementById("demo-wa-bubble");
  const sheetValueEl = document.getElementById("demo-sheet-value");

  const approveBtn = document.getElementById("btn-demo-approve");
  const rejectBtn = document.getElementById("btn-demo-reject");
  const resetBtn = document.getElementById("btn-demo-reset");

  function setStatus(state) {
    const scenario = DEMO_SCENARIOS[currentMode];
    if (!scenario) return;

    statusBadgeEl.className = "badge";
    if (state === "approved") {
      statusBadgeEl.classList.add("badge-approved");
      statusBadgeEl.textContent = "Disetujui";
      waBubbleEl.textContent = scenario.approvedMessage;
      waTimeEl.textContent = `Terkirim ${currentTimeWIB()}`;
      sheetValueEl.textContent = scenario.approvedLog;
    } else if (state === "rejected") {
      statusBadgeEl.classList.add("badge-rejected");
      statusBadgeEl.textContent = "Ditolak";
      waBubbleEl.textContent = scenario.rejectedMessage;
      waTimeEl.textContent = `Terkirim ${currentTimeWIB()}`;
      sheetValueEl.textContent = scenario.rejectedLog;
    } else {
      statusBadgeEl.classList.add("badge-pending");
      statusBadgeEl.textContent = "Menunggu ACC";
      waBubbleEl.textContent = scenario.idleMessage;
      waTimeEl.textContent = "Siap kirim";
      sheetValueEl.textContent = scenario.idleLog;
    }
  }

  function renderScenario(mode) {
    currentMode = mode;
    const scenario = DEMO_SCENARIOS[mode];
    if (!scenario) return;

    modeButtons.forEach((btn) => {
      const isSelected = btn.getAttribute("data-demo-mode") === mode;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
    });

    recordIdEl.textContent = scenario.id;
    recordTitleEl.textContent = scenario.title;
    recordMetaEl.textContent = scenario.meta;
    waTargetEl.textContent = scenario.waTarget;
    setStatus("idle");
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      renderScenario(btn.getAttribute("data-demo-mode"));
    });
  });

  approveBtn.addEventListener("click", () => setStatus("approved"));
  rejectBtn.addEventListener("click", () => setStatus("rejected"));
  resetBtn.addEventListener("click", () => setStatus("idle"));

  renderScenario(currentMode);
}

setupContacts();
setupInteractiveDemo();
