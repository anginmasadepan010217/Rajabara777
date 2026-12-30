import { Plus, Receipt, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Expense, ExpenseCategory, PaymentMethod } from '../types';
import { formatDate, formatRupiah, todayISO } from '../utils/format';

interface BiayaViewProps {
  expenses: Expense[];
  onSaveExpense: (expense: Omit<Expense, 'id'> & { id?: string }) => void;
  onDeleteExpense: (id: string) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Gaji & Upah',
  'Listrik & Air',
  'Transport & BBM',
  'Bahan Penolong',
  'Perawatan Mesin',
  'Lainnya',
];

export function BiayaView({
  expenses,
  onSaveExpense,
  onDeleteExpense,
  onToast,
}: BiayaViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Transport & BBM');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState<Exclude<PaymentMethod, 'Tempo'>>('Tunai');
  const [notes, setNotes] = useState('');
  const [filterCat, setFilterCat] = useState<string>('Semua');

  const filtered = useMemo(() => {
    if (filterCat === 'Semua') return expenses;
    return expenses.filter((e) => e.category === filterCat);
  }, [expenses, filterCat]);

  const totalAll = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(0, Number(amount) || 0);
    if (!title.trim() || num <= 0) {
      onToast('Lengkapi keterangan biaya dan nominal.', 'error');
      return;
    }
    onSaveExpense({
      date,
      category,
      title: title.trim(),
      amount: num,
      paymentMethod: method,
      notes: notes.trim(),
    });
    setTitle('');
    setAmount('');
    setNotes('');
    onToast('Biaya operasional berhasil dicatat.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#141517]">Biaya Operasional</h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Catat pengeluaran harian pabrik seperti upah, solar, listrik, dan perawatan mesin
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-right">
          <p className="text-[11px] font-medium text-zinc-500">Total Biaya Operasional</p>
          <p className="font-mono text-sm font-bold text-red-600 tabular-nums">
            {formatRupiah(totalAll)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-3.5 rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-2"
        >
          <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
            <Receipt className="h-4 w-4 text-ember" />
            <h2 className="text-sm font-bold text-[#141517]">Catat Pengeluaran Baru</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Nama / Keterangan Biaya
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Solar truk pengiriman"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-ember"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Nominal (Rp)
              </label>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm font-semibold outline-none focus:border-ember tabular-nums"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Tanggal
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Sumber Dana
              </label>
              <select
                value={method}
                onChange={(e) =>
                  setMethod(e.target.value as Exclude<PaymentMethod, 'Tempo'>)
                }
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-ember"
              >
                <option value="Tunai">Tunai / Kas Kecil</option>
                <option value="Transfer">Transfer Bank</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Keterangan tambahan"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ember px-5 py-2.5 text-sm font-semibold text-white hover:bg-ember-dark whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Simpan Biaya
            </button>
          </div>
        </form>

        {/* Breakdown */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-sm font-bold text-[#141517]">Rincian per Kategori</h2>
          <div className="mt-4 space-y-3">
            {byCategory.length === 0 ? (
              <p className="text-xs text-zinc-500">Belum ada data pengeluaran.</p>
            ) : (
              byCategory.map(([cat, amt]) => {
                const pct = totalAll > 0 ? Math.round((amt / totalAll) * 100) : 0;
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-700">{cat}</span>
                      <span className="font-mono font-semibold text-[#141517] tabular-nums">
                        {formatRupiah(amt)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className="h-full bg-charcoal"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#141517]">Daftar Biaya Operasional</h2>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 outline-none focus:border-ember"
          >
            <option value="Semua">Semua Kategori</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50 text-xs font-semibold text-zinc-500">
              <tr>
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Keterangan</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-4 py-3 text-right">Nominal</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-zinc-500">
                    Belum ada biaya operasional tercatat.
                  </td>
                </tr>
              ) : (
                filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-zinc-50">
                    <td className="px-5 py-3 text-xs text-zinc-600">
                      {formatDate(exp.date)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-700">
                      {exp.category}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#141517]">{exp.title}</p>
                      {exp.notes && <p className="text-xs text-zinc-500">{exp.notes}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {exp.paymentMethod}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-red-600 tabular-nums">
                      {formatRupiah(exp.amount)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteExpense(exp.id);
                          onToast('Catatan biaya dihapus.', 'info');
                        }}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Hapus biaya"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
