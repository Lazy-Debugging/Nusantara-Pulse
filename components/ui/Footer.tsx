'use client';

import { usePathname } from 'next/navigation';

export function Footer() {
  const pathname = usePathname();
  if (pathname === '/peta') {
    return null;
  }

  return (
    <footer className="relative z-20 border-t border-[#D5EAC9] bg-[#EFF7DF] px-4 pb-24 pt-3 text-xs text-[#527C63] md:pb-3 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <p>
          NUSANTARA PULSE — Karya mahasiswa untuk TECHCOMFEST 2027,{' '}
          <strong className="font-bold text-[#285943]">bukan situs resmi pemerintah</strong>.
        </p>
        <p className="text-[11px] font-semibold text-[#527C63]">
          Harga: PIHPS Bank Indonesia (AKTUAL per 11 Des 2026) · Catatan keputusan: CONTOH
        </p>
      </div>
    </footer>
  );
}
