import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Moon, Palette, Sun, X } from 'lucide-react';
import {
  PALETTE_OPTS,
  type CorbelPalette,
  type CorbelTheme
} from '@/components/ui/corbel-sales-dashboard';

interface ThemeMenuProps {
  theme: CorbelTheme;
  palette: CorbelPalette;
  onThemeChange: (next: CorbelTheme) => void;
  onPaletteChange: (next: CorbelPalette) => void;
}

export function ThemeMenu({
  theme,
  palette,
  onThemeChange,
  onPaletteChange
}: ThemeMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const activePalette = PALETTE_OPTS.find((p) => p.id === palette) ?? PALETTE_OPTS[1];

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Themes"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Themes & Appearance"
        className="cb-btn cb-btn-sm gap-2 px-3"
      >
        <Palette className="h-4 w-4 text-[var(--cb-primary-ink)]" />
        <span className="hidden sm:inline">Themes</span>
        <span
          aria-hidden="true"
          className="grid h-3 w-3 grid-cols-2 overflow-hidden rounded-full ring-1 ring-black/15"
        >
          {activePalette.sw.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Theme options"
          className="cb-float absolute right-0 z-50 mt-2 w-72 rounded-[20px] p-4 shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[var(--cb-primary-ink)]" />
              <span className="text-xs font-bold tracking-wider uppercase">
                Themes &amp; Mode
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close themes menu"
              className="cb-btn cb-btn-ghost h-7 w-7 rounded-lg p-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <p className="cb-muted mb-1.5 text-[11px] font-semibold uppercase tracking-wider">
                Appearance
              </p>
              <div className="cb-well grid grid-cols-2 gap-1 rounded-full p-1">
                <button
                  type="button"
                  onClick={() => onThemeChange('light')}
                  aria-label="Switch to light theme"
                  aria-pressed={theme === 'light'}
                  className={`flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition ${
                    theme === 'light'
                      ? 'bg-[var(--cb-surface)] text-[var(--cb-text)] shadow-sm'
                      : 'cb-muted hover:text-[var(--cb-text)]'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => onThemeChange('dark')}
                  aria-label="Switch to dark theme"
                  aria-pressed={theme === 'dark'}
                  className={`flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition ${
                    theme === 'dark'
                      ? 'bg-[var(--cb-surface)] text-[var(--cb-text)] shadow-sm'
                      : 'cb-muted hover:text-[var(--cb-text)]'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </button>
              </div>
            </div>

            <div className="border-t border-[var(--cb-line)] pt-3">
              <p className="cb-muted mb-2 text-[11px] font-semibold uppercase tracking-wider">
                Colour Palette
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PALETTE_OPTS.map((p) => {
                  const selected = palette === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onPaletteChange(p.id)}
                      aria-label={`${p.label} palette`}
                      aria-pressed={selected}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                        selected
                          ? 'border-[var(--cb-text)] bg-[var(--cb-surface-2)] text-[var(--cb-text)] shadow-sm'
                          : 'border-[var(--cb-line)] bg-[var(--cb-surface)]/70 cb-muted hover:border-[var(--cb-line-2)] hover:text-[var(--cb-text)]'
                      }`}
                    >
                      <span className="grid h-5 w-5 shrink-0 grid-cols-2 overflow-hidden rounded-md ring-1 ring-black/10">
                        {p.sw.map((c) => (
                          <i key={c} style={{ background: c }} />
                        ))}
                      </span>
                      <span className="flex-1 truncate">{p.label}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
