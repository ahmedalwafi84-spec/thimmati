import type { PersonSummary, Transaction } from '../types';
import { TX_META } from '../types';
import { formatDateArabic, formatMoney, todayISO } from './format';

/**
 * Generates a crisp, shareable Arabic PNG receipt card directly in the browser using Canvas.
 */
export async function downloadReceiptPNG(
  summary: PersonSummary,
  ownerName: string,
  specificTx?: Transaction | null
): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 900;
  const height = specificTx ? 680 : 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const fontFamily = "'IBM Plex Sans Arabic', 'Segoe UI', sans-serif";

  // Background
  ctx.fillStyle = '#f3f5f3';
  ctx.fillRect(0, 0, width, height);

  // Outer card
  const cx = 48;
  const cy = 44;
  const cw = width - cx * 2;
  const ch = height - cy * 2;

  ctx.save();
  roundRect(ctx, cx, cy, cw, ch, 28);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(11, 67, 61, 0.12)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fill();
  ctx.restore();

  // Header band
  ctx.save();
  roundRect(ctx, cx, cy, cw, 168, 28, true, false);
  const grad = ctx.createLinearGradient(cx, cy, cx + cw, cy + 168);
  grad.addColorStop(0, '#0b433d');
  grad.addColorStop(1, '#12645b');
  ctx.fillStyle = grad;
  ctx.fill();
  // Golden subtle top line
  ctx.fillStyle = 'rgba(234, 189, 88, 0.55)';
  ctx.fillRect(cx + 80, cy + 1, cw - 160, 3);
  ctx.restore();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';

  // Brand title
  ctx.fillStyle = '#f9efd4';
  ctx.font = `700 34px ${fontFamily}`;
  ctx.fillText('ذِمّتي', cx + cw - 44, cy + 68);

  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = `400 20px ${fontFamily}`;
  ctx.fillText(specificTx ? 'إيصال توثيق حركة مالية' : 'ملخص كشف الحساب', cx + cw - 44, cy + 106);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `500 20px ${fontFamily}`;
  ctx.fillText(formatDateArabic(specificTx?.date ?? todayISO()), cx + 44, cy + 72);
  ctx.fillStyle = '#f5d073';
  ctx.font = `600 18px ${fontFamily}`;
  ctx.fillText('الدينار الليبي (د.ل)', cx + 44, cy + 106);

  // Person info
  ctx.textAlign = 'right';
  let y = cy + 224;
  ctx.fillStyle = '#70827e';
  ctx.font = `500 18px ${fontFamily}`;
  ctx.fillText('الطرف الآخر', cx + cw - 44, y);
  y += 40;
  ctx.fillStyle = '#10201d';
  ctx.font = `700 34px ${fontFamily}`;
  ctx.fillText(summary.person.name, cx + cw - 44, y);

  if (summary.person.phone) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#485b57';
    ctx.font = `500 20px ${fontFamily}`;
    ctx.fillText(summary.person.phone, cx + 44, y - 4);
  }

  // Divider
  y += 30;
  ctx.strokeStyle = 'rgba(16, 32, 29, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx + 44, y);
  ctx.lineTo(cx + cw - 44, y);
  ctx.stroke();

  if (specificTx) {
    const meta = TX_META[specificTx.type];
    const isLoan = meta.group === 'loan';
    y += 42;
    ctx.save();
    roundRect(ctx, cx + 44, y, cw - 88, 128, 18);
    ctx.fillStyle = isLoan ? '#ecfdf5' : '#fffbeb';
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'right';
    ctx.fillStyle = isLoan ? '#047857' : '#b4690e';
    ctx.font = `600 22px ${fontFamily}`;
    ctx.fillText(meta.label, cx + cw - 74, y + 48);

    ctx.fillStyle = '#10201d';
    ctx.font = `700 40px ${fontFamily}`;
    ctx.fillText(formatMoney(specificTx.amount), cx + cw - 74, y + 100);

    if (specificTx.note?.trim()) {
      y += 164;
      ctx.fillStyle = '#485b57';
      ctx.font = `400 20px ${fontFamily}`;
      ctx.fillText(`ملاحظة: ${specificTx.note.trim().slice(0, 62)}`, cx + cw - 44, y);
    } else {
      y += 140;
    }

    // Updated balance line
    y += 42;
    ctx.fillStyle = '#70827e';
    ctx.font = `500 18px ${fontFamily}`;
    ctx.fillText(
      `رصيد السلف: ${formatMoney(summary.loanBalance)}   |   رصيد الأمانات: ${formatMoney(summary.depositBalance)}`,
      cx + cw - 44,
      y
    );
  } else {
    y += 34;
    const boxW = (cw - 88 - 20) / 2;

    // Loans box (right side in RTL)
    ctx.save();
    roundRect(ctx, cx + 44 + boxW + 20, y, boxW, 130, 18);
    ctx.fillStyle = '#ecfdf5';
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#047857';
    ctx.font = `600 20px ${fontFamily}`;
    ctx.fillText('رصيد السلف (لك)', cx + cw - 68, y + 46);
    ctx.fillStyle = '#065f46';
    ctx.font = `700 32px ${fontFamily}`;
    ctx.fillText(formatMoney(summary.loanBalance), cx + cw - 68, y + 96);

    // Deposits box (left side)
    ctx.save();
    roundRect(ctx, cx + 44, y, boxW, 130, 18);
    ctx.fillStyle = '#fffbeb';
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#b4690e';
    ctx.font = `600 20px ${fontFamily}`;
    ctx.fillText('رصيد الأمانات (له)', cx + 44 + boxW - 24, y + 46);
    ctx.fillStyle = '#92400e';
    ctx.font = `700 32px ${fontFamily}`;
    ctx.fillText(formatMoney(summary.depositBalance), cx + 44 + boxW - 24, y + 96);

    // Net summary banner
    y += 156;
    ctx.save();
    roundRect(ctx, cx + 44, y, cw - 88, 108, 18);
    ctx.fillStyle = '#f0f3f1';
    ctx.fill();
    ctx.restore();

    const netLabel =
      summary.netBalance > 0
        ? 'الصافي: مطلوب منك'
        : summary.netBalance < 0
          ? 'الصافي: محفوظ لك عندي'
          : 'الصافي: الحساب متوازن / خالص';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#485b57';
    ctx.font = `600 20px ${fontFamily}`;
    ctx.fillText(netLabel, cx + cw - 74, y + 42);

    ctx.fillStyle = summary.netBalance > 0 ? '#047857' : summary.netBalance < 0 ? '#b4690e' : '#10201d';
    ctx.font = `700 34px ${fontFamily}`;
    ctx.fillText(formatMoney(Math.abs(summary.netBalance)), cx + cw - 74, y + 86);
  }

  // Footer
  ctx.strokeStyle = 'rgba(16, 32, 29, 0.08)';
  ctx.beginPath();
  ctx.moveTo(cx + 44, cy + ch - 76);
  ctx.lineTo(cx + cw - 44, cy + ch - 76);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#70827e';
  ctx.font = `500 17px ${fontFamily}`;
  ctx.fillText(ownerName.trim() ? `صادر عن: ${ownerName.trim()}` : 'صادر عن تطبيق ذِمّتي', cx + cw - 44, cy + ch - 38);

  ctx.textAlign = 'left';
  ctx.fillText(`تاريخ الإصدار: ${formatDateArabic(todayISO())}`, cx + 44, cy + ch - 38);

  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `thimmati-receipt-${todayISO()}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, 'image/png');
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  topOnly = false,
  all = true
): void {
  const tl = r;
  const tr = r;
  const br = topOnly ? 0 : all ? r : 0;
  const bl = topOnly ? 0 : all ? r : 0;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}
