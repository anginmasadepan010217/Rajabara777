import {
  AlertTriangle,
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { AppData } from '../types';
import { downloadFile, formatDateTime, toCSV, todayISO } from '../utils/format';

interface BackupViewProps {
  data: AppData;
  onQuickBackup: () => void;
  onRestore: (incoming: AppData) => void;
  onOpenReset: () => void;
  onClearTransactions: () => void;
  onLoadSample: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function BackupView({
  data,
  onQuickBackup,
  onRestore,
  onOpenReset,
  onClearTransactions,
  onLoadSample,
  onToast,
}: BackupViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<AppData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFilePick = (file: File) => {
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (
          !parsed ||
          !parsed.profile ||
          !Array.isArray(parsed.products) ||
          !Array.isArray(parsed.sales) ||
          !Array.isArray(parsed.purchases) ||
          !Array.isArray(parsed.debts) ||
          !Array.isArray(parsed.expenses)
        ) {
          setErrorMsg('Format file JSON tidak sesuai dengan cadangan Raja Bara Factory.');
          return;
        }
        setPendingRestore(parsed);
      } catch {
        setErrorMsg('File tidak dapat dibaca. Pastikan berformat .JSON yang valid.');
      }
    };
    reader.readAsText(file);
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    onRestore(pendingRestore);
    setPendingRestore(null);
    onToast('Data berhasil dipulihkan dari file backup.', 'success');
  };

  const exportSalesCSV = () => {
    const csv = toCSV(
      ['No Nota', 'Tanggal', 'Pelanggan', 'Metode', 'Status', 'Total', 'Dibayar'],
      data.sales.map((s) => [
        s.invoiceNo,
        s.date,
        s.customerName,
        s.paymentMethod,
        s.status,
        s.total,
        s.paidAmount,
      ])
    );
    downloadFile(`penjualan-raja-bara-${todayISO()}.csv`, csv, 'text/csv;charset=utf-8');
    onToast('Riwayat penjualan diekspor ke CSV.', 'success');
  };

  const exportStockCSV = () => {
    const csv = toCSV(
      ['SKU', 'Nama', 'Kategori', 'Satuan', 'Modal', 'Jual', 'Stok'],
      data.products.map((p) => [
        p.sku,
        p.name,
        p.category,
        p.unit,
        p.costPrice,
        p.sellPrice,
        p.stock,
      ])
    );
    downloadFile(`stok-raja-bara-${todayISO()}.csv`, csv, 'text/csv;charset=utf-8');
    onToast('Data stok diekspor ke CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#141517]">Backup &amp; Restore</h1>
        <p className="mt-0.5 text-xs text-zinc-500">
          Seluruh data tersimpan otomatis di perangkat ini. Unduh cadangan JSON secara berkala.
        </p>
      </div>

      {/* Data summary */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-ember" />
          <h2 className="text-sm font-bold text-[#141517]">Ringkasan Data Tersimpan</h2>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Pembaruan terakhir: {formatDateTime(data.updatedAt)}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Barang Stok', val: data.products.length },
            { label: 'Nota Penjualan', val: data.sales.length },
            { label: 'Pembelian PO', val: data.purchases.length },
            { label: 'Utang & Piutang', val: data.debts.length },
            { label: 'Biaya Ops', val: data.expenses.length },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg bg-zinc-50 p-3">
              <p className="text-[11px] text-zinc-500">{stat.label}</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#141517] tabular-nums">
                {stat.val}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Backup JSON */}
        <section className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5">
          <div>
            <h2 className="text-sm font-bold text-[#141517]">Backup Data (.JSON)</h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Simpan salinan lengkap seluruh profil usaha, produk, stok, transaksi kasir,
              pembelian pabrik, utang/piutang, dan biaya operasional dalam satu file JSON.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onQuickBackup}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Download className="h-4 w-4" />
              Unduh Backup .JSON
            </button>
            <button
              type="button"
              onClick={exportSalesCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              CSV Penjualan
            </button>
            <button
              type="button"
              onClick={exportStockCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              CSV Stok
            </button>
          </div>
        </section>

        {/* Restore JSON */}
        <section className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-sm font-bold text-[#141517]">Restore dari File .JSON</h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Pilih file cadangan `.json` untuk memulihkan data ke perangkat ini. Anda akan
            melihat ringkasan isi file sebelum data diganti.
          </p>

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFilePick(f);
              e.target.value = '';
            }}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-4 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-center transition-colors hover:border-ember hover:bg-ember-soft/60"
          >
            <Upload className="h-6 w-6 text-zinc-500" />
            <span className="mt-2 text-xs font-semibold text-[#141517]">
              Klik untuk memilih file Backup (.JSON)
            </span>
          </button>

          {errorMsg && (
            <p className="mt-3 text-xs font-medium text-red-600">{errorMsg}</p>
          )}

          {pendingRestore && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
              <p className="font-bold text-amber-900">
                Konfirmasi Pemulihan Data
              </p>
              <p className="mt-1 text-amber-800">
                File berisi: <strong>{pendingRestore.profile.businessName}</strong> ·{' '}
                {pendingRestore.products.length} barang · {pendingRestore.sales.length}{' '}
                penjualan · {pendingRestore.debts.length} utang/piutang.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={confirmRestore}
                  className="rounded-lg bg-ember px-3 py-1.5 font-semibold text-white hover:bg-ember-dark"
                >
                  Ya, Pulihkan Data
                </button>
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Danger Zone */}
      <section className="rounded-xl border border-red-200 bg-white p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="flex-1">
            <h2 className="text-sm font-bold text-red-700">Zona Bahaya</h2>
            <p className="mt-0.5 text-xs text-zinc-600">
              Kosongkan transaksi untuk periode baru, hapus seluruh data hingga kosong, atau muat ulang data contoh bila diperlukan.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onClearTransactions}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Transaksi Saja
              </button>
              <button
                type="button"
                onClick={onOpenReset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset &amp; Hapus Semua Data
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Muat Data Contoh
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
