(function () {
  "use strict";

  const D = window.NotaKosData;
  const R = window.NotaKosReceipt;

  let state = D.loadState();
  let activeFilter = "semua";
  let activeReceiptTx = null;
  let toastTimer = null;

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.hidden = false;
  }

  function closeAllModals() {
    document.querySelectorAll(".modal-backdrop").forEach((m) => {
      m.hidden = true;
    });
  }

  function shortRupiah(amount) {
    const n = Number(amount) || 0;
    if (Math.abs(n) >= 1000000) {
      const jt = (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1).replace(".", ",");
      return `Rp ${jt} jt`;
    }
    if (Math.abs(n) >= 1000) {
      return `Rp ${Math.round(n / 1000)} rb`;
    }
    return `Rp ${n}`;
  }

  function monthKeyFromIso(iso) {
    return String(iso || "").slice(0, 7);
  }

  function monthLabel(ym) {
    const parts = ym.split("-");
    if (parts.length !== 2) return ym;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  }

  function persistAndRender() {
    D.saveState(state);
    renderAll();
  }

  function renderAll() {
    $("headerKosName").textContent = state.settings.kosName || "NotaKos";
    renderRoomsView();
    renderFinanceView();
    renderSettingsView();
  }

  function renderRoomsView() {
    const today = D.isoToday();
    const thisMonth = monthKeyFromIso(today);

    const occupiedRooms = state.rooms.filter((r) => r.occupied);
    const dueRooms = occupiedRooms
      .map((r) => ({ room: r, st: D.computeRoomStatus(r, today) }))
      .filter((x) => x.st.code === "telat" || x.st.code === "segera")
      .sort((a, b) => (a.st.daysLeft ?? 99) - (b.st.daysLeft ?? 99));

    const monthIn = state.transactions
      .filter((tx) => tx.kind === "in" && monthKeyFromIso(tx.date) === thisMonth)
      .reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0);

    $("kpiOccupied").textContent = `${occupiedRooms.length}/${state.rooms.length}`;
    $("kpiDue").textContent = String(dueRooms.length);
    $("kpiMonthIn").textContent = shortRupiah(monthIn);
    $("roomsTotalBadge").textContent = `${state.rooms.length} kamar`;

    // Kartu Segera Tagih
    const urgentSection = $("urgentSection");
    const urgentList = $("urgentList");
    if (dueRooms.length === 0) {
      urgentSection.hidden = true;
      urgentList.innerHTML = "";
    } else {
      urgentSection.hidden = false;
      $("urgentCountBadge").textContent = `${dueRooms.length} kamar`;
      urgentList.innerHTML = dueRooms
        .map(({ room, st }) => {
          const waUrl = R.buildWaBillingUrl(room, state.settings);
          const isUrgentRed = st.code === "telat" || st.daysLeft === 0;
          const rowCls = isUrgentRed ? "is-telat" : "is-segera";
          const btnCls = isUrgentRed ? "btn-wa-mini" : "btn-wa-mini is-soft";
          const btnLabel = isUrgentRed ? "Tagih WA" : "Ingatkan";
          return `
            <div class="urgent-row ${rowCls}">
              <div class="urgent-info">
                <div class="urgent-title">Kamar ${esc(room.number)} · ${esc(room.tenantName || "Penyewa")}</div>
                <div class="urgent-meta-row">
                  <span class="pill ${esc(st.pillClass)}">${esc(st.label)}</span>
                  <strong class="urgent-amount">${esc(D.formatRupiah(room.price))}</strong>
                </div>
              </div>
              <a class="${btnCls}" href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" data-wa-room="${esc(room.id)}">${btnLabel}</a>
            </div>
          `;
        })
        .join("");
    }

    // Denah Kamar sesuai filter
    const filtered = state.rooms.filter((room) => {
      const st = D.computeRoomStatus(room, today);
      if (activeFilter === "tagih") return st.code === "telat" || st.code === "segera";
      if (activeFilter === "lunas") return st.code === "lunas";
      if (activeFilter === "dp") return Boolean(room.bookingNext);
      if (activeFilter === "kosong") return st.code === "kosong";
      return true;
    });

    const grid = $("roomGrid");
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column: span 2;">Belum ada kamar pada saringan ini.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((room) => {
        const st = D.computeRoomStatus(room, today);
        const typeLabel = room.billingType === "harian" ? "Harian" : room.billingType === "mingguan" ? "Mingguan" : "Bulanan";
        const tenantLine = room.occupied ? room.tenantName || "Terisi" : "Belum ada penyewa";
        const dpBadge = room.bookingNext
          ? `<span class="pill pill-warn">DP: ${esc(room.bookingNext.name)}</span>`
          : "";
        const cardStatus = st.code === "telat" || st.daysLeft === 0 ? "telat" : st.code;
        return `
          <button type="button" class="room-card status-${esc(cardStatus)}" data-open-room="${esc(room.id)}">
            <div class="room-top">
              <span class="room-num">Kamar ${esc(room.number)}</span>
              <span class="room-type-tag">${esc(typeLabel)}</span>
            </div>
            <div class="room-tenant">${esc(tenantLine)}</div>
            <div class="room-price">${esc(D.formatRupiah(room.price))}</div>
            <div class="room-badges">
              <span class="pill ${esc(st.pillClass)}">${esc(st.label)}</span>
              ${dpBadge}
            </div>
          </button>
        `;
      })
      .join("");
  }

  function renderFinanceView() {
    const sel = $("financePeriodSelect");
    const prevVal = sel.value || "all";

    const months = Array.from(
      new Set(state.transactions.map((tx) => monthKeyFromIso(tx.date)).filter(Boolean))
    ).sort((a, b) => b.localeCompare(a));

    sel.innerHTML =
      `<option value="all">Semua Waktu</option>` +
      months.map((m) => `<option value="${esc(m)}">${esc(monthLabel(m))}</option>`).join("");

    sel.value = prevVal === "all" || months.includes(prevVal) ? prevVal : "all";
    const chosen = sel.value;

    const visibleTx = state.transactions
      .filter((tx) => (chosen === "all" ? true : monthKeyFromIso(tx.date) === chosen))
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

    let totalIn = 0;
    let totalOut = 0;
    visibleTx.forEach((tx) => {
      if (tx.kind === "in") totalIn += Number(tx.amount) || 0;
      else totalOut += Number(tx.amount) || 0;
    });

    $("finTotalIn").textContent = `${totalIn > 0 ? "+" : ""}${D.formatRupiah(totalIn)}`;
    $("finTotalOut").textContent = `${totalOut > 0 ? "-" : ""}${D.formatRupiah(totalOut)}`;
    $("finNet").textContent = D.formatRupiah(totalIn - totalOut);
    $("ledgerCountBadge").textContent = `${visibleTx.length} catatan`;
    $("lastBackupText").textContent = state.lastBackupAt
      ? `Cadangan terakhir: ${state.lastBackupAt}`
      : "Belum pernah dicadangkan (klik tombol di atas kapan saja)";

    const ledger = $("ledgerList");
    if (visibleTx.length === 0) {
      ledger.innerHTML = `<div class="empty-state">Belum ada transaksi pada periode ini.</div>`;
      return;
    }

    ledger.innerHTML = visibleTx
      .map((tx) => {
        const isIn = tx.kind === "in";
        const title = isIn
          ? `${tx.roomNumber ? `Kamar ${tx.roomNumber} · ` : ""}${tx.tenantName || tx.category}`
          : tx.category || "Pengeluaran";
        const receiptBtn = isIn
          ? `<button type="button" class="btn-link-mini" data-show-receipt="${esc(tx.id)}">Lihat Kwitansi</button>`
          : "";
        return `
          <div class="ledger-row ${isIn ? "is-in" : "is-out"}">
            <div class="ledger-main">
              <div class="ledger-title">${esc(title)}</div>
              <div class="ledger-sub">${esc(D.formatDateId(tx.date))} · ${esc(tx.note || tx.category)}</div>
            </div>
            <div class="ledger-right">
              <div class="ledger-amt ${isIn ? "is-in" : "is-out"}">${isIn ? "+" : "-"}${esc(D.formatRupiah(tx.amount))}</div>
              ${receiptBtn}
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderSettingsView() {
    $("setKosName").value = state.settings.kosName || "";
    $("setKosAddress").value = state.settings.kosAddress || "";
    $("setBankInfo").value = state.settings.bankInfo || "";
    $("setWaTemplate").value = state.settings.waTemplate || D.DEFAULT_WA_TEMPLATE;
  }

  function openRoomDetail(roomId) {
    const room = state.rooms.find((r) => r.id === roomId);
    if (!room) return;
    const st = D.computeRoomStatus(room);
    const typeLabel = room.billingType === "harian" ? "Harian" : room.billingType === "mingguan" ? "Mingguan" : "Bulanan";

    $("detailRoomTitle").textContent = `Kamar ${room.number}`;
    $("detailRoomSub").textContent = `${typeLabel} · ${D.formatRupiah(room.price)}`;

    const lastTx = state.transactions
      .filter((tx) => tx.kind === "in" && tx.roomId === room.id)
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];

    const waUrl = R.buildWaBillingUrl(room, state.settings);

    const bookingBlock = room.bookingNext
      ? `
        <div class="detail-callout">
          <strong>Booking / DP Bulan Depan:</strong><br>
          ${esc(room.bookingNext.name)} · DP ${esc(D.formatRupiah(room.bookingNext.amount))} · Rencana masuk ${esc(D.formatDateId(room.bookingNext.moveInDate))}
        </div>
      `
      : "";

    const body = $("detailRoomBody");
    body.innerHTML = `
      <div class="detail-list">
        <div class="detail-line"><span>Status</span><strong><span class="pill ${esc(st.pillClass)}">${esc(st.label)}</span></strong></div>
        <div class="detail-line"><span>Penyewa</span><strong>${esc(room.occupied ? room.tenantName || "-" : "Kosong")}</strong></div>
        <div class="detail-line"><span>No. WhatsApp</span><strong>${esc(room.occupied ? room.tenantPhone || "-" : "-")}</strong></div>
        <div class="detail-line"><span>Jatuh Tempo</span><strong>${esc(room.occupied ? D.formatDateId(room.dueDate) : "-")}</strong></div>
        <div class="detail-line"><span>Catatan</span><strong>${esc(room.note || "-")}</strong></div>
      </div>
      ${bookingBlock}
      <div class="modal-actions">
        ${room.occupied ? `<button type="button" class="btn-primary btn-full" id="actPayRoom">Catat Bayar &amp; Buat Kwitansi</button>` : ""}
        ${room.occupied ? `<a class="btn-secondary btn-full" href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" id="actWaRoom">Kirim Tagihan Sopan via WA</a>` : ""}
        ${lastTx ? `<button type="button" class="btn-secondary btn-full" id="actLastReceipt">Lihat Kwitansi Terakhir (${esc(D.formatDateId(lastTx.date))})</button>` : ""}
        <button type="button" class="btn-secondary btn-full" id="actEditRoom">Ubah Data / Booking DP Kamar</button>
      </div>
    `;

    const btnPay = $("actPayRoom");
    if (btnPay) {
      btnPay.addEventListener("click", () => {
        closeAllModals();
        openPaymentModal(room.id);
      });
    }
    const btnWa = $("actWaRoom");
    if (btnWa) {
      btnWa.addEventListener("click", () => {
        if (!R.normalizeWaPhone(room.tenantPhone)) {
          showToast("Nomor WA belum diisi — pilih kontak penyewa secara manual di WhatsApp.");
        }
      });
    }
    const btnRec = $("actLastReceipt");
    if (btnRec && lastTx) {
      btnRec.addEventListener("click", () => {
        closeAllModals();
        openReceiptModal(lastTx);
      });
    }
    $("actEditRoom").addEventListener("click", () => {
      closeAllModals();
      openRoomFormModal(room.id);
    });

    openModal("modalRoomDetail");
  }

  function toggleRoomFormFields() {
    const isOccupied = $("rfOccupied").value === "terisi";
    $("tenantFieldsWrap").hidden = !isOccupied;
    $("bookingFieldsWrap").hidden = !$("rfHasBooking").checked;
  }

  function openRoomFormModal(roomId) {
    const isEdit = Boolean(roomId);
    const room = isEdit ? state.rooms.find((r) => r.id === roomId) : null;
    $("roomFormTitle").textContent = isEdit ? `Ubah Kamar ${room.number}` : "Tambah Kamar Baru";
    $("rfId").value = room ? room.id : "";
    $("rfNumber").value = room ? room.number : "";
    $("rfBillingType").value = room ? room.billingType : "bulanan";
    $("rfPrice").value = room ? room.price : 750000;
    $("rfOccupied").value = room ? (room.occupied ? "terisi" : "kosong") : "terisi";
    $("rfTenantName").value = room ? room.tenantName || "" : "";
    $("rfTenantPhone").value = room ? room.tenantPhone || "" : "";
    $("rfDueDate").value = room ? room.dueDate || D.addMonthsIso(D.isoToday(), 1) : D.addMonthsIso(D.isoToday(), 1);
    $("rfNote").value = room ? room.note || "" : "";

    const hasBooking = Boolean(room && room.bookingNext);
    $("rfHasBooking").checked = hasBooking;
    $("rfBookingName").value = hasBooking ? room.bookingNext.name || "" : "";
    $("rfBookingAmount").value = hasBooking ? room.bookingNext.amount || 0 : "";
    $("rfBookingDate").value = hasBooking ? room.bookingNext.moveInDate || "" : D.addDaysIso(D.isoToday(), 14);
    $("btnDeleteRoom").hidden = !isEdit;

    toggleRoomFormFields();
    openModal("modalRoomForm");
  }

  function openPaymentModal(roomId) {
    const room = state.rooms.find((r) => r.id === roomId);
    if (!room) return;
    $("pfRoomId").value = room.id;
    $("pfRoomSummary").textContent = `Kamar ${room.number} · ${room.tenantName || "Penyewa"} (Tarif ${D.formatRupiah(room.price)})`;
    $("pfType").value = "lunas";
    $("pfDate").value = D.isoToday();
    $("pfAmount").value = room.price;
    $("pfNote").value = `Sewa ${room.billingType} Kamar ${room.number}`;
    openModal("modalPayment");
  }

  function openReceiptModal(tx) {
    activeReceiptTx = tx;
    const canvas = $("receiptCanvas");
    R.renderReceiptCanvas(canvas, tx, state.settings);
    $("receiptShareHint").textContent = "";
    openModal("modalReceipt");
  }

  function bindEvents() {
    // Bottom nav switching
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.view;
        document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll(".view-panel").forEach((p) => p.classList.toggle("is-active", p.id === target));
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    });

    // Room status filter chips
    document.querySelectorAll(".filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        activeFilter = chip.dataset.filter;
        document.querySelectorAll(".filter-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
        renderRoomsView();
      });
    });

    // Open room detail via delegation
    $("roomGrid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-open-room]");
      if (card) openRoomDetail(card.dataset.openRoom);
    });

    // Notify when clicking Tagih WA on a room without a WA number
    $("urgentList").addEventListener("click", (e) => {
      const link = e.target.closest("[data-wa-room]");
      if (!link) return;
      const room = state.rooms.find((r) => r.id === link.dataset.waRoom);
      if (room && !R.normalizeWaPhone(room.tenantPhone)) {
        showToast("Nomor WA belum diisi — pilih kontak penyewa secara manual di WhatsApp.");
      }
    });

    // Open receipt from ledger
    $("ledgerList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-show-receipt]");
      if (!btn) return;
      const tx = state.transactions.find((t) => t.id === btn.dataset.showReceipt);
      if (tx) openReceiptModal(tx);
    });

    // Topbar add room
    $("btnQuickAddRoom").addEventListener("click", () => openRoomFormModal(null));

    // Close modals
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closeAllModals);
    });
    document.querySelectorAll(".modal-backdrop").forEach((bg) => {
      bg.addEventListener("click", (e) => {
        if (e.target === bg) closeAllModals();
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });

    // Room form dynamic toggles
    $("rfOccupied").addEventListener("change", toggleRoomFormFields);
    $("rfHasBooking").addEventListener("change", toggleRoomFormFields);

    // Save Room Form
    $("roomForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = $("rfId").value || `rm-${Date.now()}`;
      const number = $("rfNumber").value.trim();
      const price = Math.max(0, Number($("rfPrice").value) || 0);
      const occupied = $("rfOccupied").value === "terisi";
      if (!number) {
        showToast("Nomor kamar wajib diisi.");
        return;
      }

      const normalizedNum = number.toLowerCase();
      const duplicateRoom = state.rooms.find(
        (r) => r.id !== id && String(r.number || "").trim().toLowerCase() === normalizedNum
      );
      if (duplicateRoom) {
        showToast(`Kamar ${duplicateRoom.number} sudah ada. Gunakan nomor kamar lain.`);
        $("rfNumber").focus();
        return;
      }

      const hasBooking = $("rfHasBooking").checked;
      const bookingNext = hasBooking
        ? {
            name: $("rfBookingName").value.trim() || "Calon Penyewa",
            amount: Math.max(0, Number($("rfBookingAmount").value) || 0),
            moveInDate: $("rfBookingDate").value || D.isoToday(),
          }
        : null;

      const nextRoom = {
        id,
        number,
        billingType: $("rfBillingType").value,
        price,
        occupied,
        tenantName: occupied ? $("rfTenantName").value.trim() || "Penyewa" : "",
        tenantPhone: occupied ? $("rfTenantPhone").value.trim() : "",
        dueDate: occupied ? $("rfDueDate").value || D.isoToday() : "",
        note: $("rfNote").value.trim(),
        bookingNext,
      };

      const idx = state.rooms.findIndex((r) => r.id === id);
      if (idx >= 0) state.rooms[idx] = nextRoom;
      else state.rooms.push(nextRoom);

      closeAllModals();
      persistAndRender();
      showToast(`Kamar ${number} berhasil disimpan.`);
    });

    // Delete room
    $("btnDeleteRoom").addEventListener("click", () => {
      const id = $("rfId").value;
      const room = state.rooms.find((r) => r.id === id);
      if (!room) return;
      if (!window.confirm(`Hapus Kamar ${room.number} dari daftar?`)) return;
      state.rooms = state.rooms.filter((r) => r.id !== id);
      closeAllModals();
      persistAndRender();
      showToast(`Kamar ${room.number} dihapus.`);
    });

    // Save Payment + open receipt immediately
    $("paymentForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const room = state.rooms.find((r) => r.id === $("pfRoomId").value);
      if (!room) return;
      const payType = $("pfType").value;
      const amount = Math.max(0, Number($("pfAmount").value) || 0);
      if (amount <= 0) {
        showToast("Nominal pembayaran harus lebih dari 0.");
        return;
      }

      const categoryMap = {
        lunas: "Sewa Lunas",
        cicil: "Cicil / DP",
        tambahan: "Biaya Tambahan",
      };

      const tx = {
        id: `tx-${Date.now()}`,
        kind: "in",
        roomId: room.id,
        roomNumber: room.number,
        tenantName: room.tenantName || "Penyewa",
        category: categoryMap[payType] || "Sewa Lunas",
        amount,
        date: $("pfDate").value || D.isoToday(),
        note: $("pfNote").value.trim() || `Pembayaran Kamar ${room.number}`,
      };

      state.transactions.unshift(tx);
      if (payType === "lunas") {
        room.dueDate = D.advanceDueDate(room);
      }

      closeAllModals();
      persistAndRender();
      openReceiptModal(tx);
      showToast("Pembayaran tercatat & kwitansi siap kirim.");
    });

    // Finance period filter
    $("financePeriodSelect").addEventListener("change", renderFinanceView);

    // Expense modal & submit
    $("btnAddExpense").addEventListener("click", () => {
      $("efDate").value = D.isoToday();
      $("efAmount").value = "";
      $("efNote").value = "";
      openModal("modalExpense");
    });

    $("expenseForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const amount = Math.max(0, Number($("efAmount").value) || 0);
      if (amount <= 0) {
        showToast("Nominal pengeluaran harus lebih dari 0.");
        return;
      }
      state.transactions.unshift({
        id: `tx-${Date.now()}`,
        kind: "out",
        roomId: "",
        roomNumber: "",
        tenantName: "",
        category: $("efCategory").value,
        amount,
        date: $("efDate").value || D.isoToday(),
        note: $("efNote").value.trim() || $("efCategory").value,
      });
      closeAllModals();
      persistAndRender();
      showToast("Pengeluaran kos berhasil dicatat.");
    });

    // Export Excel CSV (semua riwayat tanpa batas atau sesuai filter)
    $("btnExportExcel").addEventListener("click", () => {
      const chosen = $("financePeriodSelect").value || "all";
      const rows = state.transactions.filter((tx) =>
        chosen === "all" ? true : monthKeyFromIso(tx.date) === chosen
      );
      if (rows.length === 0) {
        showToast("Belum ada transaksi untuk diunduh.");
        return;
      }
      D.exportExcelCsv(state, rows);
      showToast(`Rekap Excel (${rows.length} catatan) diunduh.`);
    });

    // Backup & Restore (Brankas Data Sendiri)
    $("btnBackupData").addEventListener("click", () => {
      state = D.exportBackupFile(state);
      renderFinanceView();
      showToast("File cadangan diunduh — simpan ke WA sendiri / Drive.");
    });

    $("btnRestoreTrigger").addEventListener("click", () => {
      $("restoreFileInput").value = "";
      $("restoreFileInput").click();
    });

    $("restoreFileInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const restored = D.validateImportedState(String(reader.result || ""));
          state = restored;
          persistAndRender();
          showToast(`Data pulih utuh (${state.rooms.length} kamar, ${state.transactions.length} transaksi).`);
        } catch (err) {
          showToast(err.message || "File cadangan tidak valid.");
        }
      };
      reader.readAsText(file, "utf-8");
    });

    // Receipt Share & Download
    $("btnShareReceipt").addEventListener("click", async () => {
      if (!activeReceiptTx) return;
      try {
        const res = await R.shareReceiptImage($("receiptCanvas"), activeReceiptTx, state.settings);
        if (res.method === "download") {
          $("receiptShareHint").textContent = "Gambar kwitansi tersimpan — tinggal lampirkan ke chat WA penyewa.";
        }
      } catch (err) {
        if (err && err.name !== "AbortError") {
          showToast("Gagal membagikan gambar, silakan tekan Simpan Gambar.");
        }
      }
    });

    $("btnDownloadReceipt").addEventListener("click", () => {
      if (!activeReceiptTx) return;
      R.downloadReceiptImage($("receiptCanvas"), activeReceiptTx);
      showToast("Gambar kwitansi tersimpan.");
    });

    // Settings form
    $("settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.settings = {
        kosName: $("setKosName").value.trim() || "NotaKos",
        kosAddress: $("setKosAddress").value.trim(),
        bankInfo: $("setBankInfo").value.trim(),
        waTemplate: $("setWaTemplate").value.trim() || D.DEFAULT_WA_TEMPLATE,
      };
      persistAndRender();
      showToast("Pengaturan kos tersimpan.");
    });

    // Reset Demo & Clear All
    $("btnResetDemo").addEventListener("click", () => {
      if (!window.confirm("Muat ulang 10 kamar contoh Kos Melati? Data saat ini akan diganti.")) return;
      state = D.createDemoState();
      persistAndRender();
      showToast("10 kamar contoh Kos Melati dimuat ulang.");
    });

    $("btnClearAll").addEventListener("click", () => {
      if (!window.confirm("Kosongkan semua kamar & transaksi? Pastikan sudah Simpan Cadangan dulu.")) return;
      state = D.createEmptyState(state.settings);
      persistAndRender();
      showToast("Semua data dikosongkan.");
    });
  }

  bindEvents();
  renderAll();
})();
