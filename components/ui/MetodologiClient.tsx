'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Compass,
  Database,
  ExternalLink,
  Scale,
  Search,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { Komoditas, StatusData } from '@/lib/types';
import { formatTanggalIndonesia, LABEL_KOMODITAS } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

export interface BarisEvaluasiMetodologi {
  komoditas: Komoditas;
  horizon: 7 | 14;
  jumlahEvaluasi: number;
  metodeTerpilih: 'naif' | 'moving_average' | 'damped_holt';
  mapeNaif: number;
  mapeMa: number;
  mapeHolt: number;
  p10Relatif: number;
  p90Relatif: number;
}

export interface MetadataMetodologiProps {
  sumber: string;
  urlSumber: string;
  jenisPasar: string;
  tipeLaporan: string;
  tanggalUnduh: string;
  tanggalMulai: string | null;
  tanggalDataTerakhir: string | null;
  jumlahHariKerja: number;
  jumlahKomoditas: number;
  provinsiPihpsTersedia: number;
  totalProvinsiGeoJson: number;
  persenKosong: number;
  provinsiTanpaDataPihps: { provinsiId: string; nama: string }[];
  acuanSumber: string | null;
  acuanCatatan: string;
}

interface MetodologiClientProps {
  meta: MetadataMetodologiProps;
  barisEvaluasi: BarisEvaluasiMetodologi[];
  elastisitasDefault: { rendah: number; tengah: number; tinggi: number };
  tarifAngkutDefault: number;
  konsumsiDefault: Record<Komoditas, number>;
}

type TabMetodologi = 'sumber' | 'peringatan' | 'prakiraan' | 'simulasi';

const TAB_ITEMS: { id: TabMetodologi; label: string; singkat: string; ikon: typeof Database }[] = [
  { id: 'sumber', label: 'Sumber & Label Data', singkat: 'Sumber', ikon: Database },
  { id: 'peringatan', label: 'Aturan Peringatan', singkat: 'Peringatan', ikon: Scale },
  { id: 'prakiraan', label: 'Uji Prakiraan (MAPE)', singkat: 'Prakiraan', ikon: TrendingUp },
  { id: 'simulasi', label: 'Simulasi & Batasan', singkat: 'Simulasi', ikon: Calculator },
];

const KAMUS_STATUS_DATA: { status: StatusData; arti: string; contoh: string }[] = [
  {
    status: 'AKTUAL',
    arti: 'Angka pengamatan asli dari sumber resmi tanpa modifikasi.',
    contoh: 'Harga harian 10 komoditas PIHPS Bank Indonesia.',
  },
  {
    status: 'PREDIKSI',
    arti: 'Hasil perhitungan metode statistik atau ringkasan LLM atas data historis.',
    contoh: 'Prakiraan 7–14 hari kerja & rentang P10–P90.',
  },
  {
    status: 'SIMULASI',
    arti: 'Perkiraan ilustratif skenario intervensi (bukan bukti kausal).',
    contoh: 'Dampak harga & estimasi biaya GPM / FDP / SPHP.',
  },
  {
    status: 'ASUMSI',
    arti: 'Parameter buatan tim yang dibuka transparan & bisa diubah pengguna.',
    contoh: 'Ambang Siaga 10%, elastisitas -0,3..-0,7, tarif Rp 1.800/ton/km.',
  },
  {
    status: 'CONTOH',
    arti: 'Catatan demonstrasi buatan tim mahasiswa (bukan keputusan resmi).',
    contoh: 'Entri Rapor Keputusan pada prototipe TECHCOMFEST 2027.',
  },
];

function fmtAngka(val: number, desimal = 2): string {
  return val.toFixed(desimal).replace('.', ',');
}

function fmtPersenSigned(val: number): string {
  const pct = val * 100;
  const tanda = pct > 0 ? '+' : '';
  return `${tanda}${pct.toFixed(1).replace('.', ',')}%`;
}

function labelMetodeSingkat(kode: 'naif' | 'moving_average' | 'damped_holt'): string {
  if (kode === 'naif') return 'Naif';
  if (kode === 'moving_average') return 'MA-5H';
  return 'Damped Holt';
}

export function MetodologiClient({
  meta,
  barisEvaluasi,
  elastisitasDefault,
  tarifAngkutDefault,
  konsumsiDefault,
}: MetodologiClientProps) {
  const [tabAktif, setTabAktif] = useState<TabMetodologi>('sumber');
  const [filterHorizon, setFilterHorizon] = useState<'semua' | 7 | 14>('semua');
  const [cariKomoditas, setCariKomoditas] = useState<string>('');

  const jumlahNaifTerbaik = useMemo(
    () => barisEvaluasi.filter((b) => b.metodeTerpilih === 'naif').length,
    [barisEvaluasi],
  );

  const barisTersaring = useMemo(() => {
    const q = cariKomoditas.trim().toLowerCase();
    return barisEvaluasi.filter((b) => {
      if (filterHorizon !== 'semua' && b.horizon !== filterHorizon) return false;
      if (!q) return true;
      return (
        LABEL_KOMODITAS[b.komoditas].toLowerCase().includes(q) ||
        b.komoditas.toLowerCase().includes(q)
      );
    });
  }, [barisEvaluasi, filterHorizon, cariKomoditas]);

  return (
    <div className="relative z-10 mx-auto max-w-6xl space-y-4 px-3.5 pb-24 pt-4 sm:px-6 md:pb-12 md:pt-6">
      {/* Header Ringkas + 4 KPI Cepat */}
      <header className="island-panel space-y-4 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#E1F3FF] text-[#145882]">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </span>
              <h1 className="text-xl font-extrabold text-[#285943] sm:text-2xl">
                Data &amp; Metodologi
              </h1>
              <StatusBadge status="AKTUAL" />
              <span className="rounded-full border border-[#8ED081] bg-[#DDF2D7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#285943]">
                SDG 16.10 · Keterbukaan Informasi
              </span>
            </div>
            <p className="max-w-2xl text-xs leading-relaxed text-[#527C63] sm:text-sm">
              Setiap sumber data, rumus peringatan, hasil uji prakiraan (<em>rolling-origin</em>{' '}
              MAPE), asumsi simulasi, dan keterbatasan model dibuka jujur agar setiap angka mudah
              diperiksa publik.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/peta"
              className="island-btn inline-flex items-center gap-1.5 bg-[#42B883] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#38a473]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Buka Peta 3D</span>
            </Link>
            <Link
              href="/keputusan"
              className="island-btn inline-flex items-center gap-1.5 bg-[#FFCF56] px-3.5 py-1.5 text-xs font-extrabold text-[#285943] hover:bg-[#ffd978]"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rapor Keputusan</span>
            </Link>
          </div>
        </div>

        {/* 4 Angka Ringkas Sekilas Pandang */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-[#E7F3DF] pt-3.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wide text-[#527C63]">
              Komoditas PIHPS
            </div>
            <div className="mt-0.5 font-mono text-lg font-extrabold text-[#285943]">
              {meta.jumlahKomoditas}
            </div>
            <div className="text-[10px] font-semibold text-[#527C63]">Pasar tradisional BI</div>
          </div>

          <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wide text-[#527C63]">
              Cakupan Provinsi
            </div>
            <div className="mt-0.5 font-mono text-lg font-extrabold text-[#285943]">
              {meta.provinsiPihpsTersedia}/{meta.totalProvinsiGeoJson}
            </div>
            <div className="text-[10px] font-semibold text-[#527C63]">4 DOB Papua jujur kosong</div>
          </div>

          <div className="rounded-2xl border border-[#BDE2FA] bg-[#E1F3FF]/50 p-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wide text-[#145882]">
              Rentang Historis
            </div>
            <div className="mt-0.5 font-mono text-lg font-extrabold text-[#285943]">
              {meta.jumlahHariKerja} hari
            </div>
            <div className="text-[10px] font-semibold text-[#145882]">
              s.d. {formatTanggalIndonesia(meta.tanggalDataTerakhir)}
            </div>
          </div>

          <div className="rounded-2xl border border-[#FFCF56] bg-[#FFF2C7]/75 p-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wide text-[#7A5600]">
              Temuan Uji MAPE
            </div>
            <div className="mt-0.5 font-mono text-lg font-extrabold text-[#285943]">
              {jumlahNaifTerbaik}/{barisEvaluasi.length} Naif
            </div>
            <div className="text-[10px] font-semibold text-[#7A5600]">Metode terbaik apa adanya</div>
          </div>
        </div>
      </header>

      {/* Navigasi 4 Tab Rapi (menggantikan halaman panjang satu kolom) */}
      <nav
        role="tablist"
        aria-label="Navigasi bagian Metodologi"
        className="grid grid-cols-2 gap-1.5 rounded-3xl border-2 border-[#D5EAC9] bg-white p-1.5 shadow-sm sm:grid-cols-4 sm:rounded-full"
      >
        {TAB_ITEMS.map((item) => {
          const Icon = item.ikon;
          const aktif = tabAktif === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aktif}
              onClick={() => setTabAktif(item.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-extrabold transition-colors sm:rounded-full ${
                aktif
                  ? 'bg-[#42B883] text-white shadow-sm'
                  : 'text-[#527C63] hover:bg-[#F7FBEA] hover:text-[#285943]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">{item.label}</span>
              <span className="md:hidden">{item.singkat}</span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: SUMBER & KAMUS LABEL STATUS DATA */}
      {tabAktif === 'sumber' && (
        <div className="space-y-4">
          <section className="grid gap-4 md:grid-cols-2">
            <div className="island-card space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
                  <Database className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
                  <span>Sumber Resmi Harga Pangan</span>
                </h2>
                <StatusBadge status="AKTUAL" />
              </div>

              <dl className="divide-y divide-[#E7F3DF] text-xs">
                <div className="flex flex-col justify-between gap-0.5 py-2 sm:flex-row sm:gap-2">
                  <dt className="font-bold text-[#527C63]">Instansi</dt>
                  <dd className="font-extrabold text-[#285943] sm:text-right">{meta.sumber}</dd>
                </div>
                <div className="flex flex-col justify-between gap-0.5 py-2 sm:flex-row sm:gap-2">
                  <dt className="font-bold text-[#527C63]">Portal Resmi</dt>
                  <dd className="sm:text-right">
                    <a
                      href={meta.urlSumber}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-extrabold text-[#145882] underline"
                    >
                      <span>bi.go.id/hargapangan</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </dd>
                </div>
                <div className="flex flex-col justify-between gap-0.5 py-2 sm:flex-row sm:gap-2">
                  <dt className="font-bold text-[#527C63]">Jenis Survei</dt>
                  <dd className="font-semibold text-[#285943] sm:text-right">
                    {meta.jenisPasar} · {meta.tipeLaporan}
                  </dd>
                </div>
                <div className="flex flex-col justify-between gap-0.5 py-2 sm:flex-row sm:gap-2">
                  <dt className="font-bold text-[#527C63]">Tanggal Unduh</dt>
                  <dd className="font-extrabold text-[#285943] sm:text-right">
                    {formatTanggalIndonesia(meta.tanggalUnduh)}
                  </dd>
                </div>
                <div className="flex flex-col justify-between gap-0.5 py-2 sm:flex-row sm:gap-2">
                  <dt className="font-bold text-[#527C63]">Periode Data</dt>
                  <dd className="font-extrabold text-[#285943] sm:text-right">
                    {formatTanggalIndonesia(meta.tanggalMulai)} –{' '}
                    {formatTanggalIndonesia(meta.tanggalDataTerakhir)}
                  </dd>
                </div>
                <div className="flex flex-col justify-between gap-0.5 py-2 sm:flex-row sm:gap-2">
                  <dt className="font-bold text-[#527C63]">Sel Kosong</dt>
                  <dd className="font-semibold text-[#285943] sm:text-right">
                    {fmtAngka(meta.persenKosong)}% (tidak diisi angka karangan)
                  </dd>
                </div>
              </dl>
            </div>

            <div className="island-card space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
                  <AlertCircle className="h-4 w-4 text-[#FF8A65]" aria-hidden="true" />
                  <span>Data Tidak Tersedia &amp; Peta</span>
                </h2>
                <StatusBadge status="ASUMSI" />
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed text-[#527C63]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <div className="font-extrabold text-[#285943]">
                    4 Provinsi Pemekaran Papua Belum Terpisah di PIHPS
                  </div>
                  <p className="mt-1">
                    {meta.provinsiTanpaDataPihps
                      .map((p) => `${p.nama} (${p.provinsiId})`)
                      .join(', ')}
                    . Keempatnya tampil jujur abu-abu sebagai <em>Data tidak tersedia</em> pada peta
                    3D dan tabel 2D.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#FFCF56] bg-[#FFF2C7]/60 p-3">
                  <div className="font-extrabold text-[#7A5600]">
                    Status HET/HAP &amp; Konsumsi Resmi
                  </div>
                  <p className="mt-1 text-[#7A5600]">
                    {meta.acuanSumber ? `Sumber: ${meta.acuanSumber}` : meta.acuanCatatan}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3">
                  <div className="font-extrabold text-[#285943]">Sumber Geometri Peta 3D</div>
                  <p className="mt-1">
                    38 provinsi dari <code>ardian28/GeoJson-Indonesia-38-Provinsi</code> (MIT
                    License) + latar daratan dunia Natural Earth 1:110m (Public Domain).
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Kamus 5 Label Status Data agar Warga & Juri langsung paham */}
          <section className="island-card space-y-3 p-5">
            <h2 className="text-base font-extrabold text-[#285943]">
              Kamus 5 Label Kejujuran Data di Seluruh Aplikasi
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {KAMUS_STATUS_DATA.map((item) => (
                <div
                  key={item.status}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-[#E1F0D8] bg-[#F7FBEA]/75 p-3"
                >
                  <div className="space-y-1.5">
                    <StatusBadge status={item.status} />
                    <p className="text-xs font-bold leading-snug text-[#285943]">{item.arti}</p>
                  </div>
                  <p className="border-t border-[#E1F0D8] pt-1.5 text-[10px] text-[#527C63]">
                    Contoh: {item.contoh}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: ATURAN PERINGATAN RISIKO */}
      {tabAktif === 'peringatan' && (
        <section className="island-panel space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
                <Scale className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
                <span>Bagaimana Status Risiko Dihitung? (PRD 5.1)</span>
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#527C63]">
                Setiap warna &amp; tinggi pulau di peta 3D dihitung murni dari perbandingan harga
                terakhir terhadap <strong className="text-[#285943]">median 30 hari</strong>{' '}
                (hanya memakai data ≤ tanggal <code>T</code>, bebas kebocoran data masa depan).
              </p>
            </div>
            <StatusBadge status="ASUMSI" />
          </div>

          <div className="rounded-2xl border-2 border-[#D5EAC9] bg-[#F7FBEA] p-4 font-mono text-xs font-bold text-[#285943] sm:text-sm">
            selisih = (harga_terakhir − median_30_hari) / median_30_hari × 100%
          </div>

          <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1 rounded-2xl border-2 border-[#FF8A65] bg-[#FFE5DC]/75 p-4">
              <div className="flex items-center gap-1.5 font-extrabold text-[#9F3518]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF8A65]" aria-hidden="true" />
                <span>Siaga (≥ 10%)</span>
              </div>
              <p className="leading-relaxed text-[#7A3520]">
                Harga ≥ 10% di atas median 30 hari (atau melampaui HET/HAP bila acuan resmi aktif).
                Pulau menjulang &amp; mendapat mercusuar siaga.
              </p>
            </div>

            <div className="space-y-1 rounded-2xl border-2 border-[#FFCF56] bg-[#FFF2C7]/85 p-4">
              <div className="flex items-center gap-1.5 font-extrabold text-[#7A5600]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFCF56]" aria-hidden="true" />
                <span>Waspada (5% s.d. &lt; 10%)</span>
              </div>
              <p className="leading-relaxed text-[#7A5600]">
                Kenaikan awal 5% hingga di bawah 10% terhadap median 30 hari. Perlu dipantau tren
                7 harinya sebelum menjadi Siaga.
              </p>
            </div>

            <div className="space-y-1 rounded-2xl border-2 border-[#8ED081] bg-[#DDF2D7]/75 p-4">
              <div className="flex items-center gap-1.5 font-extrabold text-[#285943]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#42B883]" aria-hidden="true" />
                <span>Normal (&lt; 5%)</span>
              </div>
              <p className="leading-relaxed text-[#285943]">
                Harga stabil di bawah +5% terhadap median 30 hari. Dapat menjadi kandidat asal
                pasokan FDP bila harga lebih rendah dari rata-rata.
              </p>
            </div>

            <div className="space-y-1 rounded-2xl border-2 border-slate-300 bg-slate-100 p-4">
              <div className="flex items-center gap-1.5 font-extrabold text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" aria-hidden="true" />
                <span>Data Tidak Tersedia</span>
              </div>
              <p className="leading-relaxed text-slate-600">
                Data kosong (4 DOB Papua) atau pengamatan terakhir lebih tua dari 7 hari kalender
                terhadap tanggal acuan <code>T</code>.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#BDE2FA] bg-[#E1F3FF]/60 p-3.5 text-xs text-[#145882]">
            <strong>Catatan keterbukaan:</strong> Ambang 5% dan 10% adalah{' '}
            <strong>ASUMSI tim</strong> untuk memudahkan deteksi dini — bukan ketetapan resmi
            instansi pemerintah.
          </div>
        </section>
      )}

      {/* TAB 3: HASIL UJI PRAKIRAAN (ROLLING-ORIGIN MAPE) INTERAKTIF */}
      {tabAktif === 'prakiraan' && (
        <section className="island-panel space-y-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
                <TrendingUp className="h-5 w-5 text-[#6D5BD0]" aria-hidden="true" />
                <span>Uji Bergulir Prakiraan Statistik (Rolling-Origin MAPE)</span>
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#527C63]">
                Membandingkan <strong>3 metode statistik murni</strong> (bukan &ldquo;AI&rdquo;):{' '}
                <strong>Naif</strong>, <strong>MA-5H</strong>, dan <strong>Damped Holt</strong> (
                <code>α=0,4; β=0,2; φ=0,85</code>) pada 34 provinsi dengan potongan tegas{' '}
                <code>data ≤ T</code>. Pita ketidakpastian memakai persentil P10–P90 galat relatif.
              </p>
            </div>
            <StatusBadge status="PREDIKSI" />
          </div>

          <div className="rounded-2xl border border-[#FFCF56] bg-[#FFF2C7] p-3.5 text-xs font-semibold text-[#7A5600]">
            <strong>Temuan jujur uji bergulir:</strong> Dari {barisEvaluasi.length} kombinasi (10
            komoditas × 7H &amp; 14H), metode <strong>Naif (Harga Terakhir)</strong> meraih MAPE
            terendah pada <strong>{jumlahNaifTerbaik} dari {barisEvaluasi.length}</strong>{' '}
            kombinasi. Jika metode lebih kompleks tidak mengalahkan Naif, aplikasi terbuka memilih
            Naif apa adanya.
          </div>

          {/* Kontrol Filter Horizon & Cari Komoditas */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#D5EAC9] bg-[#F7FBEA] p-1">
              {(['semua', 7, 14] as const).map((h) => (
                <button
                  key={String(h)}
                  type="button"
                  onClick={() => setFilterHorizon(h)}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors ${
                    filterHorizon === h
                      ? 'bg-[#42B883] text-white'
                      : 'text-[#527C63] hover:text-[#285943]'
                  }`}
                >
                  {h === 'semua' ? 'Semua (20)' : `${h} Hari Kerja (10)`}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-60">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#527C63]"
                aria-hidden="true"
              />
              <input
                id="cari-mape-komoditas"
                name="cariKomoditasMape"
                type="text"
                value={cariKomoditas}
                onChange={(e) => setCariKomoditas(e.target.value)}
                placeholder="Filter komoditas..."
                aria-label="Filter komoditas pada tabel MAPE"
                className="w-full rounded-full border border-[#CFE6C2] bg-[#F7FBEA] py-1.5 pl-8 pr-3 text-xs font-semibold text-[#285943] placeholder:text-[#527C63]/70 focus:border-[#42B883] focus:outline-none"
              />
            </div>
          </div>

          {/* Tampilan Kartu Ringkas khusus Mobile (< md) agar tidak perlu geser tabel lebar */}
          <div className="grid gap-2.5 md:hidden">
            {barisTersaring.map((b) => (
              <div
                key={`mob-${b.komoditas}-${b.horizon}`}
                className="rounded-2xl border border-[#D5EAC9] bg-white p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-[#285943]">
                      {LABEL_KOMODITAS[b.komoditas]}
                    </div>
                    <div className="font-mono text-[10px] text-[#527C63]">
                      Horizon {b.horizon}H · {b.jumlahEvaluasi.toLocaleString('id-ID')} uji
                    </div>
                  </div>
                  <span className="rounded-full bg-[#DDF2D7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#285943]">
                    Terpilih: {labelMetodeSingkat(b.metodeTerpilih)}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#F7FBEA] p-2 text-center font-mono text-[11px]">
                  <div>
                    <div className="text-[9px] font-sans font-bold text-[#527C63]">Naif</div>
                    <div className={b.metodeTerpilih === 'naif' ? 'font-extrabold text-[#285943]' : 'text-[#527C63]'}>
                      {fmtAngka(b.mapeNaif)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-sans font-bold text-[#527C63]">MA-5H</div>
                    <div className={b.metodeTerpilih === 'moving_average' ? 'font-extrabold text-[#285943]' : 'text-[#527C63]'}>
                      {fmtAngka(b.mapeMa)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-sans font-bold text-[#527C63]">Holt</div>
                    <div className={b.metodeTerpilih === 'damped_holt' ? 'font-extrabold text-[#285943]' : 'text-[#527C63]'}>
                      {fmtAngka(b.mapeHolt)}%
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[10px] text-[#527C63]">
                  <span>Rentang P10–P90</span>
                  <span className="font-mono font-bold text-[#285943]">
                    {fmtPersenSigned(b.p10Relatif)} s.d. {fmtPersenSigned(b.p90Relatif)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Tampilan Tabel Bersih khusus Desktop (md+) */}
          <div className="hidden overflow-x-auto rounded-2xl border border-[#D5EAC9] md:block">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-[#D5EAC9] bg-[#F7FBEA] text-[11px] font-extrabold uppercase tracking-wide text-[#527C63]">
                  <th className="px-3 py-2.5">Komoditas</th>
                  <th className="px-3 py-2.5">Horizon</th>
                  <th className="px-3 py-2.5 text-right">Uji (n)</th>
                  <th className="px-3 py-2.5 text-right">MAPE Naif</th>
                  <th className="px-3 py-2.5 text-right">MAPE MA-5H</th>
                  <th className="px-3 py-2.5 text-right">MAPE Holt</th>
                  <th className="px-3 py-2.5">Terpilih</th>
                  <th className="px-3 py-2.5 text-right">Rentang P10..P90</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7F3DF] bg-white">
                {barisTersaring.map((b) => (
                  <tr key={`${b.komoditas}-${b.horizon}`} className="hover:bg-[#FAFEF4]">
                    <td className="px-3 py-2 font-extrabold text-[#285943]">
                      {LABEL_KOMODITAS[b.komoditas]}
                    </td>
                    <td className="px-3 py-2 font-mono text-[#527C63]">{b.horizon} hari kerja</td>
                    <td className="px-3 py-2 text-right font-mono text-[#527C63]">
                      {b.jumlahEvaluasi.toLocaleString('id-ID')}
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono ${
                        b.metodeTerpilih === 'naif'
                          ? 'font-extrabold text-[#285943]'
                          : 'text-[#527C63]'
                      }`}
                    >
                      {fmtAngka(b.mapeNaif)}%
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono ${
                        b.metodeTerpilih === 'moving_average'
                          ? 'font-extrabold text-[#285943]'
                          : 'text-[#527C63]'
                      }`}
                    >
                      {fmtAngka(b.mapeMa)}%
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono ${
                        b.metodeTerpilih === 'damped_holt'
                          ? 'font-extrabold text-[#285943]'
                          : 'text-[#527C63]'
                      }`}
                    >
                      {fmtAngka(b.mapeHolt)}%
                    </td>
                    <td className="px-3 py-2">
                      <span className="rounded-full bg-[#DDF2D7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#285943]">
                        {labelMetodeSingkat(b.metodeTerpilih)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[#527C63]">
                      {fmtPersenSigned(b.p10Relatif)} s.d. {fmtPersenSigned(b.p90Relatif)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: MODEL SIMULASI & KETERBATASAN */}
      {tabAktif === 'simulasi' && (
        <section className="grid gap-4 md:grid-cols-2">
          <div className="island-card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
                <Calculator className="h-4 w-4 text-[#65B9E8]" aria-hidden="true" />
                <span>Model Simulasi Intervensi (PRD 5.3)</span>
              </h2>
              <div className="flex items-center gap-1">
                <StatusBadge status="SIMULASI" />
                <StatusBadge status="ASUMSI" />
              </div>
            </div>

            <div className="space-y-1.5 rounded-2xl border border-[#BDE2FA] bg-[#E1F3FF]/50 p-3 font-mono text-[11px] font-semibold text-[#145882]">
              <div>perubahan_harga_% = -(tambahan_pasokan / konsumsi_periode) / |elastisitas| × 100</div>
              <div>biaya_angkut_FDP = volume_ton × jarak_haversine_km × tarif_per_ton_km</div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-xl border border-[#D5EAC9] bg-[#F7FBEA] p-2.5">
                <div className="font-extrabold text-[#285943]">GPM</div>
                <div className="mt-0.5 text-[10px] text-[#527C63]">Operasi pasar lokal</div>
              </div>
              <div className="rounded-xl border border-[#FFCF56] bg-[#FFF2C7]/60 p-2.5">
                <div className="font-extrabold text-[#7A5600]">FDP</div>
                <div className="mt-0.5 text-[10px] text-[#7A5600]">Pasokan antar wilayah</div>
              </div>
              <div className="rounded-xl border border-[#BDE2FA] bg-[#E1F3FF]/60 p-2.5">
                <div className="font-extrabold text-[#145882]">SPHP</div>
                <div className="mt-0.5 text-[10px] text-[#145882]">Khusus komoditas Beras</div>
              </div>
            </div>

            <ul className="space-y-1.5 text-xs leading-relaxed text-[#527C63]">
              <li>
                • <strong className="text-[#285943]">Elastisitas bawaan</strong> (dapat diubah
                pengguna):{' '}
                <code>
                  {String(elastisitasDefault.rendah).replace('.', ',')} /{' '}
                  {String(elastisitasDefault.tengah).replace('.', ',')} /{' '}
                  {String(elastisitasDefault.tinggi).replace('.', ',')}
                </code>{' '}
                (ASUMSI).
              </li>
              <li>
                • <strong className="text-[#285943]">Tarif angkut FDP bawaan</strong>:{' '}
                <code>Rp {tarifAngkutDefault.toLocaleString('id-ID')}/ton/km</code> (ASUMSI), jarak
                garis lurus (Haversine) antar ibu kota provinsi.
              </li>
              <li>
                • <strong className="text-[#285943]">Konsumsi 14 hari bawaan</strong>: Beras{' '}
                {konsumsiDefault.beras.toLocaleString('id-ID')} ton, Cabai Merah{' '}
                {konsumsiDefault.cabai_merah} ton, Bawang Merah {konsumsiDefault.bawang_merah} ton,
                dll. (volume dibatasi ≤ konsumsi).
              </li>
            </ul>
          </div>

          <div className="island-card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
                <ShieldAlert className="h-4 w-4 text-[#FF8A65]" aria-hidden="true" />
                <span>Keterbatasan &amp; Kejujuran Model</span>
              </h2>
              <StatusBadge status="CONTOH" />
            </div>

            <div className="space-y-2 text-xs leading-relaxed text-[#527C63]">
              <div className="rounded-xl border border-[#FFE0D4] bg-[#FFF8F5] p-3">
                <strong className="text-[#9F3518]">Bukan bukti kausal:</strong> baik hasil simulasi
                maupun perubahan harga aktual setelah tanggal keputusan di Rapor tidak membuktikan
                sebab-akibat intervensi (harga dipengaruhi cuaca, panen, hari besar, dan logistik).
              </div>
              <div className="rounded-xl border border-[#E7F3DF] bg-[#F7FBEA] p-3">
                <strong className="text-[#285943]">Pendekatan harga asal FDP:</strong> provinsi
                asal disarankan dari harga di bawah rata-rata, <em>bukan</em> bukti surplus stok
                gudang. Rute 3D ilustratif menggambarkan konektivitas, bukan jalur laut/jalan asli.
              </div>
              <div className="rounded-xl border border-[#C9BEFF] bg-[#F4F1FF] p-3">
                <strong className="text-[#3F2E85]">Asisten AI opsional (LLM):</strong> hanya
                merangkum angka dan aturan yang tampil ke bahasa alami bila kunci API server
                terkonfigurasi; tidak dipakai menghitung atau mengarang harga.
              </div>
              <div className="rounded-xl border border-[#D5EAC9] bg-white p-3">
                <strong className="text-[#285943]">Status prototipe mahasiswa:</strong> karya tim
                untuk TECHCOMFEST 2027, bukan situs resmi pemerintah; semua catatan di Rapor
                Keputusan berlabel <code>CONTOH</code>.
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
