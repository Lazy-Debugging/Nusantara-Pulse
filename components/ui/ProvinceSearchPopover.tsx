'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import type { RingkasanProvinsi } from '@/lib/types';
import { formatPersen, formatRupiah } from '@/lib/format';
import { RiskBadge } from '@/components/ui/RiskBadge';

interface ProvinceSearchPopoverProps {
  provinces: RingkasanProvinsi[];
  selectedId: string | null;
  onSelectProvince: (provinsiId: string) => void;
  onClose: () => void;
}

export function ProvinceSearchPopover({
  provinces,
  selectedId,
  onSelectProvince,
  onClose,
}: ProvinceSearchPopoverProps) {
  const [query, setQuery] = useState<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return provinces;
    return provinces.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        p.provinsiId.toLowerCase().includes(q) ||
        (q === 'diy' && p.provinsiId === '34') ||
        (q === 'jakarta' && p.provinsiId === '31'),
    );
  }, [provinces, query]);

  return (
    <div className="island-panel pointer-events-auto w-full max-w-xs space-y-2 p-3 text-xs sm:w-72">
      <div className="flex items-center justify-between font-extrabold text-[#285943]">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#42B883]" aria-hidden="true" />
          <span>Cari &amp; Lompat ke Provinsi (38)</span>
        </span>
        <button
          type="button"
          aria-label="Tutup pencarian provinsi"
          onClick={onClose}
          className="text-[#527C63] hover:text-[#285943]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#527C63]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ketik Jakarta, DIY, Bali, 31..."
          aria-label="Cari provinsi Indonesia"
          className="w-full rounded-xl border border-[#CFE6C2] bg-[#F7FBEA] py-1.5 pl-8 pr-7 text-xs font-semibold text-[#285943] placeholder:text-[#527C63]/70 focus:border-[#42B883] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Hapus pencarian provinsi"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[#527C63] hover:text-[#285943]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <ul role="listbox" className="max-h-60 space-y-1 overflow-y-auto pr-0.5">
        {filtered.length === 0 ? (
          <li className="py-3 text-center text-xs text-[#527C63]">
            Provinsi tidak ditemukan
          </li>
        ) : (
          filtered.map((prov) => {
            const aktif = prov.provinsiId === selectedId;
            return (
              <li key={prov.provinsiId} role="option" aria-selected={aktif}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectProvince(prov.provinsiId);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    aktif
                      ? 'bg-[#DDF2D7] text-[#285943]'
                      : 'hover:bg-[#F7FBEA] text-[#285943]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-extrabold">{prov.nama}</div>
                    <div className="font-mono text-[10px] font-semibold text-[#527C63]">
                      {prov.harga !== null
                        ? `${formatRupiah(prov.harga)} (${formatPersen(prov.selisihMedian30h)})`
                        : 'Data tidak tersedia'}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <RiskBadge risiko={prov.risiko} />
                  </div>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}
