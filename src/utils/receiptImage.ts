import { BusinessProfile, Sale } from '../types';
import { formatDate, formatRupiah } from './format';
import { getThemePreset } from './themes';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (!words.length || !words[0]) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  color = '#D4D4D8'
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function drawFlameMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.bezierCurveTo(2, -6, 7, -3, 7, 3);
  ctx.bezierCurveTo(7, 7.5, 3.8, 10, 0, 10);
  ctx.bezierCurveTo(-3.8, 10, -7, 7.5, -7, 3);
  ctx.bezierCurveTo(-7, -0.5, -5, -3, -3.5, -4.5);
  ctx.bezierCurveTo(-3.2, -2, -2, -1, -1, -1.5);
  ctx.bezierCurveTo(-1.2, -4.5, -1, -7.5, 0, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export async function generateReceiptImageBlob(
  sale: Sale,
  profile: BusinessProfile
): Promise<Blob> {
  // Wait for custom fonts if already loading (non-blocking fallback if slow)
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // ignore font wait error
    }
  }

  const theme = getThemePreset(profile.themeId);
  const W = 760;
  const PAD = 52;
  const CONTENT_W = W - PAD * 2;
  const FONT_SANS = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

  // Use a scratch context to accurately compute dynamic height
  const scratch = document.createElement('canvas');
  scratch.width = W;
  scratch.height = 100;
  const mctx = scratch.getContext('2d')!;

  let height = 0;
  // Top accent bar + padding
  height += 16 + 44;
  // Logo + Business Name + Address + Phone
  height += 64 + 18 + 38;
  mctx.font = `400 20px ${FONT_SANS}`;
  const addressLines = profile.address
    ? wrapText(mctx, profile.address, CONTENT_W - 20)
    : [];
  height += addressLines.length * 28;
  if (profile.phone) height += 28;
  height += 26 + 24;

  // Meta rows (No Nota, Tanggal, Pelanggan, Metode/Status)
  height += 4 * 34 + 18 + 24;

  // Items
  for (const item of sale.items) {
    mctx.font = `700 22px ${FONT_SANS}`;
    const nameLines = wrapText(mctx, item.name, CONTENT_W - 200);
    height += Math.max(1, nameLines.length) * 30 + 28 + 18;
  }
  height += 14 + 24;

  // Totals section
  height += 32; // subtotal
  if (sale.discount > 0) height += 32;
  height += 54; // total highlight box
  height += 34; // dibayar
  height += 34; // kembalian or sisa piutang

  // Notes
  let noteLines: string[] = [];
  if (sale.notes) {
    mctx.font = `400 19px ${FONT_SANS}`;
    noteLines = wrapText(mctx, `Catatan: ${sale.notes}`, CONTENT_W - 36);
    height += 22 + noteLines.length * 27 + 28;
  }

  // Footer note
  mctx.font = `400 19px ${FONT_SANS}`;
  const footerText = profile.receiptNote || 'Terima kasih atas pembelian Anda.';
  const footerLines = wrapText(mctx, footerText, CONTENT_W - 10);
  height += 28 + footerLines.length * 27 + 52;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung di perangkat ini.');

  // Background white card
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, height);

  // Top theme accent bar
  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, W, 16);

  let y = 16 + 44;

  // Logo icon box
  const boxSize = 64;
  drawRoundedRect(ctx, (W - boxSize) / 2, y, boxSize, boxSize, 16);
  ctx.fillStyle = theme.accent;
  ctx.fill();
  drawFlameMark(ctx, W / 2, y + boxSize / 2, 34);
  y += boxSize + 18;

  // Business name
  ctx.textAlign = 'center';
  ctx.fillStyle = '#141517';
  ctx.font = `800 32px ${FONT_SANS}`;
  ctx.fillText(profile.businessName, W / 2, y + 26);
  y += 38;

  // Address lines
  ctx.fillStyle = '#52525B';
  ctx.font = `400 20px ${FONT_SANS}`;
  for (const line of addressLines) {
    ctx.fillText(line, W / 2, y + 18);
    y += 28;
  }

  // Phone
  if (profile.phone) {
    ctx.fillText(`Telp: ${profile.phone}`, W / 2, y + 18);
    y += 28;
  }

  y += 22;
  drawDashedLine(ctx, PAD, W - PAD, y);
  y += 28;

  // Metadata key-value rows
  const drawMetaRow = (label: string, value: string, bold = false, color = '#141517') => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = `500 20px ${FONT_SANS}`;
    ctx.fillText(label, PAD, y + 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.font = `${bold ? '700' : '600'} 20px ${bold ? FONT_MONO : FONT_SANS}`;
    ctx.fillText(value, W - PAD, y + 18);
    y += 34;
  };

  drawMetaRow('No. Nota', sale.invoiceNo, true);
  drawMetaRow('Tanggal', formatDate(sale.date));
  drawMetaRow('Pelanggan', sale.customerName);
  drawMetaRow(
    'Metode / Status',
    `${sale.paymentMethod} · ${sale.status}`,
    false,
    sale.status === 'Lunas' ? '#047857' : '#B45309'
  );

  y += 14;
  drawDashedLine(ctx, PAD, W - PAD, y);
  y += 26;

  // Line items
  for (const item of sale.items) {
    const lineTotal = formatRupiah(item.qty * item.price);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#141517';
    ctx.font = `700 22px ${FONT_SANS}`;
    const nameLines = wrapText(ctx, item.name, CONTENT_W - 200);
    nameLines.forEach((ln, idx) => {
      ctx.fillText(ln, PAD, y + 20 + idx * 30);
    });

    ctx.textAlign = 'right';
    ctx.fillStyle = '#141517';
    ctx.font = `700 22px ${FONT_MONO}`;
    ctx.fillText(lineTotal, W - PAD, y + 20);

    y += Math.max(1, nameLines.length) * 30;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = `500 19px ${FONT_MONO}`;
    ctx.fillText(`${item.qty} ${item.unit} × ${formatRupiah(item.price)}`, PAD, y + 18);
    y += 28 + 18;
  }

  y += 10;
  drawDashedLine(ctx, PAD, W - PAD, y);
  y += 24;

  // Subtotal & Discount
  const drawSummaryRow = (label: string, value: string, valueColor = '#141517', bold = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = bold ? '#141517' : '#52525B';
    ctx.font = `${bold ? '700' : '500'} 21px ${FONT_SANS}`;
    ctx.fillText(label, PAD, y + 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = valueColor;
    ctx.font = `${bold ? '700' : '600'} 21px ${FONT_MONO}`;
    ctx.fillText(value, W - PAD, y + 18);
    y += 32;
  };

  drawSummaryRow('Subtotal', formatRupiah(sale.subtotal));
  if (sale.discount > 0) {
    drawSummaryRow('Diskon', `-${formatRupiah(sale.discount)}`, '#DC2626');
  }

  // Highlighted TOTAL bar
  y += 6;
  drawRoundedRect(ctx, PAD, y, CONTENT_W, 56, 12);
  ctx.fillStyle = theme.sidebar;
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('TOTAL', PAD + 22, y + 36);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 26px ${FONT_MONO}`;
  ctx.fillText(formatRupiah(sale.total), W - PAD - 22, y + 37);
  y += 56 + 18;

  // Dibayar & Kembalian / Sisa
  drawSummaryRow('Dibayar', formatRupiah(sale.paidAmount));
  if (sale.status === 'Tempo') {
    drawSummaryRow(
      'Sisa Piutang',
      formatRupiah(Math.max(0, sale.total - sale.paidAmount)),
      '#B45309',
      true
    );
  } else {
    drawSummaryRow('Kembalian', formatRupiah(sale.changeAmount));
  }

  // Optional Notes Box
  if (noteLines.length > 0) {
    y += 14;
    const boxH = noteLines.length * 27 + 26;
    drawRoundedRect(ctx, PAD, y, CONTENT_W, boxH, 12);
    ctx.fillStyle = '#F4F4F5';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#3F3F46';
    ctx.font = `400 19px ${FONT_SANS}`;
    noteLines.forEach((ln, idx) => {
      ctx.fillText(ln, PAD + 18, y + 30 + idx * 27);
    });
    y += boxH + 14;
  }

  // Footer message
  y += 22;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#71717A';
  ctx.font = `400 19px ${FONT_SANS}`;
  for (const ln of footerLines) {
    ctx.fillText(ln, W / 2, y + 18);
    y += 27;
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal membuat gambar nota.'));
      },
      'image/png',
      1
    );
  });
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
