import {
  AlertTriangle,
  Copy,
  Download,
  Flame,
  Lock,
  MessageCircle,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BusinessProfile, Sale } from '../types';
import { formatDate, formatRupiah } from '../utils/format';
import { downloadBlob, generateReceiptImageBlob } from '../utils/receiptImage';
import { DEFAULT_THEME_ID, THEME_PRESETS } from '../utils/themes';

/* ================= PROFILE MODAL ================= */
interface ProfileModalProps {
  open: boolean;
  profile: BusinessProfile;
  onClose: () => void;
  onSave: (profile: BusinessProfile) => void;
}

export function ProfileModal({ open, profile, onClose, onSave }: ProfileModalProps) {
  const [form, setForm] = useState<BusinessProfile>(profile);

  useEffect(() => {
    if (open) setForm(profile);
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      businessName: form.businessName.trim() || 'Raja Bara Factory',
      ownerName: form.ownerName.trim() || 'Pemilik',
      shortLabel: form.shortLabel.trim().toUpperCase() || 'RAJA BARA',
    });
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <h2 className="text-base font-bold text-[#141517]">Edit Pemilik &amp; Profil Usaha</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Nama Usaha / Pabrik
              </label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Label Singkat Sidebar
              </label>
              <input
                type="text"
                value={form.shortLabel}
                onChange={(e) => setForm({ ...form, shortLabel: e.target.value })}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm uppercase outline-none focus:border-ember"
                placeholder="RAJA BARA"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Nama Pemilik
              </label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                No. Telepon / WA
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              Email Usaha
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              Alamat Pabrik / Gudang
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              Catatan Kaki Struk / Nota
            </label>
            <textarea
              rows={2}
              value={form.receiptNote}
              onChange={(e) => setForm({ ...form, receiptNote: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              PIN Kunci Logout (opsional, 4–6 digit)
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={form.pinCode}
              onChange={(e) =>
                setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })
              }
              placeholder="Kosongkan jika tanpa PIN"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm tracking-widest outline-none focus:border-ember"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-600">
              Template Warna Aplikasi
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEME_PRESETS.map((preset) => {
                const selected = (form.themeId ?? DEFAULT_THEME_ID) === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setForm({ ...form, themeId: preset.id })}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-ember bg-ember-soft text-[#141517]'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                      style={{ backgroundColor: preset.accent }}
                    />
                    <span className="truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-white hover:bg-ember-dark"
            >
              Simpan Profil
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ================= RECEIPT MODAL ================= */
interface ReceiptModalProps {
  sale: Sale | null;
  profile: BusinessProfile;
  onClose: () => void;
  onDeleteSale: (id: string) => void;
  onToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

function buildWhatsAppReceiptText(sale: Sale, profile: BusinessProfile): string {
  const lines = [
    `*${profile.businessName.toUpperCase()}*`,
    profile.address ? profile.address : '',
    profile.phone ? `Telp: ${profile.phone}` : '',
    `--------------------------------`,
    `No. Nota : ${sale.invoiceNo}`,
    `Tanggal  : ${formatDate(sale.date)}`,
    `Pelanggan: ${sale.customerName}`,
    `Metode   : ${sale.paymentMethod} (${sale.status})`,
    `--------------------------------`,
    ...sale.items.map(
      (i) =>
        `• ${i.name}\n  ${i.qty} ${i.unit} x ${formatRupiah(i.price)} = ${formatRupiah(i.qty * i.price)}`
    ),
    `--------------------------------`,
    `Subtotal : ${formatRupiah(sale.subtotal)}`,
    sale.discount > 0 ? `Diskon   : -${formatRupiah(sale.discount)}` : '',
    `*TOTAL    : ${formatRupiah(sale.total)}*`,
    `Dibayar  : ${formatRupiah(sale.paidAmount)}`,
    sale.status === 'Tempo'
      ? `Sisa Piutang: ${formatRupiah(Math.max(0, sale.total - sale.paidAmount))}`
      : `Kembalian: ${formatRupiah(sale.changeAmount)}`,
    sale.notes ? `Catatan  : ${sale.notes}` : '',
    `--------------------------------`,
    profile.receiptNote || 'Terima kasih atas pembelian Anda.',
  ];
  return lines.filter(Boolean).join('\n');
}

function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return digits;
}

export function ReceiptModal({
  sale,
  profile,
  onClose,
  onDeleteSale,
  onToast,
}: ReceiptModalProps) {
  const [waPhone, setWaPhone] = useState('');
  const [sharingImage, setSharingImage] = useState(false);

  useEffect(() => {
    setWaPhone('');
  }, [sale?.id]);

  if (!sale) return null;

  const waText = buildWhatsAppReceiptText(sale, profile);
  const cleanedPhone = normalizeWaPhone(waPhone);
  const waHref = cleanedPhone
    ? `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(waText)}`
    : `https://wa.me/?text=${encodeURIComponent(waText)}`;
  const filename = `nota-${sale.invoiceNo}.png`;

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(waText);
      onToast?.('Teks nota disalin ke clipboard.', 'success');
    } catch {
      onToast?.('Tidak dapat menyalin teks nota.', 'error');
    }
  };

  const handleDownloadImage = async () => {
    setSharingImage(true);
    try {
      const blob = await generateReceiptImageBlob(sale, profile);
      downloadBlob(filename, blob);
      onToast?.(`Gambar nota (${filename}) berhasil diunduh.`, 'success');
    } catch {
      onToast?.('Gagal membuat gambar nota.', 'error');
    } finally {
      setSharingImage(false);
    }
  };

  const handleShareWhatsAppImage = async () => {
    setSharingImage(true);
    try {
      const blob = await generateReceiptImageBlob(sale, profile);
      const file = new File([blob], filename, { type: 'image/png' });

      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };

      if (nav.share && nav.canShare && nav.canShare({ files: [file] })) {
        await nav.share({
          files: [file],
          title: `Nota ${sale.invoiceNo} - ${profile.businessName}`,
          text: `Nota ${sale.invoiceNo} · Total ${formatRupiah(sale.total)}`,
        });
        onToast?.('Gambar nota siap dikirim ke WhatsApp.', 'success');
      } else {
        // Fallback for browsers without file sharing (e.g. desktop): download PNG immediately
        downloadBlob(filename, blob);
        onToast?.(
          'Gambar nota diunduh. Silakan lampirkan file PNG tersebut di chat WhatsApp.',
          'info'
        );
      }
    } catch (err) {
      // Ignore user cancellation from native share sheet
      if ((err as Error)?.name !== 'AbortError') {
        onToast?.('Gagal membagikan gambar nota.', 'error');
      }
    } finally {
      setSharingImage(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#141517]">Nota Penjualan</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100"
            aria-label="Tutup nota"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="print-area p-6 text-xs text-zinc-700">
          <div className="border-b border-dashed border-zinc-300 pb-4 text-center">
            <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-ember text-white">
              <Flame className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-[#141517]">{profile.businessName}</h3>
            <p className="mt-0.5 text-[11px] text-zinc-500">{profile.address}</p>
            <p className="text-[11px] text-zinc-500">Telp: {profile.phone}</p>
          </div>

          <div className="space-y-1 border-b border-dashed border-zinc-300 py-3 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-zinc-500">No. Nota</span>
              <span className="font-bold text-[#141517]">{sale.invoiceNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Tanggal</span>
              <span>{formatDate(sale.date)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Pelanggan</span>
              <span className="font-sans font-semibold text-[#141517]">
                {sale.customerName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Metode / Status</span>
              <span>
                {sale.paymentMethod} · {sale.status}
              </span>
            </div>
          </div>

          <div className="space-y-2 border-b border-dashed border-zinc-300 py-3">
            {sale.items.map((item) => (
              <div key={item.productId} className="flex justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#141517]">{item.name}</p>
                  <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {item.qty} {item.unit} × {formatRupiah(item.price)}
                  </p>
                </div>
                <p className="font-mono font-semibold text-[#141517] tabular-nums">
                  {formatRupiah(item.qty * item.price)}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 py-3 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-zinc-500">Subtotal</span>
              <span className="tabular-nums">{formatRupiah(sale.subtotal)}</span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between">
                <span className="text-zinc-500">Diskon</span>
                <span className="text-red-600 tabular-nums">
                  -{formatRupiah(sale.discount)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-zinc-200 pt-1.5 text-sm font-bold text-[#141517]">
              <span>TOTAL</span>
              <span className="tabular-nums">{formatRupiah(sale.total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Dibayar</span>
              <span className="tabular-nums">{formatRupiah(sale.paidAmount)}</span>
            </div>
            {sale.status === 'Tempo' ? (
              <div className="flex justify-between font-bold text-amber-700">
                <span>Sisa Piutang</span>
                <span className="tabular-nums">
                  {formatRupiah(Math.max(0, sale.total - sale.paidAmount))}
                </span>
              </div>
            ) : (
              <div className="flex justify-between">
                <span className="text-zinc-500">Kembalian</span>
                <span className="tabular-nums">{formatRupiah(sale.changeAmount)}</span>
              </div>
            )}
          </div>

          {sale.notes && (
            <p className="rounded-lg bg-zinc-50 p-2 text-[11px] text-zinc-600">
              Catatan: {sale.notes}
            </p>
          )}

          <p className="mt-3 text-center text-[11px] text-zinc-500">
            {profile.receiptNote}
          </p>
        </div>

        {/* WhatsApp Share Box (Image + Optional Text) */}
        <div className="no-print space-y-2.5 border-t border-zinc-100 bg-zinc-50/70 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleShareWhatsAppImage()}
              disabled={sharingImage}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" />
              {sharingImage ? 'Membuat Gambar...' : 'Share Gambar Nota (WA)'}
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadImage()}
              disabled={sharingImage}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#141517] hover:bg-zinc-100 disabled:opacity-60 whitespace-nowrap"
              title="Unduh nota sebagai gambar PNG"
            >
              <Download className="h-3.5 w-3.5" />
              PNG
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="tel"
              value={waPhone}
              onChange={(e) => setWaPhone(e.target.value)}
              placeholder="No. WA tujuan (opsional untuk teks)"
              className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] text-[#141517] outline-none focus:border-ember"
            />
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
            >
              Kirim Teks WA
            </a>
            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
              aria-label="Salin teks nota"
              title="Salin teks nota"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-[10px] leading-snug text-zinc-500">
            Di HP, tombol <strong>Share Gambar Nota (WA)</strong> langsung membuka menu bagikan gambar ke WhatsApp. Di komputer, gambar PNG otomatis diunduh untuk dilampirkan.
          </p>
        </div>

        <div className="no-print flex items-center justify-between gap-2 border-t border-zinc-100 px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              onDeleteSale(sale.id);
              onClose();
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus Nota
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-200 px-3.5 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-charcoal px-4 py-2 text-xs font-semibold text-white hover:bg-charcoal-soft"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Nota
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= CONFIRM MODAL ================= */
interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#141517]">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600">{description}</p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================= LOGOUT / LOCK SCREEN ================= */
interface LogoutScreenProps {
  profile: BusinessProfile;
  onUnlock: () => void;
}

export function LogoutScreen({ profile, onUnlock }: LogoutScreenProps) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const needsPin = Boolean(profile.pinCode && profile.pinCode.length > 0);

  const handleEnter = (e: React.FormEvent) => {
    e.preventDefault();
    if (needsPin && pin !== profile.pinCode) {
      setErr('PIN tidak sesuai. Silakan coba lagi.');
      return;
    }
    setErr('');
    onUnlock();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-charcoal p-6 text-white">
      <div className="w-full max-w-sm rounded-2xl border border-charcoal-line bg-charcoal-soft p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-ember text-white shadow-lg">
          <Flame className="h-7 w-7" strokeWidth={2.2} />
        </div>
        <h1 className="mt-4 text-xl font-bold text-white">{profile.businessName}</h1>
        <p className="mt-1 text-xs font-medium tracking-wider text-zinc-400">
          {profile.shortLabel} · {profile.ownerName}
        </p>

        <form onSubmit={handleEnter} className="mt-6 space-y-3">
          {needsPin ? (
            <>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, ''));
                    setErr('');
                  }}
                  placeholder="Masukkan PIN"
                  className="w-full rounded-xl border border-charcoal-line bg-charcoal py-2.5 pr-4 pl-10 text-center font-mono text-base tracking-[0.35em] text-white outline-none focus:border-ember"
                  autoFocus
                />
              </div>
              {err && <p className="text-xs font-medium text-rose-400">{err}</p>}
            </>
          ) : (
            <p className="text-xs leading-relaxed text-zinc-400">
              Sesi kasir telah dikunci. Anda dapat mengatur PIN di menu Edit Pemilik &amp; Profil.
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-ember px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-ember-dark"
          >
            Masuk Kembali
          </button>
        </form>
      </div>
    </div>
  );
}
