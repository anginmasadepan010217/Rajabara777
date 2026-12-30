import { Check, Palette } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { THEME_PRESETS, ThemeId } from '../utils/themes';

interface ThemePickerProps {
  activeTheme: ThemeId;
  onSelect: (id: ThemeId) => void;
}

export function ThemePicker({ activeTheme, onSelect }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const current = THEME_PRESETS.find((t) => t.id === activeTheme) ?? THEME_PRESETS[0];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 whitespace-nowrap"
        aria-expanded={open}
        aria-label="Pilih template warna"
      >
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10"
          style={{ backgroundColor: current.accent }}
        />
        <Palette className="h-3.5 w-3.5 text-zinc-500 sm:hidden" />
        <span className="hidden sm:inline">Tema</span>
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-64 rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl">
          <div className="px-2.5 py-2">
            <p className="text-xs font-bold text-[#141517]">Template Warna</p>
            <p className="text-[11px] text-zinc-500">Pilih warna tampilan aplikasi</p>
          </div>
          <div className="mt-1 space-y-1">
            {THEME_PRESETS.map((preset) => {
              const isSelected = preset.id === activeTheme;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onSelect(preset.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    isSelected ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                  }`}
                >
                  <div className="flex shrink-0 -space-x-1.5">
                    <span
                      className="h-5 w-5 rounded-full border-2 border-white shadow-xs"
                      style={{ backgroundColor: preset.sidebar }}
                    />
                    <span
                      className="h-5 w-5 rounded-full border-2 border-white shadow-xs"
                      style={{ backgroundColor: preset.accent }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#141517]">
                      {preset.name}
                    </p>
                    <p className="truncate text-[10px] text-zinc-500">
                      {preset.description}
                    </p>
                  </div>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-ember" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
