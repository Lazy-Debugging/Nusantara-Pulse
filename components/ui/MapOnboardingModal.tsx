'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Clock,
  Compass,
  Footprints,
  MapPin,
  Package,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Komoditas } from '@/lib/types';
import { DAFTAR_KOMODITAS, LABEL_KOMODITAS } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRingkasanPadaTanggal } from '@/components/scene/data/timeMachineHelper';

interface MapOnboardingModalProps {
  open: boolean;
  komoditasAktif: Komoditas;
  tanggalAktif: string;
  onSelectKomoditas: (komoditas: Komoditas) => void;
  onClose: () => void;
}

const LANGKAH_PANDUAN = [
  {
    ikon: Footprints,
    warnaIkon: 'bg-[#DDF2D7] text-[#285943]',
    judul: 'Gerakkan Penjelajah',
    deskripsi: 'WASD / panah atau thumbstick di HP, klik pulau untuk berlayar, seret / Q-R untuk putar kamera.',
  },
  {
    ikon: MapPin,
    warnaIkon: 'bg-[#FFF2C7] text-[#7A5600]',
    judul: 'Periksa & Cari Provinsi',
    deskripsi: 'Tekan E / tombol kuning dekat pulau, atau ikon Cari untuk lompat ke 38 provinsi (DKI & DIY).',
  },
  {
    ikon: Clock,
    warnaIkon: 'bg-[#E1F3FF] text-[#145882]',
    judul: 'Mesin Waktu & Simulator',
    deskripsi: 'Ikon Jam untuk tanggal historis, lalu tab Simulator untuk uji GPM/FDP/SPHP & catat ke Rapor.',
  },
];

export function MapOnboardingModal({
  open,
  komoditasAktif,
  tanggalAktif,
  onSelectKomoditas,
  onClose,
}: MapOnboardingModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [query, setQuery] = useState<string>('');
  const [mobileTab, setMobileTab] = useState<'komoditas' | 'panduan'>('komoditas');

  const ringkasanSiagaPerKomoditas = useMemo(() => {
    const map = new Map<Komoditas, number>();
    for (const kode of DAFTAR_KOMODITAS) {
      const daftar = getRingkasanPadaTanggal(kode, tanggalAktif);
      const siaga = daftar.filter((p) => p.risiko === 'siaga').length;
      map.set(kode, siaga);
    }
    return map;
  }, [tanggalAktif]);

  const daftarTersaring = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DAFTAR_KOMODITAS;
    return DAFTAR_KOMODITAS.filter(
      (kode) =>
        LABEL_KOMODITAS[kode].toLowerCase().includes(q) || kode.toLowerCase().includes(q),
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const siagaAktif = ringkasanSiagaPerKomoditas.get(komoditasAktif) ?? 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-peta-judul"
      className="pointer-events-auto fixed inset-0 z-50 md:flex md:items-center md:justify-center md:bg-[#285943]/22 md:p-4"
      onClick={onClose}
    >
      {/* Latar redup tipis di atas bottom sheet khusus mobile agar peta 3D tetap terlihat jelas */}
      <div
        className="fixed inset-0 bg-[#285943]/15 md:hidden"
        aria-hidden="true"
      />

      {/* Mobile: Bottom Sheet persis seperti panel detail provinsi (di atas navbar bawah, max-h 64dvh) | Desktop: Kartu ringkas terpusat */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReducedMotion ? { duration: 0.01 } : { duration: 0.2, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="island-panel fixed inset-x-2.5 bottom-[calc(4.15rem+env(safe-area-inset-bottom))] z-10 flex max-h-[64dvh] flex-col overflow-hidden md:static md:inset-auto md:max-h-[82vh] md:w-full md:max-w-lg"
      >
        {/* Pegangan visual bottom sheet khusus mobile */}
        <div className="shrink-0 px-4 pt-2.5 md:px-5 md:pt-4">
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#CFE6C2] md:hidden" aria-hidden="true" />

          {/* Header Ringkas */}
          <div className="flex items-start justify-between gap-2 border-b border-[#E7F3DF] pb-2.5">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2D7] px-2 py-0.5 text-[10px] font-extrabold text-[#285943]">
                  <Compass className="h-3 w-3 text-[#42B883]" aria-hidden="true" />
                  <span>Panduan Peta</span>
                </span>
                <StatusBadge status="AKTUAL" />
                <span className="text-[10px] font-bold text-[#527C63]">PIHPS BI</span>
              </div>
              <h2
                id="onboarding-peta-judul"
                className="text-sm font-extrabold leading-snug text-[#285943] sm:text-base"
              >
                Halo Explorer! Mau cari komoditas apa?
              </h2>
            </div>

            <button
              type="button"
              aria-label="Tutup panduan peta"
              onClick={onClose}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F7FBEA] text-[#527C63] transition-colors hover:bg-[#DDF2D7] hover:text-[#285943] focus:outline-none focus:ring-2 focus:ring-[#42B883]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Tab Switcher Mobile (persis seperti Detail & Prakiraan / Simulator) agar ringkas & tidak memanjang */}
          <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-full border border-[#D5EAC9] bg-[#F7FBEA] p-1 md:hidden">
            <button
              type="button"
              onClick={() => setMobileTab('komoditas')}
              className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-extrabold transition-colors ${
                mobileTab === 'komoditas'
                  ? 'bg-[#42B883] text-white'
                  : 'text-[#527C63] hover:text-[#285943]'
              }`}
            >
              <Package className="h-3 w-3" aria-hidden="true" />
              <span>Pilih Komoditas</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('panduan')}
              className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-extrabold transition-colors ${
                mobileTab === 'panduan'
                  ? 'bg-[#42B883] text-white'
                  : 'text-[#527C63] hover:text-[#285943]'
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Cara Pakai</span>
            </button>
          </div>
        </div>

        {/* Konten Scrollable Tengah */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 md:px-5">
          {/* Seksi Pilih Komoditas */}
          <div className={mobileTab === 'komoditas' ? 'space-y-2' : 'hidden space-y-2 md:block'}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[#527C63]">
                10 Komoditas PIHPS (klik untuk langsung ubah peta)
              </span>
              <div className="relative w-36 sm:w-44">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#527C63]"
                  aria-hidden="true"
                />
                <input
                  id="onboarding-cari-komoditas"
                  name="cariKomoditas"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari..."
                  aria-label="Cari komoditas pangan"
                  className="w-full rounded-full border border-[#CFE6C2] bg-[#F7FBEA] py-1 pl-7 pr-2.5 text-[11px] font-semibold text-[#285943] placeholder:text-[#527C63]/70 focus:border-[#42B883] focus:outline-none"
                />
              </div>
            </div>

            {daftarTersaring.length === 0 ? (
              <div className="rounded-xl border border-[#D5EAC9] bg-[#F7FBEA] p-2.5 text-center text-[11px] font-semibold text-[#527C63]">
                Komoditas tidak ditemukan.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {daftarTersaring.map((kode) => {
                  const aktif = kode === komoditasAktif;
                  const jmlSiaga = ringkasanSiagaPerKomoditas.get(kode) ?? 0;
                  return (
                    <button
                      key={kode}
                      type="button"
                      onClick={() => onSelectKomoditas(kode)}
                      className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
                        aktif
                          ? 'border-[#285943] bg-[#42B883] text-white'
                          : 'border-[#D5EAC9] bg-[#F7FBEA] text-[#285943] hover:border-[#8ED081] hover:bg-[#DDF2D7]/60'
                      }`}
                    >
                      <span className="truncate text-[11px] font-extrabold">
                        {LABEL_KOMODITAS[kode]}
                      </span>
                      <span className="flex shrink-0 items-center gap-1">
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                            aktif
                              ? 'bg-white/20 text-white'
                              : jmlSiaga > 0
                                ? 'bg-[#FFE5DC] text-[#9F3518]'
                                : 'bg-[#DDF2D7] text-[#285943]'
                          }`}
                        >
                          {jmlSiaga > 0 ? `${jmlSiaga} Siaga` : 'Aman'}
                        </span>
                        {aktif && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Seksi How-To Guide Ringkas */}
          <div
            className={
              mobileTab === 'panduan'
                ? 'space-y-2 rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA]/85 p-3'
                : 'hidden space-y-2 rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA]/85 p-3 md:block'
            }
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#285943]">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-[#42B883]" aria-hidden="true" />
                <span>Cara Pakai Peta 3D (How-To Guide)</span>
              </span>
              <span className="text-[10px] font-semibold text-[#527C63]">Ikon ? untuk buka ulang</span>
            </div>

            <div className="space-y-1.5">
              {LANGKAH_PANDUAN.map((langkah) => {
                const Icon = langkah.ikon;
                return (
                  <div
                    key={langkah.judul}
                    className="flex items-start gap-2 rounded-xl border border-[#E1F0D8] bg-white px-2.5 py-2"
                  >
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-lg ${langkah.warnaIkon}`}
                    >
                      <Icon className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 text-[11px] leading-snug">
                      <span className="font-extrabold text-[#285943]">{langkah.judul}: </span>
                      <span className="text-[#527C63]">{langkah.deskripsi}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Footer CTA — selalu terlihat tanpa perlu scroll */}
        <div className="shrink-0 border-t border-[#E7F3DF] bg-white px-4 py-2.5 md:px-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#CFE6C2] bg-[#F7FBEA] px-3.5 py-1.5 text-xs font-extrabold text-[#527C63] transition-colors hover:bg-[#DDF2D7] hover:text-[#285943]"
            >
              Lewati
            </button>
            <button
              type="button"
              onClick={onClose}
              className="island-btn inline-flex flex-1 items-center justify-center gap-1.5 bg-[#42B883] px-4 py-1.5 text-xs font-extrabold text-white hover:bg-[#38a473] md:flex-initial"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="truncate">
                Mulai Jelajah {LABEL_KOMODITAS[komoditasAktif]}
                {siagaAktif > 0 ? ` (${siagaAktif} Siaga)` : ''} →
              </span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
