/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Menu, ShoppingCart } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { BackupView } from './components/BackupView';
import { BerandaView } from './components/BerandaView';
import { BiayaView } from './components/BiayaView';
import { KasirView } from './components/KasirView';
import { LaporanView } from './components/LaporanView';
import {
  ConfirmModal,
  LogoutScreen,
  ProfileModal,
  ReceiptModal,
} from './components/Modals';
import { PembelianView } from './components/PembelianView';
import { Sidebar } from './components/Sidebar';
import { StokView } from './components/StokView';
import { ThemePicker } from './components/ThemePicker';
import { ToastContainer } from './components/Toast';
import { UtangPiutangView } from './components/UtangPiutangView';
import { useAppStore } from './hooks/useAppStore';
import { NavPage, Sale, ToastMessage } from './types';
import { downloadFile, generateId, todayISO } from './utils/format';
import { DEFAULT_THEME_ID, getThemePreset, ThemeId } from './utils/themes';

const PAGE_TITLES: Record<NavPage, string> = {
  beranda: 'Beranda',
  kasir: 'Kasir Penjualan',
  stok: 'Data Stok',
  pembelian: 'Pembelian Pabrik',
  utang: 'Utang & Piutang',
  biaya: 'Biaya Operasional',
  laporan: 'Laporan PDF',
  backup: 'Backup & Restore',
};

export default function App() {
  const store = useAppStore();
  const [activePage, setActivePage] = useState<NavPage>('beranda');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [clearTxOpen, setClearTxOpen] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const activeTheme: ThemeId = store.data.profile.themeId ?? DEFAULT_THEME_ID;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
  }, [activeTheme]);

  const pushToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = generateId('tst');
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleSelectTheme = useCallback(
    (themeId: ThemeId) => {
      store.updateProfile({ ...store.data.profile, themeId });
      const preset = getThemePreset(themeId);
      pushToast(`Template warna diubah ke ${preset.name}.`, 'success');
    },
    [store, pushToast]
  );

  const handleQuickBackup = useCallback(() => {
    const filename = `backup-raja-bara-${todayISO()}.json`;
    const json = JSON.stringify(store.data, null, 2);
    downloadFile(filename, json, 'application/json');
    pushToast(`File cadangan ${filename} berhasil diunduh.`, 'success');
  }, [store.data, pushToast]);

  if (loggedOut) {
    return (
      <LogoutScreen
        profile={store.data.profile}
        onUnlock={() => {
          setLoggedOut(false);
          pushToast('Selamat datang kembali!', 'success');
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-canvas text-[#141517] transition-colors duration-200">
      {/* Left Navigation Drawer / Sidebar matching selected theme */}
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        profile={store.data.profile}
        unpaidDebtCount={store.unpaidDebtCount}
        onOpenProfile={() => setProfileOpen(true)}
        onQuickBackup={handleQuickBackup}
        onOpenReset={() => setResetOpen(true)}
        onLogout={() => setLoggedOut(true)}
      />

      {/* Right Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean One-Row Top Bar with ThemePicker and "Buka Kasir" button */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-header-line bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-[#141517] transition-colors hover:bg-zinc-50 lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#141517] sm:text-base">
                {PAGE_TITLES[activePage]}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemePicker activeTheme={activeTheme} onSelect={handleSelectTheme} />
            <button
              type="button"
              onClick={() => setActivePage('kasir')}
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-xl bg-charcoal px-4 text-xs font-semibold text-white transition-colors hover:bg-charcoal-soft whitespace-nowrap sm:text-sm"
            >
              <ShoppingCart className="h-4 w-4" />
              Buka Kasir
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6">
          {activePage === 'beranda' && (
            <BerandaView
              data={store.data}
              onNavigate={setActivePage}
              onOpenProfile={() => setProfileOpen(true)}
              onViewReceipt={(sale) => setReceiptSale(sale)}
            />
          )}

          {activePage === 'kasir' && (
            <KasirView
              products={store.data.products}
              sales={store.data.sales}
              onCreateSale={store.createSale}
              onViewReceipt={(sale) => setReceiptSale(sale)}
              onToast={pushToast}
            />
          )}

          {activePage === 'stok' && (
            <StokView
              products={store.data.products}
              onSaveProduct={store.saveProduct}
              onDeleteProduct={store.deleteProduct}
              onAdjustStock={store.adjustStock}
              onToast={pushToast}
            />
          )}

          {activePage === 'pembelian' && (
            <PembelianView
              products={store.data.products}
              purchases={store.data.purchases}
              onCreatePurchase={store.createPurchase}
              onDeletePurchase={store.deletePurchase}
              onToast={pushToast}
            />
          )}

          {activePage === 'utang' && (
            <UtangPiutangView
              debts={store.data.debts}
              onAddDebt={store.addDebtRecord}
              onAddPayment={store.addDebtPayment}
              onDeleteDebt={store.deleteDebt}
              onToast={pushToast}
            />
          )}

          {activePage === 'biaya' && (
            <BiayaView
              expenses={store.data.expenses}
              onSaveExpense={store.saveExpense}
              onDeleteExpense={store.deleteExpense}
              onToast={pushToast}
            />
          )}

          {activePage === 'laporan' && (
            <LaporanView data={store.data} onToast={pushToast} />
          )}

          {activePage === 'backup' && (
            <BackupView
              data={store.data}
              onQuickBackup={handleQuickBackup}
              onRestore={store.restoreData}
              onOpenReset={() => setResetOpen(true)}
              onClearTransactions={() => setClearTxOpen(true)}
              onLoadSample={() => {
                store.loadSampleData();
                pushToast('Data contoh berhasil dimuat ulang.', 'success');
              }}
              onToast={pushToast}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <ProfileModal
        open={profileOpen}
        profile={store.data.profile}
        onClose={() => setProfileOpen(false)}
        onSave={(profile) => {
          store.updateProfile(profile);
          pushToast('Profil usaha & pemilik berhasil diperbarui.', 'success');
        }}
      />

      <ReceiptModal
        sale={receiptSale}
        profile={store.data.profile}
        onClose={() => setReceiptSale(null)}
        onDeleteSale={(id) => {
          store.deleteSale(id);
          pushToast('Nota dihapus & stok barang dikembalikan.', 'info');
        }}
        onToast={pushToast}
      />

      <ConfirmModal
        open={resetOpen}
        title="Hapus Semua Data?"
        description="Seluruh data barang/stok, nota penjualan, pembelian pabrik, utang/piutang, dan biaya operasional akan dihapus permanen menjadi kosong. Unduh backup JSON terlebih dahulu jika data masih diperlukan."
        confirmLabel="Ya, Hapus Semua"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          store.resetAllData();
          setResetOpen(false);
          setActivePage('beranda');
          pushToast('Semua data berhasil dihapus.', 'info');
        }}
      />

      <ConfirmModal
        open={clearTxOpen}
        title="Hapus Semua Transaksi?"
        description="Semua nota penjualan, pembelian PO, utang/piutang, dan biaya operasional akan dikosongkan. Data barang dan stok tetap tersimpan."
        confirmLabel="Ya, Kosongkan Transaksi"
        onCancel={() => setClearTxOpen(false)}
        onConfirm={() => {
          store.clearTransactionsOnly();
          setClearTxOpen(false);
          pushToast('Riwayat transaksi berhasil dikosongkan.', 'info');
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
