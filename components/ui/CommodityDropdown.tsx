'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Package, Search, X } from 'lucide-react';
import type { Komoditas } from '@/lib/types';
import { LABEL_KOMODITAS } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

export interface CommodityOption {
  kode: Komoditas;
  label: string;
  kategori: string;
}

const DAFTAR_KOMODITAS: CommodityOption[] = [
  { kode: 'beras', label: LABEL_KOMODITAS.beras, kategori: 'Pangan Pokok' },
  { kode: 'cabai_merah', label: LABEL_KOMODITAS.cabai_merah, kategori: 'Hortikultura' },
  { kode: 'cabai_rawit', label: LABEL_KOMODITAS.cabai_rawit, kategori: 'Hortikultura' },
  { kode: 'bawang_merah', label: LABEL_KOMODITAS.bawang_merah, kategori: 'Hortikultura' },
  { kode: 'bawang_putih', label: LABEL_KOMODITAS.bawang_putih, kategori: 'Hortikultura' },
  { kode: 'daging_ayam', label: LABEL_KOMODITAS.daging_ayam, kategori: 'Protein Hewani' },
  { kode: 'daging_sapi', label: LABEL_KOMODITAS.daging_sapi, kategori: 'Protein Hewani' },
  { kode: 'telur_ayam', label: LABEL_KOMODITAS.telur_ayam, kategori: 'Protein Hewani' },
  { kode: 'minyak_goreng', label: LABEL_KOMODITAS.minyak_goreng, kategori: 'Minyak & Gula' },
  { kode: 'gula_pasir', label: LABEL_KOMODITAS.gula_pasir, kategori: 'Minyak & Gula' },
];

interface CommodityDropdownProps {
  value: Komoditas;
  onChange: (komoditas: Komoditas) => void;
  siagaCount?: number;
  showContohBadge?: boolean;
}

export function CommodityDropdown({
  value,
  onChange,
  siagaCount,
  showContohBadge = false,
}: CommodityDropdownProps) {
  const [open, setOpen] = useState<boolean>(false);
  const [query, setQuery] = useState<string>('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DAFTAR_KOMODITAS;
    return DAFTAR_KOMODITAS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q) ||
        item.kode.toLowerCase().includes(q),
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();

    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const activeOption =
    DAFTAR_KOMODITAS.find((item) => item.kode === value) ?? DAFTAR_KOMODITAS[0]!;

  return (
    <div ref={containerRef} className="pointer-events-auto relative max-w-full">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="island-pill inline-flex max-w-full items-center gap-1.5 px-2.5 py-1.5 text-xs font-extrabold text-[#285943] hover:border-[#42B883] focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:gap-2 sm:px-3.5 sm:py-2"
      >
        <Package className="h-3.5 w-3.5 shrink-0 text-[#42B883]" aria-hidden="true" />
        <span className="truncate">{activeOption.label}</span>
        {siagaCount !== undefined && (
          <>
            <span className="h-3.5 w-px shrink-0 bg-[#D5EAC9]" aria-hidden="true" />
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-extrabold text-[#9F3518]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#FF8A65]" aria-hidden="true" />
              <span>{siagaCount}</span>
              <span className="hidden sm:inline">Siaga</span>
            </span>
          </>
        )}
        {showContohBadge && (
          <span className="hidden sm:inline-flex">
            <StatusBadge status="CONTOH" />
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#527C63] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="island-panel absolute left-0 top-full z-40 mt-2 w-[min(17rem,calc(100vw-1.5rem))] p-2.5">
          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#527C63]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari komoditas..."
              aria-label="Cari komoditas"
              className="w-full rounded-xl border border-[#CFE6C2] bg-[#F7FBEA] py-1.5 pl-8 pr-7 text-xs font-semibold text-[#285943] placeholder:text-[#527C63]/70 focus:border-[#42B883] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#527C63] hover:text-[#285943]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <ul role="listbox" className="max-h-52 space-y-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <li className="px-2.5 py-2 text-center text-xs text-[#527C63]">
                Komoditas tidak ditemukan
              </li>
            ) : (
              filtered.map((item) => {
                const aktif = item.kode === value;
                return (
                  <li key={item.kode} role="option" aria-selected={aktif}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(item.kode);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                        aktif
                          ? 'bg-[#DDF2D7] font-extrabold text-[#285943]'
                          : 'font-semibold text-[#285943] hover:bg-[#F7FBEA]'
                      }`}
                    >
                      <div>
                        <div>{item.label}</div>
                        <div className="text-[10px] font-medium text-[#527C63]">
                          {item.kategori}
                        </div>
                      </div>
                      {aktif && <Check className="h-3.5 w-3.5 text-[#42B883]" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
