'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Compass,
  Globe2,
  MapPin,
  PackageSearch,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { getRingkasan } from '@/lib/data';
import { useAppStore } from '@/lib/store';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { HomePreviewStage } from '@/components/scene/HomePreviewStage';

const LANGKAH = [
  {
    nomor: '1',
    judul: 'Lihat Gejolaknya',
    deskripsi: 'Kunjungi provinsi berstatus Siaga di peta 3D dan cek aturan yang terpicu.',
  },
  {
    nomor: '2',
    judul: 'Uji Pilihannya',
    deskripsi: 'Bandingkan skenario intervensi GPM, FDP, atau SPHP dengan asumsi terbuka.',
  },
  {
    nomor: '3',
    judul: 'Tagih Keputusannya',
    deskripsi: 'Catat alasan keputusan dan pantau tindak lanjutnya di Rapor Keputusan.',
  },
];

export default function BerandaPage() {
  const router = useRouter();
  const setPeranDemoAnalis = useAppStore((s) => s.setPeranDemoAnalis);
  const ringkasanCabai = getRingkasan('cabai_merah');
  const jumlahSiaga = ringkasanCabai.filter((r) => r.risiko === 'siaga').length;

  const handleCobaAnalis = () => {
    setPeranDemoAnalis(true);
    router.push('/peta');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero Section bersih & ramah */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="island-panel flex flex-col items-start justify-between gap-5 p-6 sm:p-8 lg:flex-row lg:items-center"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8ED081] bg-[#DDF2D7] px-3 py-1 font-extrabold text-[#285943]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>SDG 16 · Smart Governance</span>
            </span>
            <StatusBadge status="CONTOH" />
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#285943] sm:text-4xl">
            Lihat gejolaknya, uji pilihannya, tagih keputusannya.
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-[#527C63] sm:text-base">
            Jelajahi kondisi harga pangan antarprovinsi Indonesia pada peta 3D interaktif, uji
            dampak opsi intervensi, dan telusuri akuntabilitas setiap keputusan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/peta"
            className="island-btn inline-flex shrink-0 items-center gap-2 bg-[#42B883] px-6 py-3.5 text-sm font-extrabold text-white hover:bg-[#38a473] focus:outline-none focus:ring-2 focus:ring-[#285943]"
          >
            <Globe2 className="h-4 w-4" aria-hidden="true" />
            <span>Buka Peta 3D Nusantara</span>
          </Link>

          <button
            type="button"
            onClick={handleCobaAnalis}
            className="island-btn inline-flex shrink-0 items-center gap-2 bg-[#FFCF56] px-5 py-3.5 text-sm font-extrabold text-[#285943] hover:bg-[#ffd978] focus:outline-none focus:ring-2 focus:ring-[#42B883]"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Coba sebagai Analis</span>
          </button>
        </div>
      </motion.section>

      {/* Ringkasan Pantauan */}
      <section aria-labelledby="statistik-ringkas-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="statistik-ringkas-heading" className="text-lg font-extrabold text-[#285943]">
            Ringkasan Pantauan Kepulauan
          </h2>
          <StatusBadge status="CONTOH" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="island-card flex items-center gap-3.5 p-4">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DDF2D7] text-[#285943]">
              <PackageSearch className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-xs font-bold text-[#527C63]">Komoditas Dipantau</div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold text-[#285943]">3</span>
                <StatusBadge status="CONTOH" />
              </div>
              <div className="text-[11px] text-[#527C63]">Beras, Cabai Merah, Bawang Merah</div>
            </div>
          </div>

          <div className="island-card flex items-center gap-3.5 p-4">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E1F3FF] text-[#145882]">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-xs font-bold text-[#527C63]">Peta GeoJSON</div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold text-[#285943]">38 Provinsi</span>
                <StatusBadge status="CONTOH" />
              </div>
              <div className="text-[11px] text-[#527C63]">9 contoh aktif, lainnya tanpa data</div>
            </div>
          </div>

          <div className="island-card flex items-center gap-3.5 p-4">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE5DC] text-[#9F3518]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-xs font-bold text-[#527C63]">Peringatan Siaga (Cabai)</div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold text-[#285943]">{jumlahSiaga}</span>
                <StatusBadge status="CONTOH" />
              </div>
              <div className="text-[11px] text-[#527C63]">Selisih median 30 hari ≥ 10%</div>
            </div>
          </div>

          <div className="island-card flex items-center gap-3.5 p-4">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#3F2E85]">
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-xs font-bold text-[#527C63]">Horizon Prakiraan</div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold text-[#285943]">7 &amp; 14 Hari</span>
                <StatusBadge status="PREDIKSI" />
              </div>
              <div className="text-[11px] text-[#527C63]">Uji rolling-origin di Jalur B1</div>
            </div>
          </div>
        </div>
      </section>

      {/* Peta 3D Centerpiece */}
      <section aria-labelledby="peta-utama-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="peta-utama-heading" className="text-lg font-extrabold text-[#285943]">
              Pratinjau Kepulauan Pangan 3D
            </h2>
            <p className="text-xs text-[#527C63]">
              Putar pratinjau di bawah atau masuk ke layar penuh untuk menjelajah bersama karakter.
            </p>
          </div>
          <Link href="/peta" className="text-xs font-extrabold text-[#42B883] hover:underline">
            Buka Layar Penuh →
          </Link>
        </div>

        <div className="island-panel relative h-[360px] w-full overflow-hidden sm:h-[430px]">
          <HomePreviewStage />

          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
            <Link
              href="/peta"
              className="island-btn pointer-events-auto inline-flex items-center gap-2 bg-[#FFCF56] px-6 py-2.5 text-xs font-extrabold text-[#285943] hover:bg-[#ffd978]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Masuk ke Dunia Eksplorasi 3D</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 3 Langkah */}
      <section aria-labelledby="cara-pakai-heading" className="space-y-3 pb-4">
        <h2 id="cara-pakai-heading" className="text-lg font-extrabold text-[#285943]">
          Tiga Langkah Cara Pakai
        </h2>

        <div className="grid gap-4 md:grid-cols-3">
          {LANGKAH.map((item) => (
            <div key={item.nomor} className="island-card flex items-start gap-3 p-5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#42B883] bg-[#DDF2D7] font-mono text-xs font-extrabold text-[#285943]">
                {item.nomor}
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-[#285943]">{item.judul}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#527C63]">{item.deskripsi}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
