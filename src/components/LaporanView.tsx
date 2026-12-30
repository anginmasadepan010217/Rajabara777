import { Download, Eye, Flame, Printer, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppData, Sale } from '../types';
import {
  daysAgoISO,
  downloadFile,
  formatDate,
  formatNumber,
  formatRupiah,
  toCSV,
  todayISO,
} from '../utils/format';

interface LaporanViewProps {
  data: AppData;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type ReportType =
  | 'hari_ini'
  | 'bulanan'
  | 'tahunan'
  | 'rentang'
  | 'laba_rugi'
  | 'stok';

const REPORT_TABS: { id: ReportType; label: string }[] = [
  { id: 'hari_ini', label: 'Hari Ini' },
  { id: 'bulanan', label: 'Bulanan' },
  { id: 'tahunan', label: 'Tahunan' },
  { id: 'rentang', label: 'Rentang Tanggal' },
  { id: 'laba_rugi', label: 'Laba Rugi' },
  { id: 'stok', label: 'Stock Barang' },
];

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function currentMonthValue(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getSaleCOGS(sale: Sale): number {
  return sale.items.reduce((sum, i) => sum + i.costPrice * i.qty, 0);
}

export function LaporanView({ data, onToast }: LaporanViewProps) {
  const [reportType, setReportType] = useState<ReportType>('hari_ini');
  const [selectedMonth, setSelectedMonth] = useState(currentMonthValue());
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
  const [startDate, setStartDate] = useState(daysAgoISO(30));
  const [endDate, setEndDate] = useState(todayISO());
  const [previewOpen, setPreviewOpen] = useState(false);

  const today = todayISO();

  const availableYears = useMemo(() => {
    const yrs = new Set<string>([String(new Date().getFullYear())]);
    data.sales.forEach((s) => yrs.add(s.date.slice(0, 4)));
    data.expenses.forEach((e) => yrs.add(e.date.slice(0, 4)));
    data.purchases.forEach((p) => yrs.add(p.date.slice(0, 4)));
    return Array.from(yrs).sort((a, b) => Number(b) - Number(a));
  }, [data.sales, data.expenses, data.purchases]);

  // Period metadata & filtered datasets
  const report = useMemo(() => {
    const filterByDate = (dateStr: string) => {
      if (reportType === 'hari_ini') return dateStr === today;
      if (reportType === 'bulanan') return dateStr.startsWith(selectedMonth);
      if (reportType === 'tahunan') return dateStr.startsWith(selectedYear);
      if (reportType === 'rentang' || reportType === 'laba_rugi') {
        return (!startDate || dateStr >= startDate) && (!endDate || dateStr <= endDate);
      }
      return true;
    };

    const sales = data.sales
      .filter((s) => filterByDate(s.date))
      .sort((a, b) => b.date.localeCompare(a.date));
    const purchases = data.purchases
      .filter((p) => filterByDate(p.date))
      .sort((a, b) => b.date.localeCompare(a.date));
    const expenses = data.expenses
      .filter((e) => filterByDate(e.date))
      .sort((a, b) => b.date.localeCompare(a.date));

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalPaidSales = sales.reduce((sum, s) => sum + s.paidAmount, 0);
    const totalDiscount = sales.reduce((sum, s) => sum + s.discount, 0);
    const totalCOGS = sales.reduce((sum, s) => sum + getSaleCOGS(s), 0);
    const grossProfit = totalSales - totalCOGS;
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;
    const totalPurchases = purchases.reduce((sum, p) => sum + p.total, 0);

    // Monthly breakdown (for annual report)
    const monthlyRows = MONTH_NAMES.map((monthName, idx) => {
      const prefix = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
      const mSales = data.sales.filter((s) => s.date.startsWith(prefix));
      const mExpenses = data.expenses.filter((e) => e.date.startsWith(prefix));
      const omzet = mSales.reduce((s, x) => s + x.total, 0);
      const hpp = mSales.reduce((s, x) => s + getSaleCOGS(x), 0);
      const kotor = omzet - hpp;
      const biaya = mExpenses.reduce((s, x) => s + x.amount, 0);
      return {
        month: monthName,
        count: mSales.length,
        omzet,
        hpp,
        kotor,
        biaya,
        bersih: kotor - biaya,
      };
    });

    // Expense breakdown by category (for Laba Rugi table)
    const expenseByCat = Object.entries(
      expenses.reduce<Record<string, number>>((acc, e) => {
        acc[e.category] = (acc[e.category] || 0) + e.amount;
        return acc;
      }, {})
    ).sort((a, b) => b[1] - a[1]);

    // Stock totals
    const stockTotals = data.products.reduce(
      (acc, p) => {
        acc.qty += p.stock;
        acc.costValue += p.stock * p.costPrice;
        acc.sellValue += p.stock * p.sellPrice;
        return acc;
      },
      { qty: 0, costValue: 0, sellValue: 0 }
    );

    const periodLabel = (() => {
      if (reportType === 'hari_ini') return `Hari Ini (${formatDate(today)})`;
      if (reportType === 'bulanan') {
        const [y, m] = selectedMonth.split('-');
        const mIdx = Math.max(0, Math.min(11, Number(m) - 1));
        return `Bulan ${MONTH_NAMES[mIdx]} ${y}`;
      }
      if (reportType === 'tahunan') return `Tahun ${selectedYear}`;
      if (reportType === 'stok') return `Posisi Per ${formatDate(today)}`;
      return `${formatDate(startDate)} – ${formatDate(endDate)}`;
    })();

    const title = (() => {
      if (reportType === 'hari_ini') return 'Laporan Penjualan Hari Ini';
      if (reportType === 'bulanan') return 'Laporan Penjualan Bulanan';
      if (reportType === 'tahunan') return 'Laporan Penjualan Tahunan';
      if (reportType === 'rentang') return 'Laporan Penjualan Rentang Tanggal';
      if (reportType === 'laba_rugi') return 'Laporan Laba Rugi';
      return 'Laporan Stock Barang';
    })();

    return {
      sales,
      purchases,
      expenses,
      totalSales,
      totalPaidSales,
      totalDiscount,
      totalCOGS,
      grossProfit,
      totalExpenses,
      netProfit,
      totalPurchases,
      monthlyRows,
      expenseByCat,
      stockTotals,
      periodLabel,
      title,
    };
  }, [data, reportType, today, selectedMonth, selectedYear, startDate, endDate]);

  const handleExportCSV = () => {
    if (reportType === 'stok') {
      const csv = toCSV(
        [
          'SKU',
          'Nama Barang',
          'Kategori',
          'Satuan',
          'Stok',
          'Stok Min',
          'Harga Modal',
          'Harga Jual',
          'Nilai Modal',
          'Nilai Jual',
          'Status',
        ],
        data.products.map((p) => [
          p.sku,
          p.name,
          p.category,
          p.unit,
          p.stock,
          p.minStock,
          p.costPrice,
          p.sellPrice,
          p.stock * p.costPrice,
          p.stock * p.sellPrice,
          p.stock === 0 ? 'Habis' : p.stock <= p.minStock ? 'Menipis' : 'Aman',
        ])
      );
      downloadFile(`laporan-stok-${today}.csv`, csv, 'text/csv;charset=utf-8');
    } else if (reportType === 'tahunan') {
      const csv = toCSV(
        ['Bulan', 'Jumlah Nota', 'Omzet Penjualan', 'HPP', 'Laba Kotor', 'Biaya Ops', 'Laba Bersih'],
        report.monthlyRows.map((m) => [
          m.month,
          m.count,
          m.omzet,
          m.hpp,
          m.kotor,
          m.biaya,
          m.bersih,
        ])
      );
      downloadFile(`laporan-tahunan-${selectedYear}.csv`, csv, 'text/csv;charset=utf-8');
    } else if (reportType === 'laba_rugi') {
      const rows: (string | number)[][] = [
        ['Pendapatan', 'Total Penjualan', report.totalSales],
        ['Beban Pokok', 'Harga Pokok Penjualan (HPP)', -report.totalCOGS],
        ['Ringkasan', 'Laba Kotor', report.grossProfit],
        ...report.expenseByCat.map(([cat, amt]) => ['Biaya Operasional', cat, -amt]),
        ['Ringkasan', 'Total Biaya Operasional', -report.totalExpenses],
        ['Hasil Akhir', 'Laba Bersih', report.netProfit],
      ];
      const csv = toCSV(['Kelompok', 'Uraian', 'Jumlah (Rp)'], rows);
      downloadFile(`laporan-laba-rugi-${startDate}-${endDate}.csv`, csv, 'text/csv;charset=utf-8');
    } else {
      const csv = toCSV(
        ['No Nota', 'Tanggal', 'Pelanggan', 'Qty Item', 'Metode', 'Status', 'Diskon', 'Total', 'Dibayar', 'Laba Kotor'],
        report.sales.map((s) => [
          s.invoiceNo,
          s.date,
          s.customerName,
          s.items.reduce((sum, i) => sum + i.qty, 0),
          s.paymentMethod,
          s.status,
          s.discount,
          s.total,
          s.paidAmount,
          s.total - getSaleCOGS(s),
        ])
      );
      downloadFile(`laporan-penjualan-${reportType}-${today}.csv`, csv, 'text/csv;charset=utf-8');
    }
    onToast('Laporan berhasil diekspor ke CSV.', 'success');
  };

  // Reusable table content rendered inside BOTH normal view and Preview Modal
  const renderReportTable = () => {
    if (reportType === 'tahunan') {
      const tCount = report.monthlyRows.reduce((s, r) => s + r.count, 0);
      const tOmzet = report.monthlyRows.reduce((s, r) => s + r.omzet, 0);
      const tHpp = report.monthlyRows.reduce((s, r) => s + r.hpp, 0);
      const tKotor = report.monthlyRows.reduce((s, r) => s + r.kotor, 0);
      const tBiaya = report.monthlyRows.reduce((s, r) => s + r.biaya, 0);
      const tBersih = report.monthlyRows.reduce((s, r) => s + r.bersih, 0);

      return (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-zinc-300 bg-zinc-50 text-zinc-600">
                <th className="px-3 py-2.5 font-semibold">Bulan</th>
                <th className="px-3 py-2.5 text-right font-semibold">Nota</th>
                <th className="px-3 py-2.5 text-right font-semibold">Penjualan</th>
                <th className="px-3 py-2.5 text-right font-semibold">HPP</th>
                <th className="px-3 py-2.5 text-right font-semibold">Laba Kotor</th>
                <th className="px-3 py-2.5 text-right font-semibold">Biaya Ops</th>
                <th className="px-3 py-2.5 text-right font-semibold">Laba Bersih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {report.monthlyRows.map((row) => (
                <tr key={row.month} className="hover:bg-zinc-50/70">
                  <td className="px-3 py-2 font-medium text-[#141517]">{row.month}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">{row.count}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">{formatRupiah(row.omzet)}</td>
                  <td className="px-3 py-2 text-right font-mono text-zinc-600 tabular-nums">{formatRupiah(row.hpp)}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">{formatRupiah(row.kotor)}</td>
                  <td className="px-3 py-2 text-right font-mono text-red-600 tabular-nums">{formatRupiah(row.biaya)}</td>
                  <td className={`px-3 py-2 text-right font-mono font-semibold tabular-nums ${row.bersih >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {formatRupiah(row.bersih)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-charcoal bg-zinc-100 font-bold text-[#141517]">
                <td className="px-3 py-2.5">TOTAL {selectedYear}</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">{tCount}</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatRupiah(tOmzet)}</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatRupiah(tHpp)}</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatRupiah(tKotor)}</td>
                <td className="px-3 py-2.5 text-right font-mono text-red-600 tabular-nums">{formatRupiah(tBiaya)}</td>
                <td className={`px-3 py-2.5 text-right font-mono tabular-nums ${tBersih >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                  {formatRupiah(tBersih)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      );
    }

    if (reportType === 'laba_rugi') {
      const marginPct =
        report.totalSales > 0
          ? ((report.netProfit / report.totalSales) * 100).toFixed(1).replace('.', ',')
          : '0';

      return (
        <div className="space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-y border-zinc-300 bg-zinc-50 text-zinc-600">
                  <th className="px-3 py-2.5 font-semibold">Kelompok</th>
                  <th className="px-3 py-2.5 font-semibold">Uraian Pos</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Jumlah (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                <tr>
                  <td className="px-3 py-2.5 font-semibold text-emerald-700">Pendapatan</td>
                  <td className="px-3 py-2.5 text-[#141517]">
                    Total Penjualan ({report.sales.length} nota)
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#141517] tabular-nums">
                    {formatRupiah(report.totalSales)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-semibold text-zinc-600">HPP</td>
                  <td className="px-3 py-2.5 text-zinc-700">
                    Harga Pokok Penjualan Barang
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-zinc-700 tabular-nums">
                    -{formatRupiah(report.totalCOGS)}
                  </td>
                </tr>
                <tr className="bg-zinc-50 font-bold text-[#141517]">
                  <td className="px-3 py-2.5">Subtotal</td>
                  <td className="px-3 py-2.5">Laba Kotor (Gross Profit)</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {formatRupiah(report.grossProfit)}
                  </td>
                </tr>

                {report.expenseByCat.length === 0 ? (
                  <tr>
                    <td className="px-3 py-2.5 text-zinc-500">Biaya Ops</td>
                    <td className="px-3 py-2.5 text-zinc-400">
                      Tidak ada biaya operasional pada periode ini
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-zinc-400 tabular-nums">
                      Rp 0
                    </td>
                  </tr>
                ) : (
                  report.expenseByCat.map(([cat, amt]) => (
                    <tr key={cat}>
                      <td className="px-3 py-2 text-zinc-500">Biaya Ops</td>
                      <td className="px-3 py-2 text-zinc-700">{cat}</td>
                      <td className="px-3 py-2 text-right font-mono text-red-600 tabular-nums">
                        -{formatRupiah(amt)}
                      </td>
                    </tr>
                  ))
                )}

                <tr className="bg-zinc-50 font-semibold">
                  <td className="px-3 py-2.5 text-zinc-700">Subtotal</td>
                  <td className="px-3 py-2.5 text-zinc-700">
                    Total Biaya Operasional ({report.expenses.length} item)
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-red-600 tabular-nums">
                    -{formatRupiah(report.totalExpenses)}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="bg-charcoal text-sm font-bold text-white">
                  <td className="px-3 py-3">Laba Bersih</td>
                  <td className="px-3 py-3 font-normal text-xs text-zinc-300">
                    Margin bersih: {marginPct}%
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums">
                    {formatRupiah(report.netProfit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="overflow-x-auto">
            <p className="mb-2 text-xs font-bold text-[#141517]">
              Tabel Informasi Tambahan (Pembelian &amp; Utang/Piutang)
            </p>
            <table className="w-full min-w-[480px] border-collapse text-left text-xs">
              <tbody className="divide-y divide-zinc-200 border border-zinc-200">
                <tr>
                  <td className="px-3 py-2 text-zinc-600">Total Pembelian Pabrik (Periode Ini)</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold text-[#141517] tabular-nums">
                    {formatRupiah(report.totalPurchases)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-zinc-600">Sisa Piutang Pelanggan (Aktif)</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatRupiah(
                      data.debts
                        .filter((d) => d.type === 'piutang')
                        .reduce((s, d) => s + Math.max(0, d.totalAmount - d.paidAmount), 0)
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-zinc-600">Sisa Utang ke Supplier (Aktif)</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold text-red-600 tabular-nums">
                    {formatRupiah(
                      data.debts
                        .filter((d) => d.type === 'utang')
                        .reduce((s, d) => s + Math.max(0, d.totalAmount - d.paidAmount), 0)
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (reportType === 'stok') {
      return (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-zinc-300 bg-zinc-50 text-zinc-600">
                <th className="px-2.5 py-2.5 font-semibold">SKU</th>
                <th className="px-2.5 py-2.5 font-semibold">Nama Barang</th>
                <th className="px-2.5 py-2.5 font-semibold">Kategori</th>
                <th className="px-2.5 py-2.5 font-semibold">Satuan</th>
                <th className="px-2.5 py-2.5 text-right font-semibold">Stok</th>
                <th className="px-2.5 py-2.5 text-right font-semibold">Min</th>
                <th className="px-2.5 py-2.5 text-right font-semibold">Harga Modal</th>
                <th className="px-2.5 py-2.5 text-right font-semibold">Harga Jual</th>
                <th className="px-2.5 py-2.5 text-right font-semibold">Nilai Modal</th>
                <th className="px-2.5 py-2.5 text-center font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.products.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-zinc-400">
                    Data stok barang kosong.
                  </td>
                </tr>
              ) : (
                data.products.map((p) => {
                  const status =
                    p.stock === 0 ? 'Habis' : p.stock <= p.minStock ? 'Menipis' : 'Aman';
                  return (
                    <tr key={p.id} className="hover:bg-zinc-50/70">
                      <td className="px-2.5 py-2 font-mono font-medium">{p.sku}</td>
                      <td className="px-2.5 py-2 font-semibold text-[#141517]">{p.name}</td>
                      <td className="px-2.5 py-2 text-zinc-600">{p.category}</td>
                      <td className="px-2.5 py-2 text-zinc-600">{p.unit}</td>
                      <td className="px-2.5 py-2 text-right font-mono font-bold tabular-nums">
                        {formatNumber(p.stock)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono text-zinc-500 tabular-nums">
                        {formatNumber(p.minStock)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                        {formatRupiah(p.costPrice)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                        {formatRupiah(p.sellPrice)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono font-semibold tabular-nums">
                        {formatRupiah(p.stock * p.costPrice)}
                      </td>
                      <td
                        className={`px-2.5 py-2 text-center font-semibold ${
                          status === 'Habis'
                            ? 'text-red-600'
                            : status === 'Menipis'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {status}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-charcoal bg-zinc-100 font-bold text-[#141517]">
                <td colSpan={4} className="px-2.5 py-2.5">
                  TOTAL ({data.products.length} Jenis Barang)
                </td>
                <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                  {formatNumber(report.stockTotals.qty)}
                </td>
                <td colSpan={3} />
                <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                  {formatRupiah(report.stockTotals.costValue)}
                </td>
                <td className="px-2.5 py-2.5 text-center font-mono text-[10px] font-medium text-zinc-600">
                  Jual: {formatRupiah(report.stockTotals.sellValue)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      );
    }

    // Default sales table (hari_ini / bulanan / rentang)
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[740px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-y border-zinc-300 bg-zinc-50 text-zinc-600">
              <th className="px-3 py-2.5 font-semibold">No. Nota</th>
              <th className="px-3 py-2.5 font-semibold">Tanggal</th>
              <th className="px-3 py-2.5 font-semibold">Pelanggan</th>
              <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
              <th className="px-3 py-2.5 font-semibold">Metode</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 text-right font-semibold">Diskon</th>
              <th className="px-3 py-2.5 text-right font-semibold">Total</th>
              <th className="px-3 py-2.5 text-right font-semibold">Laba Kotor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {report.sales.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-zinc-400">
                  Tidak ada transaksi penjualan pada periode ini.
                </td>
              </tr>
            ) : (
              report.sales.map((s) => {
                const qty = s.items.reduce((sum, i) => sum + i.qty, 0);
                const profit = s.total - getSaleCOGS(s);
                return (
                  <tr key={s.id} className="hover:bg-zinc-50/70">
                    <td className="px-3 py-2 font-mono font-semibold text-[#141517]">
                      {s.invoiceNo}
                    </td>
                    <td className="px-3 py-2">{formatDate(s.date)}</td>
                    <td className="px-3 py-2 font-medium text-[#141517]">
                      {s.customerName}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatNumber(qty)}
                    </td>
                    <td className="px-3 py-2 text-zinc-600">{s.paymentMethod}</td>
                    <td
                      className={`px-3 py-2 font-semibold ${
                        s.status === 'Lunas' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {s.status}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-zinc-600 tabular-nums">
                      {formatRupiah(s.discount)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-[#141517] tabular-nums">
                      {formatRupiah(s.total)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-700 tabular-nums">
                      {formatRupiah(profit)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-charcoal bg-zinc-100 font-bold text-[#141517]">
              <td colSpan={3} className="px-3 py-2.5">
                TOTAL ({report.sales.length} Nota)
              </td>
              <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                {formatNumber(
                  report.sales.reduce(
                    (sum, s) => sum + s.items.reduce((a, i) => a + i.qty, 0),
                    0
                  )
                )}
              </td>
              <td colSpan={2} />
              <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                {formatRupiah(report.totalDiscount)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                {formatRupiah(report.totalSales)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-emerald-700 tabular-nums">
                {formatRupiah(report.grossProfit)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  const renderPaperSheet = (isModal = false) => (
    <article
      className={`print-area rounded-2xl border border-zinc-200 bg-white ${
        isModal ? 'mx-auto max-w-5xl p-6 sm:p-10 shadow-xl' : 'p-5 sm:p-7'
      }`}
    >
      {/* Letterhead */}
      <header className="flex flex-col justify-between gap-4 border-b-2 border-charcoal pb-5 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ember text-white">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#141517]">
              {data.profile.businessName}
            </h2>
            <p className="text-xs text-zinc-600">{data.profile.address}</p>
            <p className="text-xs text-zinc-500">
              Telp: {data.profile.phone} · {data.profile.email}
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs font-bold uppercase tracking-wider text-ember">
            {report.title}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#141517]">
            {report.periodLabel}
          </p>
          <p className="text-[11px] text-zinc-500">
            Pemilik: {data.profile.ownerName}
          </p>
        </div>
      </header>

      <div className="mt-5">{renderReportTable()}</div>

      <footer className="mt-8 flex items-end justify-between border-t border-zinc-200 pt-5 text-xs text-zinc-500">
        <p>Dicetak dari sistem pembukuan {data.profile.businessName}</p>
        <div className="text-center">
          <p className="mb-10">Mengetahui,</p>
          <p className="font-bold text-[#141517] underline">{data.profile.ownerName}</p>
          <p>Pemilik Usaha</p>
        </div>
      </footer>
    </article>
  );

  return (
    <div className="space-y-5">
      {/* Header & actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#141517]">Laporan PDF</h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Semua laporan tampil dalam bentuk tabel dan dilengkapi menu Preview siap cetak
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#141517] hover:bg-zinc-50 whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5 text-ember" />
            Preview Laporan
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-white hover:bg-ember-dark whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Report Type Tabs + Period Controls */}
      <div className="no-print flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {REPORT_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setReportType(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                reportType === t.id
                  ? 'bg-charcoal text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-[#141517]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Dynamic period picker */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {reportType === 'bulanan' && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-medium text-[#141517] outline-none focus:border-ember"
            />
          )}

          {reportType === 'tahunan' && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-medium text-[#141517] outline-none focus:border-ember"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Tahun {y}
                </option>
              ))}
            </select>
          )}

          {(reportType === 'rentang' || reportType === 'laba_rugi') && (
            <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent outline-none text-[#141517]"
              />
              <span className="text-zinc-400">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent outline-none text-[#141517]"
              />
            </div>
          )}

          {reportType === 'hari_ini' && (
            <span className="text-xs font-medium text-zinc-500">
              Tanggal: {formatDate(today)}
            </span>
          )}

          {reportType === 'stok' && (
            <span className="text-xs font-medium text-zinc-500">
              Total {data.products.length} SKU
            </span>
          )}
        </div>
      </div>

      {/* Inline table report sheet (also printed when modal is closed) */}
      <div className={previewOpen ? 'no-print' : ''}>{renderPaperSheet(false)}</div>

      {/* Fullscreen Preview Laporan Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 p-4 backdrop-blur-[1px] sm:p-8">
          <div className="no-print mx-auto mb-4 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-xl bg-charcoal px-4 py-3 text-white shadow-lg">
            <div>
              <p className="text-sm font-bold">Preview — {report.title}</p>
              <p className="text-[11px] text-zinc-300">{report.periodLabel}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ember px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-ember-dark"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak / Simpan PDF
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
                aria-label="Tutup preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {renderPaperSheet(true)}
        </div>
      )}
    </div>
  );
}
