import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DebtPayment, DebtRecord, PaymentMethod } from '../types';
import { daysFromNowISO, formatDate, formatRupiah, todayISO } from '../utils/format';

interface UtangPiutangViewProps {
  debts: DebtRecord[];
  onAddDebt: (payload: {
    type: 'piutang' | 'utang';
    partyName: string;
    referenceNo: string;
    date: string;
    dueDate: string;
    totalAmount: number;
    paidAmount: number;
    description: string;
  }) => void;
  onAddPayment: (debtId: string, payment: Omit<DebtPayment, 'id'>) => void;
  onDeleteDebt: (id: string) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function UtangPiutangView({
  debts,
  onAddDebt,
  onAddPayment,
  onDeleteDebt,
  onToast,
}: UtangPiutangViewProps) {
  const [tab, setTab] = useState<'semua' | 'piutang' | 'utang' | 'lunas'>('semua');
  const [payTarget, setPayTarget] = useState<DebtRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<Exclude<PaymentMethod, 'Tempo'>>('Transfer');
  const [payNote, setPayNote] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const [newForm, setNewForm] = useState({
    type: 'piutang' as 'piutang' | 'utang',
    partyName: '',
    referenceNo: '',
    date: todayISO(),
    dueDate: daysFromNowISO(14),
    totalAmount: '',
    paidAmount: '0',
    description: '',
  });

  const totals = useMemo(() => {
    const piutang = debts
      .filter((d) => d.type === 'piutang')
      .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);
    const utang = debts
      .filter((d) => d.type === 'utang')
      .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);
    const activeCount = debts.filter((d) => d.totalAmount > d.paidAmount).length;
    return { piutang, utang, activeCount };
  }, [debts]);

  const filtered = useMemo(() => {
    return debts.filter((d) => {
      const remaining = Math.max(0, d.totalAmount - d.paidAmount);
      if (tab === 'lunas') return remaining === 0;
      if (tab === 'piutang') return d.type === 'piutang' && remaining > 0;
      if (tab === 'utang') return d.type === 'utang' && remaining > 0;
      return true;
    });
  }, [debts, tab]);

  const openPayModal = (record: DebtRecord) => {
    const remaining = Math.max(0, record.totalAmount - record.paidAmount);
    setPayTarget(record);
    setPayAmount(String(remaining));
    setPayMethod('Transfer');
    setPayNote('');
  };

  const handleConfirmPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Math.max(0, Number(payAmount) || 0);
    if (amt <= 0) {
      onToast('Nominal pembayaran harus lebih dari 0.', 'error');
      return;
    }
    onAddPayment(payTarget.id, {
      date: todayISO(),
      amount: amt,
      method: payMethod,
      note: payNote.trim() || 'Cicilan / Pelunasan',
    });
    setPayTarget(null);
    onToast(`Pembayaran untuk ${payTarget.partyName} berhasil dicatat.`, 'success');
  };

  const handleCreateDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(0, Number(newForm.totalAmount) || 0);
    const paid = Math.min(total, Math.max(0, Number(newForm.paidAmount) || 0));
    if (!newForm.partyName.trim() || total <= 0) {
      onToast('Lengkapi nama pihak dan nominal total.', 'error');
      return;
    }
    onAddDebt({
      type: newForm.type,
      partyName: newForm.partyName.trim(),
      referenceNo: newForm.referenceNo.trim() || `MAN-${Date.now().toString().slice(-4)}`,
      date: newForm.date,
      dueDate: newForm.dueDate,
      totalAmount: total,
      paidAmount: paid,
      description: newForm.description.trim() || '-',
    });
    setAddOpen(false);
    setNewForm({
      type: 'piutang',
      partyName: '',
      referenceNo: '',
      date: todayISO(),
      dueDate: daysFromNowISO(14),
      totalAmount: '',
      paidAmount: '0',
      description: '',
    });
    onToast('Catatan utang/piutang berhasil ditambahkan.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#141517]">Utang &amp; Piutang</h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Pantau tagihan pelanggan dan utang supplier serta catat cicilan pembayaran
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-white hover:bg-ember-dark"
        >
          <Plus className="h-3.5 w-3.5" />
          Catat Manual
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Sisa Piutang Pelanggan</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatRupiah(totals.piutang)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Sisa Utang ke Supplier</p>
          <p className="mt-1 font-mono text-2xl font-bold text-red-600 tabular-nums">
            {formatRupiah(totals.utang)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Tagihan Belum Lunas</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141517] tabular-nums">
            {totals.activeCount}{' '}
            <span className="font-sans text-xs font-medium text-zinc-500">catatan</span>
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-200 bg-white p-1.5 w-fit">
        {(
          [
            { id: 'semua', label: `Semua (${debts.length})` },
            { id: 'piutang', label: 'Piutang Pelanggan' },
            { id: 'utang', label: 'Utang Supplier' },
            { id: 'lunas', label: 'Sudah Lunas' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-charcoal text-white'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-[#141517]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white py-12 text-center text-sm text-zinc-500">
            Tidak ada data utang atau piutang pada kategori ini.
          </div>
        ) : (
          filtered.map((d) => {
            const remaining = Math.max(0, d.totalAmount - d.paidAmount);
            const pct = d.totalAmount > 0 ? Math.min(100, (d.paidAmount / d.totalAmount) * 100) : 0;
            const isPaid = remaining === 0;

            return (
              <div
                key={d.id}
                className="rounded-xl border border-zinc-200 bg-white p-5"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold">
                      <span
                        className={
                          d.type === 'piutang' ? 'text-emerald-700' : 'text-red-600'
                        }
                      >
                        {d.type === 'piutang' ? 'Piutang Pelanggan' : 'Utang Supplier'}
                      </span>
                      <span className="mx-2 text-zinc-300">·</span>
                      <span className="font-mono text-zinc-500">{d.referenceNo}</span>
                      <span className="mx-2 text-zinc-300">·</span>
                      <span className="text-zinc-500 font-normal">
                        Jatuh tempo {formatDate(d.dueDate)}
                      </span>
                    </p>
                    <h3 className="text-base font-bold text-[#141517]">{d.partyName}</h3>
                    <p className="text-xs text-zinc-500">{d.description}</p>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] font-medium text-zinc-500">
                        {isPaid ? 'Status Lunas' : 'Sisa Tagihan'}
                      </p>
                      <p
                        className={`font-mono text-lg font-bold tabular-nums ${
                          isPaid ? 'text-emerald-700' : 'text-[#141517]'
                        }`}
                      >
                        {isPaid ? 'LUNAS' : formatRupiah(remaining)}
                      </p>
                      <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        Dibayar {formatRupiah(d.paidAmount)} / {formatRupiah(d.totalAmount)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isPaid && (
                        <button
                          type="button"
                          onClick={() => openPayModal(d)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-ember px-3 py-1.5 text-xs font-semibold text-white hover:bg-ember-dark"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Catat Bayar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteDebt(d.id);
                          onToast('Catatan utang/piutang dihapus.', 'info');
                        }}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Hapus catatan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isPaid ? 'bg-emerald-600' : 'bg-ember'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Payment history summary */}
                {d.payments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-500">
                    {d.payments.map((pay) => (
                      <span key={pay.id} className="font-mono tabular-nums">
                        {formatDate(pay.date)}: {formatRupiah(pay.amount)} ({pay.method})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pay Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
              <h2 className="text-base font-bold text-[#141517]">Catat Pembayaran</h2>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmPay} className="space-y-4 p-5">
              <div className="rounded-lg bg-zinc-50 p-3 text-xs">
                <p className="font-bold text-[#141517]">{payTarget.partyName}</p>
                <p className="mt-0.5 text-zinc-600 font-mono tabular-nums">
                  Sisa tagihan: {formatRupiah(Math.max(0, payTarget.totalAmount - payTarget.paidAmount))}
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-600">
                  Nominal Bayar (Rp)
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, payTarget.totalAmount - payTarget.paidAmount)}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm font-bold outline-none focus:border-ember tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-600">
                  Metode
                </label>
                <select
                  value={payMethod}
                  onChange={(e) =>
                    setPayMethod(e.target.value as Exclude<PaymentMethod, 'Tempo'>)
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-ember"
                >
                  <option value="Transfer">Transfer</option>
                  <option value="Tunai">Tunai</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-600">
                  Catatan
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Contoh: Pelunasan via BCA"
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayTarget(null)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-white hover:bg-ember-dark"
                >
                  Simpan Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Add Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
              <h2 className="text-base font-bold text-[#141517]">Tambah Catatan Manual</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDebt} className="space-y-3.5 p-5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewForm({ ...newForm, type: 'piutang' })}
                  className={`rounded-lg border py-2 text-xs font-semibold ${
                    newForm.type === 'piutang'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                      : 'border-zinc-200 text-zinc-600'
                  }`}
                >
                  Piutang Pelanggan
                </button>
                <button
                  type="button"
                  onClick={() => setNewForm({ ...newForm, type: 'utang' })}
                  className={`rounded-lg border py-2 text-xs font-semibold ${
                    newForm.type === 'utang'
                      ? 'border-red-600 bg-red-50 text-red-700'
                      : 'border-zinc-200 text-zinc-600'
                  }`}
                >
                  Utang Supplier
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-600">
                  Nama Pelanggan / Supplier
                </label>
                <input
                  type="text"
                  value={newForm.partyName}
                  onChange={(e) => setNewForm({ ...newForm, partyName: e.target.value })}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Total Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newForm.totalAmount}
                    onChange={(e) => setNewForm({ ...newForm, totalAmount: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm outline-none focus:border-ember"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Sudah Dibayar (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newForm.paidAmount}
                    onChange={(e) => setNewForm({ ...newForm, paidAmount: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm outline-none focus:border-ember"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    No. Referensi
                  </label>
                  <input
                    type="text"
                    value={newForm.referenceNo}
                    onChange={(e) => setNewForm({ ...newForm, referenceNo: e.target.value })}
                    placeholder="Opsional"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-xs outline-none focus:border-ember"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    value={newForm.dueDate}
                    onChange={(e) => setNewForm({ ...newForm, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-ember"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-600">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={newForm.description}
                  onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                  placeholder="Rincian barang atau catatan"
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-white hover:bg-ember-dark"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
