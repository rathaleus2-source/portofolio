(function (global) {
  "use strict";

  const STORAGE_KEY = "notakos_state_v1";
  const LEGACY_STORAGE_KEY = "bukukos_state_v1";

  const DEFAULT_WA_TEMPLATE =
    "Assalamu'alaikum / Halo Kak {nama}, sekadar mengingatkan sewa {kos} Kamar {kamar} sebesar {nominal} jatuh tempo pada {jatuh_tempo}. Pembayaran bisa ke {rekening}. Terima kasih ya Kak.";

  function isoToday() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDaysIso(baseIso, days) {
    const d = new Date(`${baseIso}T00:00:00`);
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addMonthsIso(baseIso, months) {
    const d = new Date(`${baseIso}T00:00:00`);
    const origDay = d.getDate();
    d.setMonth(d.getMonth() + months);
    if (d.getDate() < origDay) {
      d.setDate(0);
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function diffDays(targetIso, fromIso) {
    if (!targetIso) return 999;
    const a = new Date(`${targetIso}T00:00:00`).getTime();
    const b = new Date(`${fromIso}T00:00:00`).getTime();
    return Math.round((a - b) / 86400000);
  }

  function formatRupiah(amount) {
    const num = Number(amount) || 0;
    const sign = num < 0 ? "-" : "";
    return `${sign}Rp ${Math.abs(num).toLocaleString("id-ID")}`;
  }

  function formatDateId(iso) {
    if (!iso) return "-";
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function createDemoState() {
    const today = isoToday();
    const monthMinus1 = addMonthsIso(today, -1);
    const monthMinus4 = addMonthsIso(today, -4);
    const monthMinus14 = addMonthsIso(today, -14);

    return {
      version: 1,
      lastBackupAt: "",
      settings: {
        kosName: "Kos Melati",
        kosAddress: "Jl. Mawar No. 12, Sleman, Yogyakarta",
        bankInfo: "BCA 1234567890 a.n. Ibu Sari",
        waTemplate: DEFAULT_WA_TEMPLATE,
      },
      rooms: [
        {
          id: "rm-101",
          number: "101",
          billingType: "bulanan",
          price: 850000,
          occupied: true,
          tenantName: "Raka Pratama",
          tenantPhone: "081234560101",
          dueDate: addDaysIso(today, -3),
          note: "AC + parkir motor",
          bookingNext: null,
        },
        {
          id: "rm-102",
          number: "102",
          billingType: "bulanan",
          price: 750000,
          occupied: true,
          tenantName: "Nadia Putri",
          tenantPhone: "081234560102",
          dueDate: today,
          note: "Kamar mandi dalam",
          bookingNext: null,
        },
        {
          id: "rm-103",
          number: "103",
          billingType: "bulanan",
          price: 850000,
          occupied: true,
          tenantName: "Bagas Saputra",
          tenantPhone: "081234560103",
          dueDate: addDaysIso(today, 2),
          note: "Keluar akhir bulan ini",
          bookingNext: {
            name: "Dika Mahendra",
            amount: 300000,
            moveInDate: addDaysIso(today, 14),
          },
        },
        {
          id: "rm-104",
          number: "104",
          billingType: "bulanan",
          price: 700000,
          occupied: true,
          tenantName: "Siti Aisyah",
          tenantPhone: "081234560104",
          dueDate: addDaysIso(today, 18),
          note: "Sudah lunas bulan ini",
          bookingNext: null,
        },
        {
          id: "rm-105",
          number: "105",
          billingType: "bulanan",
          price: 700000,
          occupied: true,
          tenantName: "Fajar Hidayat",
          tenantPhone: "081234560105",
          dueDate: addDaysIso(today, 22),
          note: "Termasuk WiFi",
          bookingNext: null,
        },
        {
          id: "rm-106",
          number: "106",
          billingType: "bulanan",
          price: 900000,
          occupied: true,
          tenantName: "Lina Marlina",
          tenantPhone: "081234560106",
          dueDate: addDaysIso(today, 25),
          note: "AC + kulkas mini",
          bookingNext: null,
        },
        {
          id: "rm-107",
          number: "107",
          billingType: "harian",
          price: 120000,
          occupied: true,
          tenantName: "Budi Santoso",
          tenantPhone: "081234560107",
          dueDate: addDaysIso(today, 1),
          note: "Sewa harian tamu (3 malam)",
          bookingNext: null,
        },
        {
          id: "rm-108",
          number: "108",
          billingType: "bulanan",
          price: 750000,
          occupied: false,
          tenantName: "",
          tenantPhone: "",
          dueDate: "",
          note: "Siap huni, sudah dicat ulang",
          bookingNext: {
            name: "Reza Kurniawan",
            amount: 250000,
            moveInDate: addDaysIso(today, 5),
          },
        },
        {
          id: "rm-109",
          number: "109",
          billingType: "bulanan",
          price: 700000,
          occupied: false,
          tenantName: "",
          tenantPhone: "",
          dueDate: "",
          note: "Lantai 2 dekat jemuran",
          bookingNext: null,
        },
        {
          id: "rm-110",
          number: "110",
          billingType: "mingguan",
          price: 300000,
          occupied: true,
          tenantName: "Agus Wijaya",
          tenantPhone: "081234560110",
          dueDate: addDaysIso(today, 5),
          note: "Magang proyek 1 bulan",
          bookingNext: null,
        },
      ],
      transactions: [
        {
          id: "tx-1",
          kind: "in",
          roomId: "rm-104",
          roomNumber: "104",
          tenantName: "Siti Aisyah",
          category: "Sewa Lunas",
          amount: 700000,
          date: today,
          note: "Sewa bulanan lunas",
        },
        {
          id: "tx-2",
          kind: "in",
          roomId: "rm-105",
          roomNumber: "105",
          tenantName: "Fajar Hidayat",
          category: "Sewa Lunas",
          amount: 700000,
          date: addDaysIso(today, -1),
          note: "Sewa bulanan lunas",
        },
        {
          id: "tx-3",
          kind: "in",
          roomId: "rm-106",
          roomNumber: "106",
          tenantName: "Lina Marlina",
          category: "Sewa Lunas",
          amount: 900000,
          date: addDaysIso(today, -2),
          note: "Sewa AC lunas",
        },
        {
          id: "tx-4",
          kind: "in",
          roomId: "rm-103",
          roomNumber: "103",
          tenantName: "Dika Mahendra",
          category: "Booking DP",
          amount: 300000,
          date: addDaysIso(today, -1),
          note: "DP booking kamar 103 bulan depan",
        },
        {
          id: "tx-5",
          kind: "out",
          roomId: "",
          roomNumber: "",
          tenantName: "",
          category: "Listrik & Air",
          amount: 320000,
          date: addDaysIso(today, -2),
          note: "Token listrik lorong & pompa air",
        },
        {
          id: "tx-6",
          kind: "out",
          roomId: "",
          roomNumber: "",
          tenantName: "",
          category: "WiFi / Internet",
          amount: 275000,
          date: addDaysIso(today, -3),
          note: "Tagihan WiFi kos bulan ini",
        },
        {
          id: "tx-7",
          kind: "in",
          roomId: "rm-101",
          roomNumber: "101",
          tenantName: "Raka Pratama",
          category: "Sewa Lunas",
          amount: 850000,
          date: monthMinus1,
          note: "Sewa bulan sebelumnya",
        },
        {
          id: "tx-8",
          kind: "in",
          roomId: "rm-102",
          roomNumber: "102",
          tenantName: "Nadia Putri",
          category: "Sewa Lunas",
          amount: 750000,
          date: monthMinus4,
          note: "Arsip 4 bulan lalu (bebas cek)",
        },
        {
          id: "tx-9",
          kind: "in",
          roomId: "rm-104",
          roomNumber: "104",
          tenantName: "Siti Aisyah",
          category: "Sewa Lunas",
          amount: 700000,
          date: monthMinus14,
          note: "Arsip > 1 tahun lalu (tanpa batas)",
        },
      ],
    };
  }

  function createEmptyState(prevSettings) {
    return {
      version: 1,
      lastBackupAt: "",
      settings: prevSettings || createDemoState().settings,
      rooms: [],
      transactions: [],
    };
  }

  function loadState() {
    try {
      const raw =
        global.localStorage.getItem(STORAGE_KEY) ||
        global.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) {
        const demo = createDemoState();
        saveState(demo);
        return demo;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.rooms) || !Array.isArray(parsed.transactions)) {
        throw new Error("Struktur data tidak valid");
      }
      parsed.settings = Object.assign(createDemoState().settings, parsed.settings || {});
      if (!global.localStorage.getItem(STORAGE_KEY)) {
        saveState(parsed);
      }
      return parsed;
    } catch (_) {
      const demo = createDemoState();
      saveState(demo);
      return demo;
    }
  }

  function saveState(state) {
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function computeRoomStatus(room, todayIso) {
    const today = todayIso || isoToday();
    if (!room.occupied) {
      return { code: "kosong", label: "Kosong", pillClass: "pill-neutral", daysLeft: null };
    }
    const left = diffDays(room.dueDate, today);
    if (left < 0) {
      return {
        code: "telat",
        label: `Telat ${Math.abs(left)} hari`,
        pillClass: "pill-danger",
        daysLeft: left,
      };
    }
    if (left === 0) {
      return {
        code: "segera",
        label: "Jatuh tempo hari ini",
        pillClass: "pill-danger",
        daysLeft: 0,
      };
    }
    if (left <= 3) {
      return {
        code: "segera",
        label: `${left} hari lagi`,
        pillClass: "pill-warn",
        daysLeft: left,
      };
    }
    return {
      code: "lunas",
      label: "Lunas",
      pillClass: "pill-ok",
      daysLeft: left,
    };
  }

  function advanceDueDate(room) {
    const base = room.dueDate || isoToday();
    if (room.billingType === "harian") return addDaysIso(base, 1);
    if (room.billingType === "mingguan") return addDaysIso(base, 7);
    return addMonthsIso(base, 1);
  }

  function validateImportedState(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (_) {
      throw new Error("File cadangan rusak atau bukan format NotaKos.");
    }
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.rooms) || !Array.isArray(parsed.transactions)) {
      throw new Error("Isi file cadangan tidak lengkap. Pilih file cadangan asli NotaKos.");
    }
    parsed.settings = Object.assign(createDemoState().settings, parsed.settings || {});
    return parsed;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportBackupFile(state) {
    const stamped = Object.assign({}, state, {
      lastBackupAt: new Date().toLocaleString("id-ID"),
    });
    saveState(stamped);
    const slug = (stamped.settings.kosName || "notakos").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const suffix = slug && slug !== "notakos" ? `-${slug}` : "";
    const filename = `cadangan-notakos${suffix}-${isoToday()}.json`;
    const blob = new Blob([JSON.stringify(stamped, null, 2)], { type: "application/json;charset=utf-8" });
    triggerDownload(blob, filename);
    return stamped;
  }

  function csvEscape(val) {
    const s = String(val == null ? "" : val).replace(/"/g, '""');
    return `"${s}"`;
  }

  function exportExcelCsv(state, transactions) {
    const rows = [
      ["Tanggal", "Jenis", "Kamar", "Penyewa / Pihak", "Kategori", "Pemasukan (Rp)", "Pengeluaran (Rp)", "Catatan"],
    ];
    let totalIn = 0;
    let totalOut = 0;
    transactions.forEach((tx) => {
      const isIn = tx.kind === "in";
      if (isIn) totalIn += Number(tx.amount) || 0;
      else totalOut += Number(tx.amount) || 0;
      rows.push([
        tx.date || "",
        isIn ? "Pemasukan" : "Pengeluaran",
        tx.roomNumber || "-",
        tx.tenantName || "-",
        tx.category || "-",
        isIn ? tx.amount : 0,
        isIn ? 0 : tx.amount,
        tx.note || "",
      ]);
    });
    rows.push(["", "", "", "", "TOTAL", totalIn, totalOut, `Untung Bersih: ${totalIn - totalOut}`]);

    // UTF-8 BOM ensures Indonesian Excel opens columns & characters cleanly
    const csv = "\uFEFF" + rows.map((r) => r.map(csvEscape).join(";")).join("\r\n");
    const slug = (state.settings.kosName || "notakos").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const suffix = slug && slug !== "notakos" ? `-${slug}` : "";
    const filename = `rekap-notakos${suffix}-${isoToday()}.csv`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    triggerDownload(blob, filename);
  }

  global.NotaKosData = {
    DEFAULT_WA_TEMPLATE,
    isoToday,
    addDaysIso,
    addMonthsIso,
    diffDays,
    formatRupiah,
    formatDateId,
    createDemoState,
    createEmptyState,
    loadState,
    saveState,
    computeRoomStatus,
    advanceDueDate,
    validateImportedState,
    exportBackupFile,
    exportExcelCsv,
  };
})(window);
