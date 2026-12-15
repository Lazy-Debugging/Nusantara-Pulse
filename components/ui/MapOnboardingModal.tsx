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
    judul: '1. Gerakkan Karakter',
    deskripsi:
      'Gunakan WASD / panah (atau thumbstick di HP), klik pulau untuk berlayar, dan seret peta atau Q / R untuk putar kamera.',
  },
  {
    ikon: MapPin,
    warnaIkon: 'bg-[#FFF2C7] text-[#7A5600]',
    judul: '2. Periksa & Cari Provinsi',
    deskripsi:
      'Tekan E atau tombol kuning saat dekat pulau, atau klik ikon Cari untuk lompat cepat ke 38 provinsi termasuk DKI Jakarta & DIY.',
  },
  {
    ikon: Clock,
    warnaIkon: 'bg-[#E1F3FF] text-[#145882]',
    judul: '3. Mesin Waktu & Simulator',
    deskripsi:
      'Buka ikon Jam untuk menguji prakiraan historis, lalu pindah ke tab Simulator untuk menguji GPM/FDP/SPHP dan mencatat ke Rapor.',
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
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#285943]/30 p-3 sm:p-5"
      onClick={onClose}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={prefersReducedMotion ? { duration: 0.01 } : { duration: 0.22, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="island-panel relative max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto p-4 sm:p-6"
      >
        {/* Header Sapaan Explorer */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#E7F3DF] pb-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2D7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#285943]">
                <Compass className="h-3 w-3 text-[#42B883]" aria-hidden="true" />
                <span>Panduan Jelajah Peta 3D</span>
              </span>
              <StatusBadge status="AKTUAL" />
              <span className="text-[10px] font-bold text-[#527C63]">PIHPS Bank Indonesia</span>
            </div>
            <h2
              id="onboarding-peta-judul"
              className="text-lg font-extrabold leading-snug text-[#285943] sm:text-xl"
            >
              Halo Explorer! Mau mencari komoditas apa hari ini?
            </h2>
            <p className="text-xs leading-relaxed text-[#527C63]">
              Pilih komoditas pangan di bawah untuk langsung menyorot tekanan harga di 38 provinsi,
              lalu ikuti panduan singkat jelajah peta 3D.
            </p>
          </div>

          <button
            type="button"
            aria-label="Tutup panduan peta"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7FBEA] text-[#527C63] transition-colors hover:bg-[#DDF2D7] hover:text-[#285943] focus:outline-none focus:ring-2 focus:ring-[#42B883]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Bagian 1: Pertanyaan & Pilihan Cepat 10 Komoditas PIHPS */}
        <div className="mt-4 space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#285943]">
              <Package className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
              <span>Pilih Komoditas yang Ingin Dipantau ({DAFTAR_KOMODITAS.length} Komoditas)</span>
            </div>

            <div className="relative w-full sm:w-52">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#527C63]"
                aria-hidden="true"
              />
              <input
                id="onboarding-cari-komoditas"
                name="cariKomoditas"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari komoditas..."
                aria-label="Cari komoditas pangan"
                className="w-full rounded-full border border-[#CFE6C2] bg-[#F7FBEA] py-1.5 pl-8 pr-3 text-xs font-semibold text-[#285943] placeholder:text-[#527C63]/70 focus:border-[#42B883] focus:outline-none"
              />
            </div>
          </div>

          {daftarTersaring.length === 0 ? (
            <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3 text-center text-xs font-semibold text-[#527C63]">
              Komoditas tidak ditemukan untuk kata kunci tersebut.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {daftarTersaring.map((kode) => {
                const aktif = kode === komoditasAktif;
                const jmlSiaga = ringkasanSiagaPerKomoditas.get(kode) ?? 0;
                return (
                  <button
                    key={kode}
                    type="button"
                    onClick={() => onSelectKomoditas(kode)}
                    className={`flex flex-col justify-between gap-1 rounded-2xl border-2 p-2.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
                      aktif
                        ? 'border-[#285943] bg-[#42B883] text-white shadow-sm'
                        : 'border-[#D5EAC9] bg-[#F7FBEA] text-[#285943] hover:border-[#8ED081] hover:bg-[#DDF2D7]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-xs font-extrabold leading-tight">
                        {LABEL_KOMODITAS[kode]}
                      </span>
                      {aktif && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    </div>
                    <div
                      className={`inline-flex w-fit items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                        aktif
                          ? 'bg-white/20 text-white'
                          : jmlSiaga > 0
                            ? 'bg-[#FFE5DC] text-[#9F3518]'
                            : 'bg-[#DDF2D7] text-[#285943]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          aktif ? 'bg-[#FFCF56]' : jmlSiaga > 0 ? 'bg-[#FF8A65]' : 'bg-[#42B883]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{jmlSiaga > 0 ? `${jmlSiaga} Siaga` : 'Aman'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bagian 2: How-To Guide Ringkas */}
        <div className="mt-4 space-y-2 rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA]/85 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#285943]">
            <Sparkles className="h-3.5 w-3.5 text-[#42B883]" aria-hidden="true" />
            <span>Cara Menggunakan Peta 3D (How-To Guide)</span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {LANGKAH_PANDUAN.map((langkah) => {
              const Icon = langkah.ikon;
              return (
                <div
                  key={langkah.judul}
                  className="rounded-2xl border border-[#E1F0D8] bg-white p-3"
                >
                  <div className="mb-1.5 flex items-center gap-2">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-xl ${langkah.warnaIkon}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-extrabold text-[#285943]">
                      {langkah.judul}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#527C63]">
                    {langkah.deskripsi}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="mt-4 flex flex-col-reverse items-center justify-between gap-2.5 sm:flex-row">
          <p className="text-[11px] font-semibold text-[#527C63]">
            Panduan ini bisa dibuka kembali kapan saja lewat ikon <strong className="text-[#285943]">?</strong> di pojok kanan atas.
          </p>

          <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#CFE6C2] bg-white px-4 py-2 text-xs font-extrabold text-[#527C63] transition-colors hover:bg-[#F7FBEA] hover:text-[#285943]"
            >
              Lewati
            </button>
            <button
              type="button"
              onClick={onClose}
              className="island-btn inline-flex flex-1 items-center justify-center gap-1.5 bg-[#42B883] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#38a473] sm:flex-initial"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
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
