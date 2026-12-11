'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ClipboardCheck, Compass, Map as MapIcon } from 'lucide-react';

const MENU_ITEMS = [
  { href: '/', label: 'Beranda', shortLabel: 'Beranda', icon: Compass },
  { href: '/peta', label: 'Jelajah Peta', shortLabel: 'Peta', icon: MapIcon },
  { href: '/keputusan', label: 'Rapor Keputusan', shortLabel: 'Rapor', icon: ClipboardCheck },
  { href: '/metodologi', label: 'Metodologi', shortLabel: 'Metode', icon: BookOpen },
];

export function Navbar() {
  const pathname = usePathname();
  const isFloatingDesktop = pathname === '/peta' || pathname === '/';

  return (
    <>
      {/* Desktop: kapsul navigasi mengambang di tengah atas */}
      <header
        className={
          isFloatingDesktop
            ? 'pointer-events-none fixed inset-x-0 top-0 z-30 hidden px-3 pt-3 md:block'
            : 'sticky top-0 z-30 hidden px-3 pt-3 md:block sm:px-6'
        }
      >
        <div className="mx-auto flex max-w-7xl items-center justify-center">
          <div className="island-pill pointer-events-auto flex items-center justify-center gap-2 px-3 py-1.5">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-full px-2.5 py-1 text-sm font-extrabold tracking-tight text-[#285943] focus:outline-none focus:ring-2 focus:ring-[#42B883]"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#42B883] text-white">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>NUSANTARA PULSE</span>
            </Link>

            <span className="h-4 w-px bg-[#D5EAC9]" aria-hidden="true" />

            <nav aria-label="Navigasi utama desktop" className="flex items-center gap-1">
              {MENU_ITEMS.map((item) => {
                const aktif = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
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

      {/* Mobile (< 768px): Bottom Navigation Bar menempel penuh di dasar layar (tidak floating, aman di iOS Safari) */}
      <nav
        aria-label="Navigasi utama mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[#D5EAC9] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_14px_rgba(40,89,67,0.08)] after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-32 after:bg-white md:hidden"
      >
        <div className="mx-auto grid w-full max-w-lg grid-cols-4 gap-1 px-2 py-1.5">
          {MENU_ITEMS.map((item) => {
            const aktif = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-extrabold transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
                  aktif
                    ? 'bg-[#42B883] text-white'
                    : 'text-[#527C63] active:bg-[#DDF2D7]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
