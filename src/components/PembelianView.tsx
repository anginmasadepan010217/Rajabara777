import { Factory, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PaymentMethod, Product, Purchase, PurchaseItem } from '../types';
import { formatDate, formatRupiah, todayISO } from '../utils/format';

interface PembelianViewProps {
  products: Product[];
  purchases: Purchase[];
  onCreatePurchase: (payload: {
    supplierName: string;
    date: string;
    items: PurchaseItem[];
    paidAmount: number;
    paymentMethod: PaymentMethod;
    notes: string;
    updateCostPrice: boolean;
  }) => Purchase;
  onDeletePurchase: (id: string) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function PembelianView({
  products,
  purchases,
  onCreatePurchase,
  onDeletePurchase,
  onToast,
}: PembelianViewProps) {
  const [supplierName, setSupplierName] = useState('');
  const [date, setDate] = useState(todayISO());
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? '');
  const [qty, setQty] = useState('10');
  const [costPrice, setCostPrice] = useState(String(products[0]?.costPrice ?? 0));
  const [items, setItems] = useState<PurchaseItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Transfer');
  const [paidAmount, setPaidAmount] = useState('');
  const [updateCostPrice, setUpdateCostPrice] = useState(true);
  const [notes, setNotes] = useState('');

  const totalPO = useMemo(
    () => items.reduce((sum, i) => sum + i.costPrice * i.qty, 0),
    [items]
  );

  const handleProductChange = (pid: string) => {
    setSelectedProductId(pid);
    const p = products.find((x) => x.id === pid);
    if (p) setCostPrice(String(p.costPrice));
  };

  const addItem = () => {
    const product = products.find((p) => p.id === selectedProductId);
    if (!product) return;
    const qtyNum = Math.max(1, Math.floor(Number(qty) || 0));
    const costNum = Math.max(0, Number(costPrice) || 0);

    setItems((prev) => {
      const exists = prev.find((i) => i.productId === product.id);
      if (exists) {
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, qty: i.qty + qtyNum, costPrice: costNum }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unit: product.unit,
          qty: qtyNum,
          costPrice: costNum,
        },
      ];
    });
  };

  const handleSavePO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) {
      onToast('Nama supplier wajib diisi.', 'error');
      return;
    }
    if (items.length === 0) {
      onToast('Tambahkan minimal 1 barang pembelian.', 'error');
      return;
    }

    const paidNum =
      paidAmount === ''
        ? paymentMethod === 'Tempo'
          ? 0
          : totalPO
        : Math.max(0, Number(paidAmount) || 0);

    const po = onCreatePurchase({
      supplierName: supplierName.trim(),
      date,
      items,
      paidAmount: paidNum,
      paymentMethod,
      notes,
      updateCostPrice,
    });

    setSupplierName('');
    setItems([]);
    setPaidAmount('');
    setNotes('');
    onToast(`Pembelian ${po.poNumber} disimpan & stok gudang otomatis bertambah.`, 'success');
  };

  const totalSpent = useMemo(
    () => purchases.reduce((sum, p) => sum + p.total, 0),
    [purchases]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#141517]">Pembelian Pabrik</h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Catat barang masuk dari supplier untuk menambah stok dan merekap utang pabrik
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-right">
          <p className="text-[11px] font-medium text-zinc-500">Total Pembelian Tercatat</p>
          <p className="font-mono text-sm font-bold text-[#141517] tabular-nums">
            {formatRupiah(totalSpent)}
          </p>
        </div>
      </div>

      {/* Purchase Entry Form */}
      <form
        onSubmit={handleSavePO}
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5"
      >
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
          <Factory className="h-4 w-4 text-ember" />
          <h2 className="text-sm font-bold text-[#141517]">Input Barang Masuk (PO Baru)</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              Nama Supplier / Pabrik Pemasok
            </label>
            <input
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="Contoh: UD Batok Sulawesi Mandiri"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              Tanggal Masuk
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
              required
            />
          </div>
        </div>

        {/* Item picker row */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
              Pilih Barang
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs outline-none focus:border-ember"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.unit}) — Stok: {p.stock}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
              Jumlah
            </label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-ember tabular-nums"
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
              Harga Beli / Unit (Rp)
            </label>
            <input
              type="number"
              min={0}
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-ember tabular-nums"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={addItem}
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-charcoal px-3 py-2 text-xs font-semibold text-white hover:bg-charcoal-soft"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah
            </button>
          </div>
        </div>

        {/* Selected items */}
        {items.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-zinc-200">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500">
                <tr>
                  <th className="px-3 py-2">Barang</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Harga Beli</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                  <th className="px-3 py-2 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {items.map((item) => (
                  <tr key={item.productId}>
                    <td className="px-3 py-2 font-medium text-[#141517]">
                      {item.name} ({item.unit})
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {item.qty}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatRupiah(item.costPrice)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                      {formatRupiah(item.qty * item.costPrice)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) => prev.filter((i) => i.productId !== item.productId))
                        }
                        className="text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="inline h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              Metode Pembayaran
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => {
                const m = e.target.value as PaymentMethod;
                setPaymentMethod(m);
                if (m === 'Tempo') setPaidAmount('0');
                else setPaidAmount('');
              }}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-ember"
            >
              <option value="Transfer">Transfer (Lunas)</option>
              <option value="Tunai">Tunai (Lunas)</option>
              <option value="QRIS">QRIS (Lunas)</option>
              <option value="Tempo">Tempo (Masuk Utang Supplier)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              {paymentMethod === 'Tempo' ? 'DP Dibayar (Rp)' : 'Total Dibayar (Rp)'}
            </label>
            <input
              type="number"
              min={0}
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              placeholder={paymentMethod === 'Tempo' ? '0' : String(totalPO)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm outline-none focus:border-ember tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              Catatan PO
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Kadar air < 6%"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
            <input
              type="checkbox"
              checked={updateCostPrice}
              onChange={(e) => setUpdateCostPrice(e.target.checked)}
              className="rounded border-zinc-300 accent-ember"
            />
            Perbarui harga modal barang sesuai pembelian terakhir
          </label>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[11px] text-zinc-500">Total Pembelian</p>
              <p className="font-mono text-lg font-bold text-ember tabular-nums">
                {formatRupiah(totalPO)}
              </p>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-ember px-5 py-2.5 text-sm font-semibold text-white hover:bg-ember-dark"
            >
              Simpan Pembelian
            </button>
          </div>
        </div>
      </form>

      {/* History */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#141517]">Riwayat Pembelian Pabrik</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50 text-xs font-semibold text-zinc-500">
              <tr>
                <th className="px-5 py-3">No. PO</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Barang</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-zinc-500">
                    Belum ada catatan pembelian pabrik.
                  </td>
                </tr>
              ) : (
                purchases.map((po) => (
                  <tr key={po.id} className="hover:bg-zinc-50">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#141517]">
                      {po.poNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {formatDate(po.date)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#141517]">
                      {po.supplierName}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {po.items.map((i) => `${i.name} (${i.qty})`).join(', ')}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          po.status === 'Lunas' ? 'text-emerald-700' : 'text-amber-700'
                        }
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#141517] tabular-nums">
                      {formatRupiah(po.total)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePurchase(po.id);
                          onToast(`PO ${po.poNumber} dihapus & stok dikembalikan.`, 'info');
                        }}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Hapus pembelian"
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
