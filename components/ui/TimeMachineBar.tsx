'use client';

import { ChevronLeft, ChevronRight, Clock, Eye, EyeOff } from 'lucide-react';
import { formatTanggalIndonesia } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface TimeMachineBarProps {
  tanggalList: string[];
  index: number;
  onChangeIndex: (idx: number) => void;
  tampilkanAktual: boolean;
  onToggleAktual: () => void;
}

export function TimeMachineBar({
  tanggalList,
  index,
  onChangeIndex,
  tampilkanAktual,
  onToggleAktual,
}: TimeMachineBarProps) {
  const tanggalAktif = tanggalList[index] ?? tanggalList[tanggalList.length - 1] ?? '';
  const isHistoris = index < tanggalList.length - 1;

  return (
    <div className="island-panel pointer-events-auto w-full max-w-sm space-y-2 p-3 sm:w-80">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#285943]">
          <Clock className="h-3.5 w-3.5 text-[#42B883]" aria-hidden="true" />
          <span>Mesin Waktu</span>
          <StatusBadge status="AKTUAL" />
        </div>
        <span className="text-[11px] font-bold text-[#527C63]">
          {formatTanggalIndonesia(tanggalAktif)}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Mundur satu tanggal"
          disabled={index <= 0}
          onClick={() => onChangeIndex(Math.max(0, index - 1))}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#CFE6C2] bg-[#F7FBEA] text-[#285943] hover:bg-[#DDF2D7] disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <input
          type="range"
          min={0}
          max={Math.max(0, tanggalList.length - 1)}
          step={1}
          value={index}
          aria-label="Geser tanggal Mesin Waktu"
          onChange={(e) => onChangeIndex(Number(e.target.value))}
          className="h-2 w-full cursor-pointer accent-[#42B883]"
        />

        <button
          type="button"
          aria-label="Maju satu tanggal"
          disabled={index >= tanggalList.length - 1}
          onClick={() => onChangeIndex(Math.min(tanggalList.length - 1, index + 1))}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#CFE6C2] bg-[#F7FBEA] text-[#285943] hover:bg-[#DDF2D7] disabled:opacity-40"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {isHistoris && (
        <button
          type="button"
          onClick={onToggleAktual}
          className={`flex w-full items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
            tampilkanAktual
              ? 'border-[#FF8A65] bg-[#FFE5DC] text-[#9F3518]'
              : 'border-[#CFE6C2] bg-[#F7FBEA] text-[#285943] hover:bg-[#DDF2D7]'
          }`}
        >
          {tampilkanAktual ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sembunyikan Kejadian Sebenarnya</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tampilkan yang Sebenarnya Terjadi</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
