'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ClipboardCheck, Compass, Map as MapIcon } from 'lucide-react';

const MENU_ITEMS = [
  { href: '/', label: 'Beranda', icon: Compass },
  { href: '/peta', label: 'Jelajah Peta', icon: MapIcon },
  { href: '/keputusan', label: 'Rapor Keputusan', icon: ClipboardCheck },
  { href: '/metodologi', label: 'Metodologi', icon: BookOpen },
];

export function Navbar() {
  const pathname = usePathname();
  const isStagePage = pathname === '/peta';

  return (
    <header
      className={
        isStagePage
          ? 'pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-3'
          : 'sticky top-0 z-30 px-3 pt-3 sm:px-6'
      }
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center">
        <div className="island-pill pointer-events-auto flex flex-wrap items-center justify-center gap-1 px-2.5 py-1.5 sm:gap-2 sm:px-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-extrabold tracking-tight text-[#285943] focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:text-sm"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#42B883] text-white">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span>NUSANTARA PULSE</span>
          </Link>

          <span className="hidden h-4 w-px bg-[#D5EAC9] sm:inline-block" aria-hidden="true" />

          <nav aria-label="Navigasi utama" className="flex flex-wrap items-center justify-center gap-1">
            {MENU_ITEMS.map((item) => {
              const aktif = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:text-sm ${
                    aktif
                      ? 'bg-[#42B883] text-white shadow-sm'
                      : 'text-[#527C63] hover:bg-[#DDF2D7] hover:text-[#285943]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
