'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion';
import {
  BookOpen,
  ClipboardCheck,
  Compass,
  Globe2,
  ShieldCheck,
} from 'lucide-react';
import type { CatatanKeputusan } from '@/lib/types';
import { getRingkasan } from '@/lib/data';
import {
  formatPersen,
  formatRupiah,
  formatTanggalIndonesia,
  LABEL_KOMODITAS,
  LABEL_TINDAKAN,
} from '@/lib/format';
import { useAppStore } from '@/lib/store';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { useSharedScene } from '@/components/scene/SharedSceneHost';
import {
  getKonsumsiDefaultTon,
  jalankanSimulasiMurni,
  TANGGAL_TERAKHIR_PIHPS,
} from '@/components/scene/data/timeMachineHelper';

export default function BerandaPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const setPeranDemoAnalis = useAppStore((s) => s.setPeranDemoAnalis);

  const {
    homeBeat: activeBeat,
    setHomeBeat,
    storyProgressRef,
    webglTersedia,
    canvasFailed,
    geoLoading,
    geoError,
  } = useSharedScene();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [contohKeputusan, setContohKeputusan] = useState<CatatanKeputusan | null>(null);

  useEffect(() => {
    storyProgressRef.current = 0;
    setHomeBeat(0);
    let cancelled = false;
    fetch('/api/keputusan', { cache: 'no-store' })
      .then((res) => res.json() as Promise<{ catatan?: CatatanKeputusan[] }>)
      .then((json) => {
        if (!cancelled && json.catatan?.[0]) {
          setContohKeputusan(json.catatan[0]);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [storyProgressRef, setHomeBeat]);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    storyProgressRef.current = clamped;

    const nextBeat =
      clamped < 0.22 ? 0 : clamped < 0.52 ? 1 : clamped < 0.8 ? 2 : 3;
    if (nextBeat !== activeBeat) {
      setHomeBeat(nextBeat);
    }
  });

  const ringkasanCabai = useMemo(() => getRingkasan('cabai_merah'), []);
  const jumlahSiaga = ringkasanCabai.filter((r) => r.risiko === 'siaga').length;
  const sorotanSiaga =
    ringkasanCabai.find((r) => r.provinsiId === '13') ??
    ringkasanCabai.find((r) => r.risiko === 'siaga') ??
    ringkasanCabai[0];

  const contohSimulasiFdp = useMemo(() => {
    return jalankanSimulasiMurni(
      {
        jenis: 'fdp',
        provinsiId: '13',
        komoditas: 'cabai_merah',
        tanggal: TANGGAL_TERAKHIR_PIHPS,
        volumeTon: 24,
        asalProvinsiId: '35',
        elastisitas: { rendah: -0.3, tengah: -0.5, tinggi: -0.7 },
        tarifPerTonKm: 1800,
      },
      getKonsumsiDefaultTon('cabai_merah'),
    );
  }, []);

  const handleCobaAnalis = async () => {
    try {
      await fetch('/api/sesi-demo', { method: 'POST' });
    } catch {
      // tetap lanjutkan navigasi
    }
    setPeranDemoAnalis(true);
    router.push('/peta');
  };

  const fadeTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.32, ease: 'easeOut' as const };

  return (
    <div className="relative w-full">
      {/* TRACK SCROLLYTELLING TRANSPARAN: memperlihatkan kanvas 3D persisten di belakangnya tanpa kedipan */}
      <div ref={trackRef} className="relative h-[420vh] w-full">
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
          {/* Fallback ramah jika WebGL tidak tersedia atau GeoJSON sedang dimuat */}
          {(!webglTersedia || canvasFailed) && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#E1F3FF] p-6 text-center text-sm font-semibold text-[#285943]">
              Pratinjau 3D membutuhkan WebGL. Buka Jelajah Peta untuk menggunakan Tabel 2D aksesibel.
            </div>
          )}
          {geoError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#FFE5DC] p-6 text-center text-sm font-bold text-[#9F3518]">
              {geoError}
            </div>
          )}
          {webglTersedia && !canvasFailed && !geoError && geoLoading && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-center bg-[#65B9E8]/35 pb-24 text-xs font-extrabold text-white">
              Memuat GeoJSON 38 provinsi Indonesia...
            </div>
          )}

          {/* Overlay Babak Aktif: hanya 1 babak tampil halus bergantian di tempat (crossfade), tanpa rel samping */}
          <div className="pointer-events-none absolute inset-0 z-10">
            <AnimatePresence mode="wait">
              {activeBeat === 0 && (
                <motion.div
                  key="beat-0"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -12 }}
                  transition={fadeTransition}
                  className="flex h-full w-full flex-col items-center justify-between px-5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] pt-8 text-center md:pb-8 md:pt-24"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(247,251,234,0.88) 0%, rgba(247,251,234,0.58) 48%, rgba(101,185,232,0.08) 85%)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-[11px] font-extrabold text-[#285943] shadow-sm">
                      <Compass className="h-3.5 w-3.5 text-[#42B883]" aria-hidden="true" />
                      <span>SDG 16 · PIHPS BI per {formatTanggalIndonesia(TANGGAL_TERAKHIR_PIHPS)}</span>
                    </span>
                    <StatusBadge status="AKTUAL" />
                  </div>

                  <div className="mx-auto max-w-2xl space-y-5">
                    <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-[#285943] sm:text-5xl">
                      <motion.span
                        className="block"
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={prefersReducedMotion ? { duration: 0.01 } : { duration: 0.32, delay: 0 }}
                      >
                        Pantau tren harganya,
                      </motion.span>
                      <motion.span
                        className="block"
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={prefersReducedMotion ? { duration: 0.01 } : { duration: 0.32, delay: 0.12 }}
                      >
                        baca prediksinya,
                      </motion.span>
                      <motion.span
                        className="block text-[#1F8A5B]"
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={prefersReducedMotion ? { duration: 0.01 } : { duration: 0.32, delay: 0.24 }}
                      >
                        ratain pasokannya.
                      </motion.span>
                    </h1>

                    <p className="mx-auto max-w-lg text-sm font-semibold leading-relaxed text-[#285943]/85 sm:text-base">
                      Jelajahi data pangan 38 provinsi, uji opsi distribusi, dan kawal jejak
                      keputusannya secara terbuka.
                    </p>

                    {/* 3 Angka KPI tanpa kotak/border, menyatu langsung di atas panggung */}
                    <div className="mx-auto grid max-w-md grid-cols-3 gap-4 pt-1">
                      <div>
                        <div className="text-2xl font-extrabold text-[#285943] sm:text-3xl">10</div>
                        <div className="text-[11px] font-bold text-[#285943]/80">Komoditas PIHPS</div>
                      </div>
                      <div>
                        <div className="text-2xl font-extrabold text-[#285943] sm:text-3xl">38</div>
                        <div className="text-[11px] font-bold text-[#285943]/80">Provinsi 3D</div>
                      </div>
                      <div>
                        <div className="text-2xl font-extrabold text-[#B83B17] sm:text-3xl">
                          {jumlahSiaga}
                        </div>
                        <div className="text-[11px] font-bold text-[#285943]/80">Siaga Cabai</div>
                      </div>
                    </div>

                    <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 pt-1">
                      <Link
                        href="/peta"
                        className="island-btn inline-flex items-center gap-2 bg-[#42B883] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#38a473] sm:px-6 sm:py-3 sm:text-sm"
                      >
                        <Globe2 className="h-4 w-4" aria-hidden="true" />
                        <span>Buka Peta 3D</span>
                      </Link>
                      <button
                        type="button"
                        onClick={handleCobaAnalis}
                        className="island-btn inline-flex items-center gap-2 bg-[#FFCF56] px-5 py-2.5 text-xs font-extrabold text-[#285943] hover:bg-[#ffd978] sm:px-6 sm:py-3 sm:text-sm"
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Analis Demo</span>
                      </button>
                    </div>
                  </div>

                  {/* Isyarat scroll minimalis di tepi bawah */}
                  <div className="flex flex-col items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#285943]/85">
                    <span>Gulir untuk tur 3D</span>
                    <span className="h-2 w-2 rounded-full bg-[#42B883]" aria-hidden="true" />
                    <span className="h-6 w-px bg-[#285943]/40" aria-hidden="true" />
                  </div>
                </motion.div>
              )}

              {activeBeat === 1 && (
                <motion.div
                  key="beat-1"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -14 }}
                  transition={fadeTransition}
                  className="absolute inset-x-4 top-4 mx-auto max-w-sm md:inset-x-auto md:left-10 md:top-24 md:mx-0 md:max-w-[340px]"
                >
                  <div className="pointer-events-auto relative rounded-3xl bg-white/92 p-5 text-center shadow-[0_18px_42px_rgba(40,89,67,0.16)] md:text-left">
                    <div className="mb-2.5 flex items-center justify-center gap-2 md:justify-between">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FF8A65] text-xs font-extrabold text-white shadow-sm">
                          1
                        </span>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9F3518]">
                          Lihat Gejolaknya
                        </span>
                      </div>
                      <StatusBadge status="AKTUAL" />
                    </div>

                    <h2 className="text-lg font-extrabold leading-snug text-[#285943] sm:text-xl">
                      Tekanan harga muncul langsung di peta 3D
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#527C63]">
                      Tinggi dan warna pulau menandai selisih harga terhadap median 30 hari agar
                      daerah Siaga langsung terlihat.
                    </p>

                    {sorotanSiaga && (
                      <div className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl bg-[#FFF6F2] px-3.5 py-2.5 text-left">
                        <div>
                          <div className="text-xs font-extrabold text-[#285943]">
                            {sorotanSiaga.nama} · {LABEL_KOMODITAS[sorotanSiaga.komoditas]}
                          </div>
                          <div className="mt-0.5 font-mono text-xs font-bold text-[#9F3518]">
                            {formatRupiah(sorotanSiaga.harga)} (
                            {formatPersen(sorotanSiaga.selisihMedian30h)})
                          </div>
                        </div>
                        <RiskBadge risiko={sorotanSiaga.risiko} />
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeBeat === 2 && (
                <motion.div
                  key="beat-2"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -14 }}
                  transition={fadeTransition}
                  className="absolute inset-x-4 top-4 mx-auto max-w-sm md:inset-x-auto md:left-10 md:top-24 md:mx-0 md:max-w-[340px]"
                >
                  <div className="pointer-events-auto relative rounded-3xl bg-white/92 p-5 text-center shadow-[0_18px_42px_rgba(40,89,67,0.16)] md:text-left">
                    <div className="mb-2.5 flex items-center justify-center gap-2 md:justify-between">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#65B9E8] text-xs font-extrabold text-white shadow-sm">
                          2
                        </span>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#145882]">
                          Uji Pilihannya
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <StatusBadge status="SIMULASI" />
                        <StatusBadge status="ASUMSI" />
                      </div>
                    </div>

                    <h2 className="text-lg font-extrabold leading-snug text-[#285943] sm:text-xl">
                      Simulasikan pasokan antar pulau
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#527C63]">
                      Uji dampak <strong>GPM</strong>, <strong>FDP</strong>, atau{' '}
                      <strong>SPHP</strong> dengan rute ilustrasi dan asumsi elastisitas yang
                      terbuka.
                    </p>

                    <div className="mt-3 flex flex-wrap justify-center gap-1.5 md:justify-start">
                      <span className="rounded-full bg-[#E1F3FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#145882]">
                        Jawa Timur → Sumatera Barat
                      </span>
                      <span className="rounded-full bg-[#FFF2C7] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#7A5600]">
                        {contohSimulasiFdp.perubahanHargaPersen
                          ? `${formatPersen(contohSimulasiFdp.perubahanHargaPersen.rendah)} s.d. ${formatPersen(contohSimulasiFdp.perubahanHargaPersen.tinggi)}`
                          : 'Ilustrasi'}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeBeat === 3 && (
                <motion.div
                  key="beat-3"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -14 }}
                  transition={fadeTransition}
                  className="absolute inset-x-4 top-4 mx-auto max-w-sm md:inset-x-auto md:left-10 md:top-24 md:mx-0 md:max-w-[340px]"
                >
                  <div className="pointer-events-auto relative rounded-3xl bg-white/92 p-5 text-center shadow-[0_18px_42px_rgba(40,89,67,0.16)] md:text-left">
                    <div className="mb-2.5 flex items-center justify-center gap-2 md:justify-between">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#42B883] text-xs font-extrabold text-white shadow-sm">
                          3
                        </span>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#285943]">
                          Tagih Keputusannya
                        </span>
                      </div>
                      <StatusBadge status="CONTOH" />
                    </div>

                    <h2 className="text-lg font-extrabold leading-snug text-[#285943] sm:text-xl">
                      Setiap peringatan punya jejak publik
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#527C63]">
                      Pin hijau dan koral membedakan daerah yang sudah ditinjau dan belum
                      ditindaklanjuti dalam Rapor Keputusan <em>append-only</em> (SDG 16).
                    </p>

                    {contohKeputusan && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-[#F7FBEA] px-3.5 py-2 text-left text-[11px]">
                        <span className="font-extrabold text-[#285943]">
                          {LABEL_TINDAKAN[contohKeputusan.skenario.jenis]} ·{' '}
                          {ringkasanCabai.find(
                            (r) => r.provinsiId === contohKeputusan.skenario.provinsiId,
                          )?.nama ?? `BPS ${contohKeputusan.skenario.provinsiId}`}
                        </span>
                        <span className="rounded-full bg-[#DDF2D7] px-2 py-0.5 text-[10px] font-extrabold text-[#285943]">
                          {contohKeputusan.status}
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* TRANSISI HORIZON LENGKUNG HALUS menuju Bagian Penutup Cream */}
      <section className="pointer-events-auto relative z-20 -mt-16 bg-[#F7FBEA] pb-12 pt-4 sm:-mt-24">
        <div
          className="pointer-events-none absolute inset-x-0 -top-12 h-14 overflow-hidden sm:-top-20 sm:h-24"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="h-full w-full fill-[#F7FBEA]"
          >
            <path d="M0,120 L0,70 Q720,-20 1440,70 L1440,120 Z" />
          </svg>
        </div>

        <div className="mx-auto max-w-4xl space-y-8 px-5 pt-4 text-center sm:px-8">
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#42B883]">
                NUSANTARA PULSE · PIHPS BI ({formatTanggalIndonesia(TANGGAL_TERAKHIR_PIHPS)})
              </span>
              <StatusBadge status="AKTUAL" />
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#285943] sm:text-4xl">
              Siap menjelajahi kepulauan pangan Nusantara?
            </h2>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#527C63]">
              Masuk ke peta 3D layar penuh untuk menggerakkan karakter penjelajah, menggeser Mesin
              Waktu, dan membandingkan skenario intervensi secara langsung.
            </p>
          </div>

          <div className="grid gap-6 border-y border-[#D5EAC9] py-6 text-left sm:grid-cols-3">
            <div className="space-y-1">
              <div className="text-xs font-extrabold text-[#FF8A65]">01 · LIHAT</div>
              <div className="text-sm font-extrabold text-[#285943]">Gejolak 38 Provinsi</div>
              <p className="text-xs leading-relaxed text-[#527C63]">
                Pantau selisih harga terhadap median 30 hari dan prakiraan 7–14 hari berlabel jelas.
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-extrabold text-[#65B9E8]">02 · UJI</div>
              <div className="text-sm font-extrabold text-[#285943]">Simulator Terbuka</div>
              <p className="text-xs leading-relaxed text-[#527C63]">
                Bandingkan hingga 3 skenario GPM, FDP, dan SPHP beserta elastisitas dan estimasi
                biaya.
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-extrabold text-[#42B883]">03 · TAGIH</div>
              <div className="text-sm font-extrabold text-[#285943]">Rapor Keputusan</div>
              <p className="text-xs leading-relaxed text-[#527C63]">
                Setiap peringatan meninggalkan alasan keputusan dan riwayat tindak lanjut publik.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/peta"
              className="island-btn inline-flex w-full items-center justify-center gap-2 bg-[#42B883] px-7 py-3.5 text-sm font-extrabold text-white hover:bg-[#38a473] sm:w-auto"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Masuk ke Peta 3D Nusantara</span>
            </Link>
            <Link
              href="/keputusan"
              className="island-btn inline-flex w-full items-center justify-center gap-2 bg-[#FFCF56] px-6 py-3.5 text-sm font-extrabold text-[#285943] hover:bg-[#ffd978] sm:w-auto"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Buka Rapor Keputusan</span>
            </Link>
            <Link
              href="/metodologi"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-[#527C63] hover:text-[#285943]"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Data &amp; Metodologi →</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
