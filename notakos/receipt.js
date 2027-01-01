(function (global) {
  "use strict";

  function normalizeWaPhone(raw) {
    const cleaned = String(raw || "").trim();
    if (!cleaned) return "";
    const hasPlus = cleaned.startsWith("+");
    const digits = cleaned.replace(/\D/g, "");
    if (!digits) return "";
    if (hasPlus) return digits;
    if (digits.startsWith("0")) return `62${digits.slice(1)}`;
    return digits;
  }

  function buildWaBillingMessage(room, settings) {
    const D = global.NotaKosData;
    const tpl = (settings && settings.waTemplate) || D.DEFAULT_WA_TEMPLATE;
    return tpl
      .replace(/\{nama\}/gi, room.tenantName || "Kak")
      .replace(/\{kamar\}/gi, room.number || "-")
      .replace(/\{nominal\}/gi, D.formatRupiah(room.price))
      .replace(/\{jatuh_tempo\}/gi, D.formatDateId(room.dueDate))
      .replace(/\{rekening\}/gi, (settings && settings.bankInfo) || "-")
      .replace(/\{kos\}/gi, (settings && settings.kosName) || "Kos");
  }

  function buildWaBillingUrl(room, settings) {
    const phone = normalizeWaPhone(room.tenantPhone);
    const msg = buildWaBillingMessage(room, settings);
    const encoded = encodeURIComponent(msg);
    if (!phone) {
      return `https://wa.me/?text=${encoded}`;
    }
    return `https://wa.me/${phone}?text=${encoded}`;
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || "-").split(/\s+/);
    let line = "";
    let curY = y;
    for (let i = 0; i < words.length; i += 1) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
    }
    return curY;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderReceiptCanvas(canvas, tx, settings) {
    const D = global.NotaKosData;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = "#EEF1F6";
    ctx.fillRect(0, 0, W, H);

    // Kartu utama bergaya kuitansi buku kas resmi
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 14);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#94A3B8";
    ctx.stroke();

    // Header Biru Tinta Folio dengan garis ganda bawah
    ctx.save();
    drawRoundedRect(ctx, 28, 28, W - 56, 178, 14);
    ctx.clip();
    ctx.fillStyle = "#1E3A5F";
    ctx.fillRect(28, 28, W - 56, 178);
    ctx.restore();
    ctx.fillStyle = "#1E3A5F";
    ctx.fillRect(28, 176, W - 56, 30);

    // Garis aksen ganda ala kepala kuitansi resmi
    ctx.fillStyle = "#93C5FD";
    ctx.fillRect(28, 206, W - 56, 3);
    ctx.fillRect(28, 212, W - 56, 2);

    ctx.fillStyle = "#BFDBFE";
    ctx.font = "bold 20px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("KWITANSI PEMBAYARAN KOS", 64, 82);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 38px 'Segoe UI', Arial, sans-serif";
    ctx.fillText((settings.kosName || "NotaKos").slice(0, 26), 64, 134);

    ctx.fillStyle = "#DBEAFE";
    ctx.font = "20px 'Segoe UI', Arial, sans-serif";
    ctx.fillText((settings.kosAddress || "Catatan Resmi Pembayaran Sewa").slice(0, 48), 64, 174);

    // Nomor kwitansi & tanggal
    const receiptNo = `KW-${String(tx.id || "001").replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase()}`;
    ctx.fillStyle = "#475569";
    ctx.font = "bold 20px Consolas, 'Segoe UI', monospace";
    ctx.fillText(`No. Bukti: ${receiptNo}`, 64, 254);
    ctx.textAlign = "right";
    ctx.font = "20px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`Tanggal: ${D.formatDateId(tx.date)}`, W - 64, 254);
    ctx.textAlign = "left";

    // Garis pemisah putus-putus
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = "#94A3B8";
    ctx.beginPath();
    ctx.moveTo(64, 278);
    ctx.lineTo(W - 64, 278);
    ctx.stroke();
    ctx.setLineDash([]);

    // Detail transaksi
    const details = [
      ["Diterima Dari", tx.tenantName || "Penyewa"],
      ["Kamar", tx.roomNumber ? `Kamar ${tx.roomNumber}` : "-"],
      ["Kategori", tx.category || "Sewa Kos"],
    ];
    let curY = 330;
    details.forEach(([label, val]) => {
      ctx.fillStyle = "#475569";
      ctx.font = "22px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(label, 64, curY);

      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 24px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(String(val).slice(0, 28), W - 64, curY);
      ctx.textAlign = "left";
      curY += 54;
    });

    // Catatan
    ctx.fillStyle = "#475569";
    ctx.font = "22px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Keterangan", 64, curY);
    curY += 32;
    ctx.fillStyle = "#0F172A";
    ctx.font = "22px 'Segoe UI', Arial, sans-serif";
    curY = wrapCanvasText(ctx, tx.note || "Pembayaran sewa kos", 64, curY, W - 128, 32);

    // Kotak nominal besar tinta biru
    const boxY = Math.max(curY + 20, 560);
    drawRoundedRect(ctx, 64, boxY, W - 128, 128, 10);
    ctx.fillStyle = "#E8F0FA";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#93C5FD";
    ctx.stroke();

    ctx.fillStyle = "#1E3A5F";
    ctx.font = "bold 20px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("NOMINAL DITERIMA", 92, boxY + 42);

    ctx.fillStyle = "#1E3A5F";
    ctx.font = "bold 44px Consolas, 'Segoe UI', monospace";
    ctx.fillText(D.formatRupiah(tx.amount), 92, boxY + 100);

    // Stempel status
    const isLunas = String(tx.category || "").toLowerCase().includes("lunas");
    const stampText = isLunas ? "LUNAS" : "TERCATAT";
    ctx.save();
    ctx.translate(W - 148, boxY + 64);
    ctx.rotate(-0.14);
    drawRoundedRect(ctx, -78, -28, 156, 56, 8);
    ctx.lineWidth = 4;
    ctx.strokeStyle = isLunas ? "#166534" : "#92400E";
    ctx.stroke();
    ctx.fillStyle = isLunas ? "#166534" : "#92400E";
    ctx.font = "bold 24px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(stampText, 0, 9);
    ctx.restore();
    ctx.textAlign = "left";

    // Footer rekening & penutup
    const footY = boxY + 168;
    ctx.fillStyle = "#475569";
    ctx.font = "20px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Rekening / Tujuan Pembayaran:", 64, footY);
    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 22px 'Segoe UI', Arial, sans-serif";
    ctx.fillText((settings.bankInfo || "-").slice(0, 44), 64, footY + 34);

    ctx.fillStyle = "#64748B";
    ctx.font = "18px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Bukti sah dicatat otomatis lewat NotaKos · Simpan untuk arsip Anda", 64, H - 58);
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  async function shareReceiptImage(canvas, tx, settings) {
    const blob = await canvasToBlob(canvas);
    if (!blob) throw new Error("Gagal menyiapkan gambar kwitansi.");
    const slug = (tx.roomNumber || "kos").replace(/[^a-zA-Z0-9]/g, "");
    const filename = `kwitansi-notakos-kamar-${slug}-${tx.date || "hari-ini"}.png`;
    const file = new File([blob], filename, { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `Kwitansi ${settings.kosName || "Kos"} Kamar ${tx.roomNumber || ""}`,
        text: `Bukti pembayaran ${settings.kosName || "Kos"} Kamar ${tx.roomNumber || "-"} sebesar ${global.NotaKosData.formatRupiah(tx.amount)}. Terima kasih.`,
        files: [file],
      });
      return { method: "share" };
    }

    downloadReceiptImage(canvas, tx);
    return { method: "download" };
  }

  function downloadReceiptImage(canvas, tx) {
    const slug = (tx.roomNumber || "kos").replace(/[^a-zA-Z0-9]/g, "");
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `kwitansi-notakos-kamar-${slug}-${tx.date || "hari-ini"}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  global.NotaKosReceipt = {
    normalizeWaPhone,
    buildWaBillingMessage,
    buildWaBillingUrl,
    renderReceiptCanvas,
    shareReceiptImage,
    downloadReceiptImage,
  };
})(window);
