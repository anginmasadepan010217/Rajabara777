import {
  Box,
  Download,
  ImagePlus,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Product, ProductCategory } from '../types';
import { downloadFile, formatNumber, formatRupiah, toCSV } from '../utils/format';

interface StokViewProps {
  products: Product[];
  onSaveProduct: (product: Omit<Product, 'id'> & { id?: string }) => void;
  onDeleteProduct: (id: string) => void;
  onAdjustStock: (id: string, delta: number) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const CATEGORIES: ProductCategory[] = [
  'Briket Shisha',
  'Briket BBQ',
  'Arang Kayu',
  'Arang Batok',
  'Bahan Baku',
  'Kemasan',
];

interface ProductFormState {
  id?: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unit: string;
  costPrice: string;
  sellPrice: string;
  stock: string;
  minStock: string;
  image?: string;
}

const EMPTY_FORM: ProductFormState = {
  sku: '',
  name: '',
  category: 'Briket Shisha',
  unit: 'Box 10 Kg',
  costPrice: '',
  sellPrice: '',
  stock: '0',
  minStock: '20',
};

export function StokView({
  products,
  onSaveProduct,
  onDeleteProduct,
  onAdjustStock,
  onToast,
}: StokViewProps) {
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('Semua');
  const [stockFilter, setStockFilter] = useState<'all' | 'low'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const compressImageToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
        img.onload = () => {
          const maxSide = 640;
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            if (width >= height) {
              height = Math.round((height * maxSide) / width);
              width = maxSide;
            } else {
              width = Math.round((width * maxSide) / height);
              height = maxSide;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(String(reader.result));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });

  const handleImageFileChange = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onToast('Pilih file berformat gambar (JPG, PNG, WebP).', 'error');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, image: dataUrl }));
      onToast('Gambar produk berhasil dimuat.', 'success');
    } catch {
      onToast('Gagal memproses gambar. Coba file lain.', 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = filterCat === 'Semua' || p.category === filterCat;
      const matchStock = stockFilter === 'all' || p.stock <= p.minStock;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchStock && matchQ;
    });
  }, [products, search, filterCat, stockFilter]);

  const inventoryValue = useMemo(
    () => products.reduce((sum, p) => sum + p.costPrice * p.stock, 0),
    [products]
  );
  const lowCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );

  const openAdd = () => {
    setForm({ ...EMPTY_FORM, sku: `RB-${String(products.length + 1).padStart(2, '0')}` });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      unit: p.unit,
      costPrice: String(p.costPrice),
      sellPrice: String(p.sellPrice),
      stock: String(p.stock),
      minStock: String(p.minStock),
      image: p.image,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onToast('Nama barang wajib diisi.', 'error');
      return;
    }
    onSaveProduct({
      id: form.id,
      sku: form.sku.trim() || `RB-${Date.now().toString().slice(-4)}`,
      name: form.name.trim(),
      category: form.category,
      unit: form.unit.trim() || 'Unit',
      costPrice: Math.max(0, Number(form.costPrice) || 0),
      sellPrice: Math.max(0, Number(form.sellPrice) || 0),
      stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
      minStock: Math.max(0, Math.floor(Number(form.minStock) || 0)),
      image: form.image?.trim() || undefined,
    });
    setModalOpen(false);
    onToast(form.id ? 'Data barang diperbarui.' : 'Barang baru ditambahkan.', 'success');
  };

  const exportCSV = () => {
    const csv = toCSV(
      ['SKU', 'Nama Barang', 'Kategori', 'Satuan', 'Harga Modal', 'Harga Jual', 'Stok', 'Stok Min'],
      products.map((p) => [
        p.sku,
        p.name,
        p.category,
        p.unit,
        p.costPrice,
        p.sellPrice,
        p.stock,
        p.minStock,
      ])
    );
    downloadFile(`stok-raja-bara.csv`, csv, 'text/csv;charset=utf-8');
    onToast('Data stok diekspor ke CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#141517]">Data Stok</h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Pantau stok gudang, harga modal, margin penjualan, dan koreksi cepat
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ember px-3.5 py-2 text-xs font-semibold text-white hover:bg-ember-dark whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Barang
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Total Jenis SKU</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141517] tabular-nums">
            {products.length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Nilai Aset Stok (Modal)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141517] tabular-nums">
            {formatRupiah(inventoryValue)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Perlu Restock</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {lowCount}{' '}
            <span className="font-sans text-xs font-medium text-zinc-500">barang</span>
          </p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari SKU atau nama barang..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-ember focus:bg-white"
          />
        </div>

        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 outline-none focus:border-ember"
        >
          <option value="Semua">Semua Kategori</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => setStockFilter('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              stockFilter === 'all' ? 'bg-white text-[#141517] shadow-xs' : 'text-zinc-600'
            }`}
          >
            Semua
          </button>
          <button
            type="button"
            onClick={() => setStockFilter('low')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              stockFilter === 'low' ? 'bg-white text-amber-700 shadow-xs' : 'text-zinc-600'
            }`}
          >
            Menipis ({lowCount})
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50 text-xs font-semibold text-zinc-500">
              <tr>
                <th className="px-5 py-3">Barang</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">Harga Modal</th>
                <th className="px-4 py-3 text-right">Harga Jual</th>
                <th className="px-4 py-3 text-center">Stok</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-zinc-500">
                    Tidak ada data barang yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isLow = p.stock <= p.minStock;
                  const margin =
                    p.sellPrice > 0
                      ? Math.round(((p.sellPrice - p.costPrice) / p.sellPrice) * 100)
                      : 0;
                  return (
                    <tr key={p.id} className="hover:bg-zinc-50/80">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 shrink-0 rounded-lg object-cover border border-zinc-200"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-400">
                              <Box className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#141517]">{p.name}</p>
                            <p className="font-mono text-[11px] text-zinc-500">
                              {p.sku} · {p.unit}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600">{p.category}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-zinc-600 tabular-nums">
                        {formatRupiah(p.costPrice)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-mono text-xs font-semibold text-[#141517] tabular-nums">
                          {formatRupiah(p.sellPrice)}
                        </p>
                        <p className="font-mono text-[10px] text-emerald-700 tabular-nums">
                          Margin {margin}%
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAdjustStock(p.id, -1)}
                            className="flex h-6 w-6 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                            aria-label="Kurangi stok"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[36px] text-center font-mono text-sm font-bold text-[#141517] tabular-nums">
                            {formatNumber(p.stock)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustStock(p.id, 1)}
                            className="flex h-6 w-6 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                            aria-label="Tambah stok"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        <span
                          className={
                            p.stock === 0
                              ? 'text-red-600'
                              : isLow
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }
                        >
                          {p.stock === 0 ? 'Habis' : isLow ? 'Menipis' : 'Aman'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-[#141517]"
                            aria-label="Edit barang"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProduct(p.id);
                              onToast(`"${p.name}" dihapus dari data stok.`, 'info');
                            }}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Hapus barang"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
              <h2 className="text-base font-bold text-[#141517]">
                {form.id ? 'Edit Data Barang' : 'Tambah Barang Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="max-h-[82vh] space-y-4 overflow-y-auto p-5">
              {/* Image input section */}
              <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
                <label className="block text-xs font-semibold text-zinc-700">
                  Gambar Produk (opsional)
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white">
                    {form.image ? (
                      <>
                        <img
                          src={form.image}
                          alt="Preview gambar barang"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, image: '' })}
                          className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600"
                          aria-label="Hapus gambar"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <ImagePlus className="h-6 w-6 text-zinc-400" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleImageFileChange(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#141517] hover:bg-zinc-100"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload Foto / Kamera
                      </button>
                      {form.image && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, image: '' })}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={form.image?.startsWith('data:') ? '' : form.image || ''}
                      onChange={(e) => setForm({ ...form, image: e.target.value })}
                      placeholder="Atau tempel URL gambar (https://...)"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-[#141517] outline-none focus:border-ember"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Kode SKU
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm outline-none focus:border-ember"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Nama Barang
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Briket Shisha Cube 25mm"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Kategori
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProductCategory })
                    }
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-ember"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Satuan
                  </label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="Box 10 Kg / Karung"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-ember"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Harga Modal (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.costPrice}
                    onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm outline-none focus:border-ember tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.sellPrice}
                    onChange={(e) => setForm({ ...form, sellPrice: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm outline-none focus:border-ember tabular-nums"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Stok Saat Ini
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm outline-none focus:border-ember tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">
                    Batas Stok Minimum
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm outline-none focus:border-ember tabular-nums"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-zinc-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-white hover:bg-ember-dark"
                >
                  Simpan Barang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
