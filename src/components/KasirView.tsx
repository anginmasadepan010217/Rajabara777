import {
  Box,
  CheckCircle2,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CartItem, PaymentMethod, Product, Sale } from '../types';
import { formatDate, formatRupiah } from '../utils/format';

interface KasirViewProps {
  products: Product[];
  sales: Sale[];
  onCreateSale: (payload: {
    customerName: string;
    items: CartItem[];
    discount: number;
    paidAmount: number;
    paymentMethod: PaymentMethod;
    notes: string;
  }) => Sale;
  onViewReceipt: (sale: Sale) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function KasirView({
  products,
  sales,
  onCreateSale,
  onViewReceipt,
  onToast,
}: KasirViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('Semua');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('Pelanggan Umum');
  const [discount, setDiscount] = useState<string>('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [paidInput, setPaidInput] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [activeTab, setActiveTab] = useState<'pos' | 'riwayat'>('pos');

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(products.map((p) => p.category)));
    return ['Semua', ...uniq];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === 'Semua' || p.category === category;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, search, category]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );
  const discountNum = Math.max(0, Number(discount) || 0);
  const total = Math.max(0, subtotal - discountNum);
  const paidNum =
    paidInput === ''
      ? paymentMethod === 'Tempo'
        ? 0
        : total
      : Math.max(0, Number(paidInput) || 0);
  const change = paymentMethod === 'Tempo' ? 0 : Math.max(0, paidNum - total);
  const remainingDebt =
    paymentMethod === 'Tempo' ? Math.max(0, total - paidNum) : Math.max(0, total - paidNum);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      onToast(`Stok "${product.name}" sedang habis.`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.qty >= product.stock) {
          onToast(`Stok maksimal ${product.name}: ${product.stock} ${product.unit}`, 'info');
          return prev;
        }
        return prev.map((i) =>
          i.productId === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unit: product.unit,
          qty: 1,
          price: product.sellPrice,
          costPrice: product.costPrice,
        },
      ];
    });
  };

  const updateCartQty = (productId: string, qty: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    const clamped = Math.min(product.stock, qty);
    if (qty > product.stock) {
      onToast(`Stok tersisa ${product.stock} ${product.unit}`, 'info');
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, qty: clamped } : i))
    );
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      onToast('Tambahkan minimal 1 barang ke keranjang.', 'error');
      return;
    }
    if (paymentMethod !== 'Tempo' && paidNum < total) {
      onToast(
        'Nominal bayar kurang dari total. Ubah metode ke Tempo jika dicatat sebagai piutang.',
        'error'
      );
      return;
    }

    const sale = onCreateSale({
      customerName: customerName.trim() || 'Pelanggan Umum',
      items: cart,
      discount: discountNum,
      paidAmount: paidNum,
      paymentMethod,
      notes,
    });

    setCart([]);
    setDiscount('0');
    setPaidInput('');
    setNotes('');
    setCustomerName('Pelanggan Umum');
    onToast(`Nota ${sale.invoiceNo} berhasil disimpan.`, 'success');
    onViewReceipt(sale);
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#141517]">Kasir Penjualan</h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Pilih barang, atur pembayaran tunai/transfer/QRIS atau tempo piutang
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('pos')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'pos'
                ? 'bg-charcoal text-white'
                : 'text-zinc-600 hover:text-[#141517]'
            }`}
          >
            Layar Kasir
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('riwayat')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'riwayat'
                ? 'bg-charcoal text-white'
                : 'text-zinc-600 hover:text-[#141517]'
            }`}
          >
            Riwayat Nota ({sales.length})
          </button>
        </div>
      </div>

      {activeTab === 'pos' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Product Selection */}
          <div className="space-y-4 xl:col-span-7 2xl:col-span-8">
            <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama barang atau kode SKU..."
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pr-3 pl-9 text-sm text-[#141517] outline-none transition-colors focus:border-ember focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      category === cat
                        ? 'bg-ember text-white'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 hover:text-[#141517]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white py-14 text-center">
                <Box className="mx-auto h-9 w-9 text-zinc-300" />
                <p className="mt-2 text-sm font-medium text-zinc-700">
                  Produk tidak ditemukan
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Coba ubah kata kunci pencarian atau pilih kategori lain.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => {
                  const inCart = cart.find((i) => i.productId === product.id);
                  const outOfStock = product.stock <= 0;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => addToCart(product)}
                      disabled={outOfStock}
                      className={`group flex flex-col overflow-hidden rounded-xl border bg-white text-left transition-all ${
                        inCart
                          ? 'border-ember ring-1 ring-ember/20'
                          : 'border-zinc-200 hover:border-zinc-300'
                      } ${outOfStock ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-100 text-zinc-400">
                            <Box className="h-10 w-10" />
                          </div>
                        )}
                        {inCart && (
                          <span className="absolute top-2.5 right-2.5 rounded-lg bg-ember px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums shadow-sm">
                            {inCart.qty}x
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-3.5">
                        <p className="text-[11px] font-medium text-zinc-500">
                          {product.category} · {product.sku}
                        </p>
                        <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-[#141517]">
                          {product.name}
                        </h3>
                        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                          <div>
                            <p className="font-mono text-sm font-bold text-ember tabular-nums">
                              {formatRupiah(product.sellPrice)}
                            </p>
                            <p className="text-[11px] text-zinc-500">/{product.unit}</p>
                          </div>
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              outOfStock
                                ? 'text-red-600'
                                : product.stock <= product.minStock
                                ? 'text-amber-700'
                                : 'text-zinc-500'
                            }`}
                          >
                            Stok {product.stock}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cart / Checkout Panel */}
          <div className="xl:col-span-5 2xl:col-span-4">
            <div className="sticky top-20 flex flex-col rounded-xl border border-zinc-200 bg-white">
              <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-ember" />
                  <h2 className="text-sm font-bold text-[#141517]">Keranjang Belanja</h2>
                </div>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Kosongkan
                  </button>
                )}
              </div>

              {/* Cart Items */}
              <div className="max-h-[260px] divide-y divide-zinc-100 overflow-y-auto px-4">
                {cart.length === 0 ? (
                  <div className="py-10 text-center">
                    <ShoppingCart className="mx-auto h-7 w-7 text-zinc-300" />
                    <p className="mt-2 text-xs font-medium text-zinc-500">
                      Belum ada barang dipilih
                    </p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.productId} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#141517]">
                          {item.name}
                        </p>
                        <p className="font-mono text-xs text-zinc-500 tabular-nums">
                          {formatRupiah(item.price)} / {item.unit}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.qty - 1)}
                            className="flex h-6 w-6 items-center justify-center rounded text-zinc-600 hover:bg-white hover:text-[#141517]"
                            aria-label="Kurangi jumlah"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={item.qty}
                            onChange={(e) =>
                              updateCartQty(item.productId, Number(e.target.value) || 0)
                            }
                            className="w-10 bg-transparent text-center font-mono text-xs font-bold text-[#141517] outline-none tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.qty + 1)}
                            className="flex h-6 w-6 items-center justify-center rounded text-zinc-600 hover:bg-white hover:text-[#141517]"
                            aria-label="Tambah jumlah"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#141517] tabular-nums">
                            {formatRupiah(item.price * item.qty)}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, 0)}
                            className="text-zinc-400 hover:text-red-600"
                            aria-label="Hapus item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Payment Form */}
              <div className="space-y-3 border-t border-zinc-200 bg-zinc-50/70 p-4 rounded-b-xl">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
                      Pelanggan
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nama pelanggan"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-[#141517] outline-none focus:border-ember"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
                      Diskon (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs text-[#141517] outline-none focus:border-ember tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
                    Metode Pembayaran
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['Tunai', 'Transfer', 'QRIS', 'Tempo'] as PaymentMethod[]).map(
                      (m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setPaymentMethod(m);
                            if (m === 'Tempo') setPaidInput('0');
                            else setPaidInput('');
                          }}
                          className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
                            paymentMethod === m
                              ? 'border-[#141517] bg-charcoal text-white'
                              : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100'
                          }`}
                        >
                          {m}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
                    {paymentMethod === 'Tempo' ? 'DP / Uang Muka (Rp)' : 'Uang Diterima (Rp)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={paidInput}
                    onChange={(e) => setPaidInput(e.target.value)}
                    placeholder={paymentMethod === 'Tempo' ? '0' : String(total)}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-sm font-bold text-[#141517] outline-none focus:border-ember tabular-nums"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Kirim armada sore"
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-[#141517] outline-none focus:border-ember"
                  />
                </div>

                <div className="space-y-1 border-t border-zinc-200 pt-3 text-xs">
                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatRupiah(subtotal)}</span>
                  </div>
                  {discountNum > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>Diskon</span>
                      <span className="font-mono text-red-600 tabular-nums">
                        -{formatRupiah(discountNum)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between pt-1 text-sm font-bold text-[#141517]">
                    <span>Total Tagihan</span>
                    <span className="font-mono text-lg text-ember tabular-nums">
                      {formatRupiah(total)}
                    </span>
                  </div>
                  {paymentMethod === 'Tempo' ? (
                    <div className="flex justify-between text-amber-700 font-medium">
                      <span>Sisa Masuk Piutang</span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(remainingDebt)}
                      </span>
                    </div>
                  ) : (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Kembalian</span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(change)}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-ember-dark"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Simpan Transaksi &amp; Cetak Nota
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-zinc-100 bg-zinc-50 text-xs font-semibold text-zinc-500">
                <tr>
                  <th className="px-5 py-3">No. Nota</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Pelanggan</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {sales.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-sm text-zinc-500">
                      Belum ada riwayat transaksi penjualan.
                    </td>
                  </tr>
                ) : (
                  sales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-zinc-50">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-[#141517]">
                        {sale.invoiceNo}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600">
                        {formatDate(sale.date)}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#141517]">
                        {sale.customerName}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600">
                        {sale.items.reduce((s, i) => s + i.qty, 0)} unit
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600">
                        {sale.paymentMethod}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        <span
                          className={
                            sale.status === 'Lunas' ? 'text-emerald-700' : 'text-amber-700'
                          }
                        >
                          {sale.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#141517] tabular-nums">
                        {formatRupiah(sale.total)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(sale)}
                          className="text-xs font-semibold text-ember hover:underline"
                        >
                          Nota
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
