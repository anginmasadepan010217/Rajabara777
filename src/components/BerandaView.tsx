import {
  AlertTriangle,
  ArrowRight,
  Box,
  CreditCard,
  Factory,
  Pencil,
  Receipt,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { HERO_IMAGE } from '../data/seed';
import { AppData, NavPage, Sale } from '../types';
import { daysAgoISO, formatDate, formatNumber, formatRupiah, formatRupiahCompact } from '../utils/format';

interface BerandaViewProps {
  data: AppData;
  onNavigate: (page: NavPage) => void;
  onOpenProfile: () => void;
  onViewReceipt: (sale: Sale) => void;
}

export function BerandaView({
  data,
  onNavigate,
  onOpenProfile,
  onViewReceipt,
}: BerandaViewProps) {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const totalSales = data.sales.reduce((sum, s) => sum + s.total, 0);
    const totalCOGS = data.sales.reduce(
      (sum, s) =>
        sum + s.items.reduce((isum, item) => isum + item.costPrice * item.qty, 0),
      0
    );
    const totalExpenses = data.expenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = totalSales - totalCOGS - totalExpenses;

    const totalStockQty = data.products.reduce((sum, p) => sum + p.stock, 0);
    const lowStockProducts = data.products.filter((p) => p.stock <= p.minStock);

    const piutangSisa = data.debts
      .filter((d) => d.type === 'piutang')
      .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);
    const utangSisa = data.debts
      .filter((d) => d.type === 'utang')
      .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);

    const activeDebts = data.debts.filter((d) => d.totalAmount > d.paidAmount);

    return {
      totalSales,
      netProfit,
      totalExpenses,
      totalStockQty,
      lowStockProducts,
      piutangSisa,
      utangSisa,
      activeDebtCount: activeDebts.length,
    };
  }, [data]);

  // Last 7 days bar chart data
  const chartData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const iso = daysAgoISO(6 - i);
      const label = new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
      });
      const sales = data.sales
        .filter((s) => s.date === iso)
        .reduce((sum, s) => sum + s.total, 0);
      const expense = data.expenses
        .filter((e) => e.date === iso)
        .reduce((sum, e) => sum + e.amount, 0);
      return { iso, label, sales, expense };
    });
    const maxVal = Math.max(1000000, ...days.map((d) => Math.max(d.sales, d.expense)));
    return { days, maxVal };
  }, [data.sales, data.expenses]);

  const activeHoverData = chartData.days.find((d) => d.iso === hoveredDay);

  return (
    <div className="space-y-6">
      {/* Hero Banner Card matching the charcoal photo visible behind the drawer */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-charcoal text-white">
        <img
          src={HERO_IMAGE}
          alt="Pabrik briket arang Raja Bara Factory"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F1012]/92 via-[#0F1012]/72 to-[#0F1012]/35"
          aria-hidden="true"
        />

        <div className="relative flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end">
          <div className="max-w-xl space-y-3">
            <p className="text-xs font-semibold tracking-wider text-ember-light uppercase">
              {data.profile.shortLabel || 'RAJA BARA'}
              <span className="mx-2 text-zinc-400">·</span>
              <span className="text-zinc-200 normal-case tracking-normal">
                Pemilik: {data.profile.ownerName}
              </span>
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
              {data.profile.businessName}
            </h1>
            <p className="text-sm leading-relaxed text-zinc-200 sm:text-[15px]">
              Kelola stok gudang, catat transaksi kasir, pantau utang piutang,
              pembelian pabrik, serta cetak laporan pembukuan dalam satu tempat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20 whitespace-nowrap"
            >
              <Pencil className="h-4 w-4" />
              Edit Pemilik
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pembelian')}
              className="inline-flex items-center gap-2 rounded-xl bg-ember px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ember-dark whitespace-nowrap"
            >
              <Factory className="h-4 w-4" />
              Pembelian Pabrik
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-500">Total Penjualan</p>
              <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#141517] tabular-nums">
                {formatRupiahCompact(metrics.totalSales)}
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-[18px] w-[18px]" />
            </div>
          </div>
          <p className="mt-3 text-xs text-zinc-500 tabular-nums">
            {data.sales.length} transaksi tercatat
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-500">Estimasi Laba Bersih</p>
              <p
                className={`mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums ${
                  metrics.netProfit >= 0 ? 'text-[#141517]' : 'text-red-600'
                }`}
              >
                {formatRupiahCompact(metrics.netProfit)}
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ember-soft text-ember">
              <Receipt className="h-[18px] w-[18px]" />
            </div>
          </div>
          <p className="mt-3 text-xs text-zinc-500 tabular-nums">
            Biaya ops: {formatRupiahCompact(metrics.totalExpenses)}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-500">Total Stok Gudang</p>
              <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#141517] tabular-nums">
                {formatNumber(metrics.totalStockQty)}{' '}
                <span className="font-sans text-xs font-medium text-zinc-500">unit</span>
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
              <Box className="h-[18px] w-[18px]" />
            </div>
          </div>
          <p className="mt-3 text-xs text-zinc-500 tabular-nums">
            {data.products.length} jenis barang ·{' '}
            <span
              className={
                metrics.lowStockProducts.length > 0 ? 'font-medium text-amber-700' : ''
              }
            >
              {metrics.lowStockProducts.length} menipis
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('utang')}
          className="rounded-xl border border-zinc-200 bg-white p-5 text-left transition-colors hover:border-zinc-300 hover:bg-zinc-50/70"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-500">Piutang Aktif</p>
              <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#141517] tabular-nums">
                {formatRupiahCompact(metrics.piutangSisa)}
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ember-soft text-ember">
              <CreditCard className="h-[18px] w-[18px]" />
            </div>
          </div>
          <p className="mt-3 text-xs text-zinc-500 tabular-nums">
            Utang supplier: {formatRupiahCompact(metrics.utangSisa)}
          </p>
        </button>
      </section>

      {/* Main Middle Grid: 7-Day Chart + Stok Menipis */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 7-Day Sales vs Expense Chart */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#141517]">
                Arus Transaksi 7 Hari Terakhir
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Perbandingan penjualan harian dan biaya operasional
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-ember" />
                Penjualan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-charcoal" />
                Biaya
              </span>
            </div>
          </div>

          <div className="mt-4 h-[24px] text-xs text-zinc-600">
            {activeHoverData ? (
              <span className="font-mono tabular-nums">
                {activeHoverData.label} · Penjualan:{' '}
                <strong className="text-[#141517]">
                  {formatRupiah(activeHoverData.sales)}
                </strong>{' '}
                · Biaya:{' '}
                <strong className="text-[#141517]">
                  {formatRupiah(activeHoverData.expense)}
                </strong>
              </span>
            ) : (
              <span className="text-zinc-400">
                Arahkan kursor ke batang grafik untuk melihat nominal detail
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-7 items-end gap-2 border-b border-zinc-200 pt-2 pb-1 sm:gap-4 h-48">
            {chartData.days.map((d) => {
              const salesPct = Math.max(d.sales > 0 ? 6 : 0, (d.sales / chartData.maxVal) * 100);
              const expPct = Math.max(d.expense > 0 ? 6 : 0, (d.expense / chartData.maxVal) * 100);
              return (
                <div
                  key={d.iso}
                  onMouseEnter={() => setHoveredDay(d.iso)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="flex h-full flex-col justify-end rounded-t-lg px-0.5 transition-colors hover:bg-zinc-50"
                >
                  <div className="flex h-full items-end justify-center gap-1">
                    <div
                      className="w-full max-w-[18px] rounded-t-md bg-ember transition-all duration-200"
                      style={{ height: `${salesPct}%` }}
                      title={`Penjualan ${d.label}: ${formatRupiah(d.sales)}`}
                    />
                    <div
                      className="w-full max-w-[14px] rounded-t-md bg-charcoal transition-all duration-200"
                      style={{ height: `${expPct}%` }}
                      title={`Biaya ${d.label}: ${formatRupiah(d.expense)}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-2 text-center text-[11px] font-medium text-zinc-500 sm:gap-4">
            {chartData.days.map((d) => (
              <span key={d.iso} className="truncate">
                {d.label}
              </span>
            ))}
          </div>
        </div>

        {/* Low Stock Alert & Quick Actions */}
        <div className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#141517]">Peringatan Stok</h2>
            <button
              type="button"
              onClick={() => onNavigate('stok')}
              className="text-xs font-semibold text-ember hover:underline whitespace-nowrap"
            >
              Kelola Stok
            </button>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500">
            Barang di bawah atau mendekati batas minimum
          </p>

          <div className="mt-4 flex-1 divide-y divide-zinc-100">
            {metrics.lowStockProducts.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                <Box className="h-8 w-8 text-zinc-300" />
                <p className="mt-2 text-sm font-medium text-zinc-700">
                  Semua stok aman
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Belum ada barang di bawah batas minimum.
                </p>
              </div>
            ) : (
              metrics.lowStockProducts.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#141517]">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Min. {item.minStock} {item.unit} · {item.sku}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 font-mono text-xs font-bold text-amber-700 tabular-nums">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{item.stock}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('kasir')}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-charcoal-soft"
          >
            <ShoppingCart className="h-4 w-4" />
            Buka Kasir Penjualan
          </button>
        </div>
      </section>

      {/* Recent Sales Table */}
      <section className="rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#141517]">Transaksi Terbaru</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Klik baris nota untuk melihat atau mencetak struk penjualan
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('laporan')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-ember hover:underline whitespace-nowrap"
          >
            Lihat Laporan PDF
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50/70 text-xs font-semibold text-zinc-500">
              <tr>
                <th className="px-5 py-3">No. Nota</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.sales.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-zinc-500">
                    Belum ada transaksi penjualan. Mulai melalui menu Kasir Penjualan.
                  </td>
                </tr>
              ) : (
                data.sales.slice(0, 6).map((sale) => (
                  <tr
                    key={sale.id}
                    onClick={() => onViewReceipt(sale)}
                    className="cursor-pointer transition-colors hover:bg-zinc-50"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#141517] tabular-nums">
                      {sale.invoiceNo}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {formatDate(sale.date)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#141517]">
                      {sale.customerName}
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
                    <td className="px-5 py-3 text-right font-mono text-sm font-semibold text-[#141517] tabular-nums">
                      {formatRupiah(sale.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
