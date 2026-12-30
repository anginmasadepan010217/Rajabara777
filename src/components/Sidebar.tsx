import {
  Box,
  CreditCard,
  Database,
  Download,
  Factory,
  FileText,
  Flame,
  Home,
  LogOut,
  Pencil,
  Receipt,
  Settings,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { BusinessProfile, NavPage } from '../types';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  isOpen: boolean;
  onClose: () => void;
  profile: BusinessProfile;
  unpaidDebtCount: number;
  onOpenProfile: () => void;
  onQuickBackup: () => void;
  onOpenReset: () => void;
  onLogout: () => void;
}

const MENU_ITEMS: {
  id: NavPage;
  label: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'kasir', label: 'Kasir Penjualan', icon: ShoppingCart },
  { id: 'stok', label: 'Data Stok', icon: Box },
  { id: 'pembelian', label: 'Pembelian Pabrik', icon: Factory },
  { id: 'utang', label: 'Utang & Piutang', icon: CreditCard },
  { id: 'biaya', label: 'Biaya Operasional', icon: Receipt },
  { id: 'laporan', label: 'Laporan PDF', icon: FileText },
  { id: 'backup', label: 'Backup & Restore', icon: Database },
];

export function Sidebar({
  activePage,
  onNavigate,
  isOpen,
  onClose,
  profile,
  unpaidDebtCount,
  onOpenProfile,
  onQuickBackup,
  onOpenReset,
  onLogout,
}: SidebarProps) {
  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/55 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-charcoal text-zinc-100 transition-all duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
        aria-label="Navigasi utama"
      >
        {/* Header / Brand Lockup */}
        <div className="flex items-center justify-between border-b border-charcoal-line px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ember text-white shadow-sm">
              <Flame className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold leading-tight text-white">
                {profile.businessName}
              </p>
              <button
                type="button"
                onClick={() => {
                  onOpenProfile();
                  onClose();
                }}
                className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-zinc-400 transition-colors hover:text-zinc-200"
              >
                <span className="truncate">{profile.shortLabel || profile.ownerName}</span>
                <Pencil className="h-2.5 w-2.5 shrink-0" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="sidebar-scroll flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const showCount = item.id === 'utang' && unpaidDebtCount > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[14px] transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-ember font-semibold text-white shadow-sm'
                    : 'font-medium text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-white' : 'text-zinc-300'
                  }`}
                />
                <span className="flex-1 truncate">{item.label}</span>
                {showCount && (
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      isActive ? 'text-white' : 'text-zinc-100'
                    }`}
                  >
                    {unpaidDebtCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Utility Actions */}
        <div className="border-t border-charcoal-line px-3 py-3 space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onOpenProfile();
              onClose();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium text-zinc-200 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <Settings className="h-[17px] w-[17px] shrink-0 text-zinc-400" />
            <span className="truncate">Edit Pemilik &amp; Profil</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onQuickBackup();
              onClose();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium text-emerald-400 transition-colors hover:bg-emerald-500/10"
          >
            <Download className="h-[17px] w-[17px] shrink-0" />
            <span className="truncate">Backup Data (.JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenReset();
              onClose();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium text-rose-400 transition-colors hover:bg-rose-500/10"
          >
            <Trash2 className="h-[17px] w-[17px] shrink-0" />
            <span className="truncate">Reset Data</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium text-zinc-200 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <LogOut className="h-[17px] w-[17px] shrink-0 text-zinc-400" />
            <span className="truncate">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
