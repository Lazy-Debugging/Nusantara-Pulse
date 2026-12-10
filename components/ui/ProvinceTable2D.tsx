'use client';

import type { RingkasanProvinsi } from '@/lib/types';
import { formatPersen, formatRupiah, formatTanggalIndonesia } from '@/lib/format';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface ProvinceTable2DProps {
  data: RingkasanProvinsi[];
  selectedId: string | null;
  onSelect: (provinsiId: string) => void;
}

export function ProvinceTable2D({
  data,
  selectedId,
  onSelect,
}: ProvinceTable2DProps) {
  return (
    <div className="island-card overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b-2 border-[#D5EAC9] bg-[#F7FBEA] text-xs font-extrabold uppercase tracking-wide text-[#527C63]">
            <th className="px-4 py-3">Kode</th>
            <th className="px-4 py-3">Provinsi</th>
            <th className="px-4 py-3">Harga</th>
            <th className="px-4 py-3">Perubahan 7 Hari</th>
            <th className="px-4 py-3">Selisih Median 30H</th>
            <th className="px-4 py-3">Risiko</th>
            <th className="px-4 py-3">Tanggal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E7F3DF]">
          {data.map((row) => {
            const aktif = row.provinsiId === selectedId;
            return (
              <tr
                key={row.provinsiId}
                onClick={() => onSelect(row.provinsiId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(row.provinsiId);
                  }
                }}
                tabIndex={0}
                aria-selected={aktif}
                className={`cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#42B883] ${
                  aktif ? 'bg-[#DDF2D7]/70' : 'hover:bg-[#F7FBEA]'
                }`}
              >
                <td className="px-4 py-3 font-mono text-xs text-[#527C63]">{row.provinsiId}</td>
                <td className="px-4 py-3 font-bold text-[#285943]">{row.nama}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#285943]">
                      {formatRupiah(row.harga)}
                    </span>
                    <StatusBadge status="CONTOH" />
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-[#285943]">{formatPersen(row.perubahan7h)}</td>
                <td className="px-4 py-3 font-mono text-[#285943]">
                  {formatPersen(row.selisihMedian30h)}
                </td>
                <td className="px-4 py-3">
                  <RiskBadge risiko={row.risiko} />
                </td>
                <td className="px-4 py-3 text-xs text-[#527C63]">
                  {formatTanggalIndonesia(row.tanggal)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
