import { Download, Flame, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppData } from '../types';
import { daysAgoISO, downloadFile, formatDate, formatRupiah, toCSV, todayISO } from '../utils/format';

interface LaporanViewProps {
  data: AppData;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function LaporanView({ data, onToast }: LaporanViewProps) {
  const [startDate, setStartDate] = useState(daysAgoISO(30));
  const [endDate, setEndDate] = useState(todayISO());

  const report = useMemo(() => {
    const inRange = (d: string) => (!startDate || d >= startDate) && (!endDate || d <= endDate);

    const sales = data.sales.filter((s) => inRange(s.date));
    const purchases = data.purchases.filter((p) => inRange(p.date));
    const expenses = data.expenses.filter((e) => inRange(e.date));

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalCOGS = sales.reduce(
      (sum, s) =>
        sum + s.items.reduce((isum, i) => isum + i.costPrice * i.qty, 0),
      0
    );
    const grossProfit = totalSales - totalCOGS;
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;
    const totalPurchases = purchases.reduce((sum, p) => sum + p.total, 0);

    const piutangSisa = data.debts
      .filter((d) => d.type === 'piutang')
      .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);
    const utangSisa = data.debts
      .filter((d) => d.type === 'utang')
      .reduce((sum, d) => sum + Math.max(0, d.totalAmount - d.paidAmount), 0);

    return {
      sales,
      purchases,
      expenses,
      totalSales,
      totalCOGS,
      grossProfit,
      totalExpenses,
      netProfit,
      totalPurchases,
      piutangSisa,
      utangSisa,
    };
  }, [data, startDate, endDate]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const csv = toCSV(
      ['Tipe', 'Tanggal', 'Referensi', 'Pihak / Keterangan', 'Status', 'Nominal'],
      [
        ...report.sales.map((s) => [
          'Penjualan',
          s.date,
          s.invoiceNo,
          s.customerName,
          s.status,
          s.total,
        ]),
        ...report.purchases.map((p) => [
          'Pembelian',
          p.date,
          p.poNumber,
          p.supplierName,
          p.status,
          -p.total,
        ]),
        ...report.expenses.map((e) => [
          'Biaya',
          e.date,
          e.category,
          e.title,
          e.paymentMethod,
          -e.amount,
        ]),
      ]
    );
    downloadFile(
      `laporan-raja-bara-${startDate}-sd-${endDate}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    onToast('Rekap laporan diekspor ke CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Controls (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#141517]">Laporan PDF</h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Pratinjau laporan laba rugi dan rekap transaksi siap cetak / simpan sebagai PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="outline-none text-[#141517]"
            />
            <span className="text-zinc-400">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="outline-none text-[#141517]"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ember px-4 py-2 text-xs font-semibold text-white hover:bg-ember-dark"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <article className="print-area mx-auto max-w-4xl rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10 shadow-xs">
        {/* Letterhead */}
        <header className="flex flex-col justify-between gap-4 border-b-2 border-charcoal pb-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ember text-white">
              <Flame className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#141517]">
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
              Laporan Pembukuan
            </p>
            <p className="mt-1 text-xs font-medium text-zinc-700">
              Periode: {formatDate(startDate)} – {formatDate(endDate)}
            </p>
            <p className="text-[11px] text-zinc-500">
              Pemilik: {data.profile.ownerName}
            </p>
          </div>
        </header>

        {/* Ringkasan Laba Rugi */}
        <section className="mt-6">
          <h3 className="text-sm font-bold text-[#141517]">Ringkasan Laba Rugi</h3>
          <div className="mt-3 divide-y divide-zinc-200 rounded-xl border border-zinc-200 text-sm">
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-zinc-600">
                Total Penjualan ({report.sales.length} nota)
              </span>
              <span className="font-mono font-semibold text-[#141517] tabular-nums">
                {formatRupiah(report.totalSales)}
              </span>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-zinc-600">Harga Pokok Penjualan (HPP)</span>
              <span className="font-mono text-zinc-700 tabular-nums">
                -{formatRupiah(report.totalCOGS)}
              </span>
            </div>
            <div className="flex justify-between bg-zinc-50 px-4 py-2.5 font-semibold">
              <span className="text-[#141517]">Laba Kotor</span>
              <span className="font-mono text-[#141517] tabular-nums">
                {formatRupiah(report.grossProfit)}
              </span>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-zinc-600">
                Biaya Operasional ({report.expenses.length} item)
              </span>
              <span className="font-mono text-red-600 tabular-nums">
                -{formatRupiah(report.totalExpenses)}
              </span>
            </div>
            <div className="flex justify-between bg-charcoal px-4 py-3 text-white font-bold">
              <span>Laba Bersih</span>
              <span className="font-mono text-base tabular-nums">
                {formatRupiah(report.netProfit)}
              </span>
            </div>
          </div>
        </section>

        {/* Posisi Kas & Utang Piutang */}
        <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 p-3.5">
            <p className="text-[11px] text-zinc-500">Pembelian Pabrik Periode Ini</p>
            <p className="mt-1 font-mono text-base font-bold text-[#141517] tabular-nums">
              {formatRupiah(report.totalPurchases)}
            </p>
          </div>
          <div className="rounded-lg border border-zinc-200 p-3.5">
            <p className="text-[11px] text-zinc-500">Sisa Piutang Pelanggan</p>
            <p className="mt-1 font-mono text-base font-bold text-emerald-700 tabular-nums">
              {formatRupiah(report.piutangSisa)}
            </p>
          </div>
          <div className="rounded-lg border border-zinc-200 p-3.5">
            <p className="text-[11px] text-zinc-500">Sisa Utang ke Supplier</p>
            <p className="mt-1 font-mono text-base font-bold text-red-600 tabular-nums">
              {formatRupiah(report.utangSisa)}
            </p>
          </div>
        </section>

        {/* Detail Penjualan */}
        <section className="mt-7">
          <h3 className="text-sm font-bold text-[#141517]">Rincian Penjualan</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-y border-zinc-200 bg-zinc-50 text-zinc-600">
                <tr>
                  <th className="py-2 pr-3 pl-2">No. Nota</th>
                  <th className="px-3 py-2">Tanggal</th>
                  <th className="px-3 py-2">Pelanggan</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="py-2 pl-3 pr-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {report.sales.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-zinc-400">
                      Tidak ada penjualan pada periode ini
                    </td>
                  </tr>
                ) : (
                  report.sales.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 pr-3 pl-2 font-mono font-medium">
                        {s.invoiceNo}
                      </td>
                      <td className="px-3 py-2">{formatDate(s.date)}</td>
                      <td className="px-3 py-2">{s.customerName}</td>
                      <td className="px-3 py-2">{s.status}</td>
                      <td className="py-2 pl-3 pr-2 text-right font-mono tabular-nums">
                        {formatRupiah(s.total)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Detail Biaya */}
        <section className="mt-7">
          <h3 className="text-sm font-bold text-[#141517]">Rincian Biaya Operasional</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-y border-zinc-200 bg-zinc-50 text-zinc-600">
                <tr>
                  <th className="py-2 pr-3 pl-2">Tanggal</th>
                  <th className="px-3 py-2">Kategori</th>
                  <th className="px-3 py-2">Keterangan</th>
                  <th className="py-2 pl-3 pr-2 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {report.expenses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-zinc-400">
                      Tidak ada biaya operasional pada periode ini
                    </td>
                  </tr>
                ) : (
                  report.expenses.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2 pr-3 pl-2">{formatDate(e.date)}</td>
                      <td className="px-3 py-2">{e.category}</td>
                      <td className="px-3 py-2">{e.title}</td>
                      <td className="py-2 pl-3 pr-2 text-right font-mono tabular-nums">
                        {formatRupiah(e.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Signature footer */}
        <footer className="mt-10 flex items-end justify-between border-t border-zinc-200 pt-6 text-xs text-zinc-500">
          <p>Dicetak dari sistem pembukuan {data.profile.businessName}</p>
          <div className="text-center">
            <p className="mb-10">Mengetahui,</p>
            <p className="font-bold text-[#141517] underline">{data.profile.ownerName}</p>
            <p>Pemilik Usaha</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
