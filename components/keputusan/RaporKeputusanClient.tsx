'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  History,
  Lock,
  MapPin,
  PlusCircle,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  CatatanKeputusan,
  JenisTindakan,
  Komoditas,
  RingkasanProvinsi,
  Skenario,
} from '@/lib/types';
import {
  DAFTAR_KOMODITAS,
  formatPersen,
  formatRupiah,
  formatTanggalIndonesia,
  LABEL_KOMODITAS,
  LABEL_TINDAKAN,
} from '@/lib/format';
import { getRingkasan, simulasikan } from '@/lib/data';
import {
  ASUMSI_KONSUMSI_14H_TON,
  cariKandidatAsalFdp,
  ELASTISITAS_ASUMSI_DEFAULT,
  TARIF_ANGKUT_ASUMSI_DEFAULT,
} from '@/lib/model/simulasi';
import { selisihHariKalender } from '@/lib/model/peringatan';
import { useAppStore } from '@/lib/store';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RiskBadge } from '@/components/ui/RiskBadge';

const STATUS_URUTAN: CatatanKeputusan['status'][] = [
  'ditinjau',
  'diputuskan',
  'dilaksanakan',
  'dievaluasi',
];

const LABEL_STATUS_KEPUTUSAN: Record<CatatanKeputusan['status'], string> = {
  ditinjau: 'Ditinjau',
  diputuskan: 'Diputuskan',
  dilaksanakan: 'Dilaksanakan',
  dievaluasi: 'Dievaluasi',
};

const WARNA_STATUS_KEPUTUSAN: Record<CatatanKeputusan['status'], string> = {
  ditinjau: 'border-[#FFCF56] bg-[#FFF2C7] text-[#7A5600]',
  diputuskan: 'border-[#65B9E8] bg-[#E1F3FF] text-[#145882]',
  dilaksanakan: 'border-[#C9BEFF] bg-[#F4F1FF] text-[#3F2E85]',
  dievaluasi: 'border-[#8ED081] bg-[#DDF2D7] text-[#285943]',
};

interface RaporKeputusanClientProps {
  initialCatatan: CatatanKeputusan[];
  initialSupabaseTerkonfigurasi: boolean;
  initialPeringatanDb?: string;
  tanggalDataTerakhir: string;
}

function formatWaktuWib(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(dt) + ' WIB';
}

export function RaporKeputusanClient({
  initialCatatan,
  initialSupabaseTerkonfigurasi,
  initialPeringatanDb,
  tanggalDataTerakhir,
}: RaporKeputusanClientProps) {
  const setPeranDemoStore = useAppStore((s) => s.setPeranDemoAnalis);

  const [catatanList, setCatatanList] = useState<CatatanKeputusan[]>(initialCatatan);
  const [supabaseAktif, setSupabaseAktif] = useState<boolean>(initialSupabaseTerkonfigurasi);
  const [peringatanDb, setPeringatanDb] = useState<string | undefined>(initialPeringatanDb);

  const [sesiAnalis, setSesiAnalis] = useState<boolean>(false);
  const [loadingSesi, setLoadingSesi] = useState<boolean>(false);

  const [komoditasPantau, setKomoditasPantau] = useState<Komoditas>('cabai_merah');
  const [filterStatus, setFilterStatus] = useState<'semua' | CatatanKeputusan['status']>('semua');
  const [selectedId, setSelectedId] = useState<string | null>(initialCatatan[0]?.id ?? null);
  const [formTerbuka, setFormTerbuka] = useState<boolean>(false);

  // State form catat keputusan baru
  const [formKomoditas, setFormKomoditas] = useState<Komoditas>('cabai_merah');
  const [formProvinsiId, setFormProvinsiId] = useState<string>('13');
  const [formJenis, setFormJenis] = useState<JenisTindakan>('fdp');
  const [formVolumeTon, setFormVolumeTon] = useState<number>(24);
  const [formAsalProvinsiId, setFormAsalProvinsiId] = useState<string>('35');
  const [formStatusAwal, setFormStatusAwal] = useState<'ditinjau' | 'diputuskan'>('ditinjau');
  const [formAlasan, setFormAlasan] = useState<string>('');
  const [submittingForm, setSubmittingForm] = useState<boolean>(false);
  const [formPesan, setFormPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);

  // State form append riwayat status
  const [nextStatus, setNextStatus] = useState<CatatanKeputusan['status']>('diputuskan');
  const [nextCatatan, setNextCatatan] = useState<string>('');
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [statusPesan, setStatusPesan] = useState<{ tipe: 'ok' | 'err'; teks: string } | null>(null);

  // Sinkronisasi status cookie sesi demo dari server + pre-fill dari Simulator (/keputusan?catat=1&...)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/sesi-demo')
      .then((res) => res.json() as Promise<{ aktif?: boolean }>)
      .then((json) => {
        if (cancelled) return;
        const aktif = Boolean(json.aktif);
        setSesiAnalis(aktif);
        setPeranDemoStore(aktif);
      })
      .catch(() => {});

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('catat') === '1') {
        const provParam = params.get('provinsi');
        const komParam = params.get('komoditas') as Komoditas | null;
        const jenisParam = params.get('jenis') as JenisTindakan | null;
        const volParam = Number(params.get('volume'));
        const asalParam = params.get('asal');

        const timer = window.setTimeout(() => {
          if (komParam && DAFTAR_KOMODITAS.includes(komParam)) {
            setFormKomoditas(komParam);
          }
          if (provParam) {
            setFormProvinsiId(provParam);
          }
          if (
            jenisParam &&
            (['tanpa_tindakan', 'gpm', 'fdp', 'sphp'] as const).includes(jenisParam)
          ) {
            setFormJenis(jenisParam);
          }
          if (Number.isFinite(volParam) && volParam >= 0) {
            setFormVolumeTon(volParam);
          }
          if (asalParam) {
            setFormAsalProvinsiId(asalParam);
          }
          setFormTerbuka(true);
        }, 0);
        return () => {
          cancelled = true;
          window.clearTimeout(timer);
        };
      }
    }

    return () => {
      cancelled = true;
    };
  }, [setPeranDemoStore]);

  const muatUlangCatatan = useCallback(async () => {
    try {
      const res = await fetch('/api/keputusan', { cache: 'no-store' });
      const json = (await res.json()) as {
        supabaseTerkonfigurasi: boolean;
        catatan: CatatanKeputusan[];
        peringatanDb?: string;
      };
      setCatatanList(json.catatan ?? []);
      setSupabaseAktif(Boolean(json.supabaseTerkonfigurasi));
      setPeringatanDb(json.peringatanDb);
    } catch {
      // biarkan state sebelumnya
    }
  }, []);

  const handleToggleSesiAnalis = async () => {
    setLoadingSesi(true);
    setFormPesan(null);
    setStatusPesan(null);
    try {
      const res = await fetch('/api/sesi-demo', {
        method: sesiAnalis ? 'DELETE' : 'POST',
      });
      const json = (await res.json()) as { aktif?: boolean };
      const aktif = Boolean(json.aktif);
      setSesiAnalis(aktif);
      setPeranDemoStore(aktif);
    } finally {
      setLoadingSesi(false);
    }
  };

  const ringkasanPantau = useMemo(() => getRingkasan(komoditasPantau), [komoditasPantau]);
  const ringkasanForm = useMemo(() => getRingkasan(formKomoditas), [formKomoditas]);
  const petaNamaProvinsi = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of ringkasanPantau) {
      map.set(p.provinsiId, p.nama);
    }
    return map;
  }, [ringkasanPantau]);

  // Peringatan Siaga pada komoditas terpantau yang belum punya catatan keputusan
  const peringatanBelumDitindaklanjuti = useMemo(() => {
    const sudahDicatat = new Set(
      catatanList
        .filter((c) => c.skenario.komoditas === komoditasPantau)
        .map((c) => c.skenario.provinsiId),
    );
    return ringkasanPantau
      .filter((p) => p.risiko === 'siaga' && !sudahDicatat.has(p.provinsiId))
      .map((p) => {
        const umurHari = p.tanggal
          ? Math.max(1, selisihHariKalender(p.tanggal, '2026-12-15'))
          : 1;
        return { prov: p, umurHari };
      });
  }, [ringkasanPantau, catatanList, komoditasPantau]);

  const kandidatAsalFdp = useMemo(
    () => cariKandidatAsalFdp(ringkasanForm, formProvinsiId),
    [ringkasanForm, formProvinsiId],
  );

  const asalFdpValid = useMemo(() => {
    const cocok = kandidatAsalFdp.kandidat.some(
      (k) => k.provinsiId === formAsalProvinsiId && k.provinsiId !== formProvinsiId,
    );
    if (cocok) return formAsalProvinsiId;
    return kandidatAsalFdp.kandidat[0]?.provinsiId ?? (formProvinsiId === '35' ? '33' : '35');
  }, [kandidatAsalFdp.kandidat, formAsalProvinsiId, formProvinsiId]);

  const skenarioPratinjau = useMemo<Skenario>(() => {
    const jenisAman: JenisTindakan =
      formJenis === 'sphp' && formKomoditas !== 'beras' ? 'gpm' : formJenis;
    return {
      jenis: jenisAman,
      provinsiId: formProvinsiId,
      komoditas: formKomoditas,
      tanggal: tanggalDataTerakhir,
      volumeTon: jenisAman === 'tanpa_tindakan' ? 0 : formVolumeTon,
      asalProvinsiId: jenisAman === 'fdp' ? asalFdpValid : undefined,
      elastisitas: { ...ELASTISITAS_ASUMSI_DEFAULT },
      tarifPerTonKm: TARIF_ANGKUT_ASUMSI_DEFAULT,
    };
  }, [
    formJenis,
    formKomoditas,
    formProvinsiId,
    tanggalDataTerakhir,
    formVolumeTon,
    asalFdpValid,
  ]);

  const hasilPratinjau = useMemo(() => simulasikan(skenarioPratinjau), [skenarioPratinjau]);

  const daftarTersaring = useMemo(
    () =>
      filterStatus === 'semua'
        ? catatanList
        : catatanList.filter((c) => c.status === filterStatus),
    [catatanList, filterStatus],
  );

  const catatanAktif =
    daftarTersaring.find((c) => c.id === selectedId) ?? daftarTersaring[0] ?? null;

  const handleSiapkanDariPeringatan = (prov: RingkasanProvinsi) => {
    setFormKomoditas(prov.komoditas);
    setFormProvinsiId(prov.provinsiId);
    setFormJenis(prov.komoditas === 'beras' ? 'sphp' : 'fdp');
    setFormVolumeTon(Math.max(10, Math.round(ASUMSI_KONSUMSI_14H_TON[prov.komoditas] * 0.1)));
    setFormAlasan('');
    setFormPesan(null);
    setFormTerbuka(true);
  };

  const handleSubmitKeputusan = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormPesan(null);
    setSubmittingForm(true);
    try {
      const res = await fetch('/api/keputusan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skenario: skenarioPratinjau,
          alasan: formAlasan,
          statusAwal: formStatusAwal,
        }),
      });
      const json = (await res.json()) as { data?: CatatanKeputusan; error?: string };
      if (!res.ok) {
        setFormPesan({ tipe: 'err', teks: json.error ?? 'Gagal menyimpan catatan keputusan.' });
        return;
      }
      setFormAlasan('');
      setFormPesan({ tipe: 'ok', teks: 'Catatan keputusan (CONTOH) tersimpan ke Supabase.' });
      await muatUlangCatatan();
      if (json.data?.id) {
        setSelectedId(json.data.id);
      }
    } catch {
      setFormPesan({ tipe: 'err', teks: 'Gagal menghubungi endpoint /api/keputusan.' });
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleAppendStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catatanAktif) return;
    setStatusPesan(null);
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/keputusan/${encodeURIComponent(catatanAktif.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          catatan: nextCatatan,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setStatusPesan({ tipe: 'err', teks: json.error ?? 'Gagal menambah riwayat status.' });
        return;
      }
      setNextCatatan('');
      setStatusPesan({
        tipe: 'ok',
        teks: 'Riwayat baru ditambahkan (append-only). Entri lama tetap utuh.',
      });
      await muatUlangCatatan();
    } catch {
      setStatusPesan({ tipe: 'err', teks: 'Gagal menghubungi server untuk memperbarui status.' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header & Saklar Peran Demo */}
      <div className="island-panel flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#DDF2D7] text-[#285943]">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-extrabold text-[#285943]">Rapor Keputusan</h1>
            <StatusBadge status="CONTOH" />
            <span className="inline-flex items-center gap-1 rounded-full border border-[#8ED081] bg-[#DDF2D7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#285943]">
              SDG 16 · Append-Only
            </span>
          </div>
          <p className="max-w-2xl text-sm text-[#527C63]">
            Pantau peringatan Siaga yang belum ditindaklanjuti, catat alasan setiap intervensi, dan
            telusuri riwayat perubahan yang hanya bertambah. Seluruh catatan buatan tim berlabel{' '}
            <strong className="text-[#285943]">CONTOH</strong> (bukan tindakan resmi pemerintah).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loadingSesi}
            onClick={handleToggleSesiAnalis}
            className={`island-btn inline-flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold ${
              sesiAnalis
                ? 'bg-[#42B883] text-white hover:bg-[#38a473]'
                : 'bg-[#FFCF56] text-[#285943] hover:bg-[#ffd978]'
            }`}
          >
            {sesiAnalis ? (
              <>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Peran Demo: Analis Aktif (Matikan)</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Aktifkan Peran Demo Analis</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFormTerbuka((v) => !v)}
            className="island-btn inline-flex items-center gap-1.5 bg-white px-4 py-2.5 text-xs font-extrabold text-[#285943] hover:bg-[#DDF2D7]"
          >
            <PlusCircle className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
            <span>{formTerbuka ? 'Tutup Form' : 'Catat Keputusan'}</span>
          </button>
        </div>
      </div>

      {/* Status Koneksi Supabase (Jujur) */}
      <div
        className={`island-card flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs ${
          supabaseAktif && !peringatanDb
            ? 'border-[#8ED081] bg-[#DDF2D7]/60 text-[#285943]'
            : 'border-[#FFCF56] bg-[#FFF2C7] text-[#7A5600]'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold">
          <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {peringatanDb ??
              'Terhubung ke Supabase PostgreSQL · RLS aktif (publik baca, penulisan khusus server untuk peran demo, riwayat append-only).'}
          </span>
        </div>
        <span className="font-mono text-[10px] font-bold">
          Data harga PIHPS per {formatTanggalIndonesia(tanggalDataTerakhir)} (AKTUAL)
        </span>
      </div>

      {/* Form Catat Keputusan Baru */}
      {formTerbuka && (
        <section className="island-panel space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#E7F3DF] pb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
              <h2 className="text-base font-extrabold text-[#285943]">
                Catat Keputusan Intervensi Baru
              </h2>
              <StatusBadge status="CONTOH" />
            </div>
            {!sesiAnalis && (
              <span className="rounded-full bg-[#FFE5DC] px-3 py-1 text-[11px] font-extrabold text-[#9F3518]">
                Mode Warga (Baca Saja) — aktifkan Peran Demo Analis untuk menyimpan
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitKeputusan} className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-bold text-[#285943]">
                  <span>Komoditas (PIHPS)</span>
                  <select
                    id="form-komoditas"
                    name="komoditas"
                    value={formKomoditas}
                    onChange={(e) => {
                      const nextKom = e.target.value as Komoditas;
                      setFormKomoditas(nextKom);
                      if (formJenis === 'sphp' && nextKom !== 'beras') {
                        setFormJenis('gpm');
                      }
                      setFormVolumeTon(
                        Math.max(10, Math.round(ASUMSI_KONSUMSI_14H_TON[nextKom] * 0.1)),
                      );
                    }}
                    className="w-full rounded-xl border border-[#CFE6C2] bg-[#F7FBEA] px-3 py-2 text-xs font-bold text-[#285943] focus:border-[#42B883] focus:outline-none"
                  >
                    {DAFTAR_KOMODITAS.map((k) => (
                      <option key={k} value={k}>
                        {LABEL_KOMODITAS[k]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-bold text-[#285943]">
                  <span>Provinsi Tujuan (38 BPS)</span>
                  <select
                    id="form-provinsi"
                    name="provinsiId"
                    value={formProvinsiId}
                    onChange={(e) => setFormProvinsiId(e.target.value)}
                    className="w-full rounded-xl border border-[#CFE6C2] bg-[#F7FBEA] px-3 py-2 text-xs font-bold text-[#285943] focus:border-[#42B883] focus:outline-none"
                  >
                    {ringkasanForm.map((p) => (
                      <option key={p.provinsiId} value={p.provinsiId}>
                        {p.nama} ({p.provinsiId}) — {p.risiko.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-xs font-bold text-[#285943]">
                  <span>Jenis Intervensi</span>
                  <select
                    id="form-jenis"
                    name="jenis"
                    value={formJenis}
                    onChange={(e) => setFormJenis(e.target.value as JenisTindakan)}
                    className="w-full rounded-xl border border-[#CFE6C2] bg-[#F7FBEA] px-3 py-2 text-xs font-bold text-[#285943] focus:border-[#42B883] focus:outline-none"
                  >
                    <option value="gpm">GPM (Pasar Murah)</option>
                    <option value="fdp">FDP (Distribusi Antar Wilayah)</option>
                    <option value="sphp" disabled={formKomoditas !== 'beras'}>
                      SPHP {formKomoditas !== 'beras' ? '(Khusus Beras)' : '(Beras)'}
                    </option>
                    <option value="tanpa_tindakan">Tanpa Tindakan (Pemantauan)</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs font-bold text-[#285943]">
                  <span>Volume (ton)</span>
                  <input
                    id="form-volume"
                    name="volumeTon"
                    type="number"
                    min={0}
                    max={ASUMSI_KONSUMSI_14H_TON[formKomoditas]}
                    disabled={formJenis === 'tanpa_tindakan'}
                    value={formJenis === 'tanpa_tindakan' ? 0 : formVolumeTon}
                    onChange={(e) => setFormVolumeTon(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[#CFE6C2] bg-[#F7FBEA] px-3 py-2 font-mono text-xs font-bold text-[#285943] focus:border-[#42B883] focus:outline-none disabled:opacity-50"
                  />
                </label>

                <label className="space-y-1 text-xs font-bold text-[#285943]">
                  <span>Status Awal</span>
                  <select
                    id="form-status-awal"
                    name="statusAwal"
                    value={formStatusAwal}
                    onChange={(e) =>
                      setFormStatusAwal(e.target.value as 'ditinjau' | 'diputuskan')
                    }
                    className="w-full rounded-xl border border-[#CFE6C2] bg-[#F7FBEA] px-3 py-2 text-xs font-bold text-[#285943] focus:border-[#42B883] focus:outline-none"
                  >
                    <option value="ditinjau">Ditinjau</option>
                    <option value="diputuskan">Diputuskan</option>
                  </select>
                </label>
              </div>

              {formJenis === 'fdp' && (
                <label className="block space-y-1 text-xs font-bold text-[#285943]">
                  <span>Provinsi Asal Kandidat FDP</span>
                  <select
                    id="form-asal-fdp"
                    name="asalProvinsiId"
                    value={asalFdpValid}
                    onChange={(e) => setFormAsalProvinsiId(e.target.value)}
                    className="w-full rounded-xl border border-[#FFCF56] bg-[#FFFDF2] px-3 py-2 text-xs font-bold text-[#285943] focus:border-[#42B883] focus:outline-none"
                  >
                    {kandidatAsalFdp.kandidat.map((k) => (
                      <option key={k.provinsiId} value={k.provinsiId}>
                        {k.nama} — {formatRupiah(k.harga)}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] font-medium text-[#7A5600]">{kandidatAsalFdp.catatan}</p>
                </label>
              )}

              <label className="block space-y-1 text-xs font-bold text-[#285943]">
                <span>
                  Alasan Keputusan <span className="text-[#9F3518]">(Wajib, min. 15 karakter)</span>
                </span>
                <textarea
                  id="form-alasan"
                  name="alasan"
                  required
                  minLength={15}
                  rows={3}
                  value={formAlasan}
                  onChange={(e) => setFormAlasan(e.target.value)}
                  placeholder="Tuliskan alasan mengapa skenario ini dipilih atau mengapa opsi lain ditolak..."
                  className="w-full rounded-2xl border border-[#CFE6C2] bg-[#F7FBEA] p-3 text-xs font-medium text-[#285943] placeholder:text-[#527C63]/70 focus:border-[#42B883] focus:outline-none"
                />
              </label>

              {formPesan && (
                <div
                  className={`rounded-2xl p-3 text-xs font-bold ${
                    formPesan.tipe === 'ok'
                      ? 'bg-[#DDF2D7] text-[#285943]'
                      : 'bg-[#FFE5DC] text-[#9F3518]'
                  }`}
                >
                  {formPesan.teks}
                </div>
              )}

              <button
                type="submit"
                disabled={!sesiAnalis || submittingForm || formAlasan.trim().length < 15}
                className="island-btn inline-flex items-center gap-2 bg-[#42B883] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#38a473] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submittingForm ? 'Menyimpan...' : 'Simpan Catatan Keputusan (CONTOH)'}
                </span>
              </button>
            </div>

            {/* Pratinjau Hasil Simulasi Langsung */}
            <div className="space-y-3 rounded-2xl border-2 border-[#42B883] bg-[#DDF2D7]/45 p-4 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#285943]">
                  Pratinjau Perhitungan Model
                </span>
                <div className="flex items-center gap-1">
                  <StatusBadge status="SIMULASI" />
                  <StatusBadge status="ASUMSI" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white p-3">
                  <div className="text-[10px] font-bold text-[#527C63]">Rentang Dampak Harga</div>
                  <div className="mt-0.5 font-mono text-xs font-extrabold text-[#285943]">
                    {hasilPratinjau.perubahanHargaPersen
                      ? `${formatPersen(hasilPratinjau.perubahanHargaPersen.rendah)} s.d. ${formatPersen(hasilPratinjau.perubahanHargaPersen.tinggi)}`
                      : 'Tidak tersedia'}
                  </div>
                </div>
                <div className="rounded-xl bg-white p-3">
                  <div className="text-[10px] font-bold text-[#527C63]">Estimasi Biaya &amp; Waktu</div>
                  <div className="mt-0.5 font-mono text-xs font-extrabold text-[#285943]">
                    {formatRupiah(hasilPratinjau.biayaRupiah)}
                  </div>
                  <div className="text-[10px] text-[#527C63]">
                    {hasilPratinjau.waktuHari !== null ? `~${hasilPratinjau.waktuHari} hari` : '-'}
                    {hasilPratinjau.jarakKm !== null
                      ? ` · ${hasilPratinjau.jarakKm.toLocaleString('id-ID')} km garis lurus`
                      : ''}
                  </div>
                </div>
              </div>

              <ul className="space-y-1 text-[11px] text-[#285943]">
                {hasilPratinjau.asumsi.map((a, idx) => (
                  <li key={idx}>• {a}</li>
                ))}
              </ul>
            </div>
          </form>
        </section>
      )}

      {/* Seksi Peringatan Siaga yang Belum Ditindaklanjuti (SDG 16.7) */}
      <section className="island-card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#FF8A65]" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[#285943]">
              Peringatan Siaga Belum Ditindaklanjuti ({peringatanBelumDitindaklanjuti.length})
            </h2>
            <StatusBadge status="AKTUAL" />
          </div>

          <select
            id="filter-komoditas-pantau"
            name="komoditasPantau"
            aria-label="Pilih komoditas untuk memantau peringatan Siaga"
            value={komoditasPantau}
            onChange={(e) => setKomoditasPantau(e.target.value as Komoditas)}
            className="rounded-full border border-[#CFE6C2] bg-[#F7FBEA] px-3 py-1.5 text-xs font-extrabold text-[#285943] focus:border-[#42B883] focus:outline-none"
          >
            {DAFTAR_KOMODITAS.map((k) => (
              <option key={k} value={k}>
                {LABEL_KOMODITAS[k]}
              </option>
            ))}
          </select>
        </div>

        {peringatanBelumDitindaklanjuti.length === 0 ? (
          <div className="flex items-center gap-2 rounded-2xl bg-[#DDF2D7]/55 p-3.5 text-xs font-bold text-[#285943]">
            <CheckCircle2 className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
            <span>
              Tidak ada peringatan Siaga tanpa catatan keputusan pada komoditas{' '}
              {LABEL_KOMODITAS[komoditasPantau]} per {formatTanggalIndonesia(tanggalDataTerakhir)}.
            </span>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {peringatanBelumDitindaklanjuti.map(({ prov, umurHari }) => (
              <div
                key={prov.provinsiId}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#FFD2C2] bg-[#FFF7F4] p-3.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-[#285943]">{prov.nama}</div>
                      <div className="font-mono text-xs font-bold text-[#9F3518]">
                        {formatRupiah(prov.harga)} ({formatPersen(prov.selisihMedian30h)} vs median)
                      </div>
                    </div>
                    <RiskBadge risiko={prov.risiko} />
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#FFE5DC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9F3518]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>Belum ditindaklanjuti · {umurHari} hari</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSiapkanDariPeringatan(prov)}
                    className="flex-1 rounded-full border border-[#42B883] bg-[#DDF2D7] px-3 py-1.5 text-[11px] font-extrabold text-[#285943] hover:bg-[#c8ecc0]"
                  >
                    Catat Keputusan
                  </button>
                  <Link
                    href={`/peta?provinsi=${prov.provinsiId}&komoditas=${prov.komoditas}`}
                    className="inline-flex items-center gap-1 rounded-full border border-[#CFE6C2] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#285943] hover:bg-[#F7FBEA]"
                  >
                    <MapPin className="h-3 w-3 text-[#42B883]" aria-hidden="true" />
                    <span>Lihat di peta</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Daftar & Detail Rapor Keputusan */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Kolom Kiri: Daftar Catatan */}
        <section className="space-y-3 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#285943]">
              Daftar Keputusan ({daftarTersaring.length})
            </h2>
            <div className="flex flex-wrap gap-1">
              {(['semua', ...STATUS_URUTAN] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition-colors ${
                    filterStatus === st
                      ? 'bg-[#42B883] text-white'
                      : 'bg-white text-[#527C63] hover:bg-[#DDF2D7]'
                  }`}
                >
                  {st === 'semua' ? 'Semua' : LABEL_STATUS_KEPUTUSAN[st]}
                </button>
              ))}
            </div>
          </div>

          {daftarTersaring.length === 0 ? (
            <div className="island-card p-5 text-center text-xs font-semibold text-[#527C63]">
              Belum ada catatan keputusan pada filter ini.
            </div>
          ) : (
            <div className="space-y-2.5">
              {daftarTersaring.map((item) => {
                const aktif = catatanAktif?.id === item.id;
                const namaProv =
                  petaNamaProvinsi.get(item.skenario.provinsiId) ??
                  `BPS ${item.skenario.provinsiId}`;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setStatusPesan(null);
                    }}
                    className={`island-card block w-full space-y-2 p-4 text-left transition-all ${
                      aktif ? 'border-[#42B883] ring-2 ring-[#42B883]/25' : 'hover:bg-[#FAFEF4]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-[#285943]">
                          {namaProv} · {LABEL_KOMODITAS[item.skenario.komoditas]}
                        </div>
                        <div className="text-[11px] font-semibold text-[#527C63]">
                          {LABEL_TINDAKAN[item.skenario.jenis]} ({item.skenario.volumeTon} ton)
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${WARNA_STATUS_KEPUTUSAN[item.status]}`}
                      >
                        {LABEL_STATUS_KEPUTUSAN[item.status]}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-xs text-[#527C63]">{item.alasan}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] font-bold text-[#527C63]">
                      <span>{formatTanggalIndonesia(item.skenario.tanggal)}</span>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={item.label} />
                        <span>{item.riwayat.length} entri riwayat</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Kolom Kanan: Detail Keputusan & Timeline Append-Only */}
        <section className="lg:col-span-7">
          {!catatanAktif ? (
            <div className="island-panel p-8 text-center text-sm font-semibold text-[#527C63]">
              Pilih salah satu catatan di sebelah kiri untuk melihat detail, perkiraan dampak,
              hasil aktual, dan riwayat perubahannya.
            </div>
          ) : (
            <div className="island-panel space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#E7F3DF] pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-[#285943]">
                      {petaNamaProvinsi.get(catatanAktif.skenario.provinsiId) ??
                        `BPS ${catatanAktif.skenario.provinsiId}`}{' '}
                      — {LABEL_KOMODITAS[catatanAktif.skenario.komoditas]}
                    </h2>
                    <StatusBadge status={catatanAktif.label} />
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${WARNA_STATUS_KEPUTUSAN[catatanAktif.status]}`}
                    >
                      {LABEL_STATUS_KEPUTUSAN[catatanAktif.status]}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] font-semibold text-[#527C63]">
                    ID: {catatanAktif.id} · Tindakan: {LABEL_TINDAKAN[catatanAktif.skenario.jenis]}{' '}
                    ({catatanAktif.skenario.volumeTon} ton) · Tanggal:{' '}
                    {formatTanggalIndonesia(catatanAktif.skenario.tanggal)}
                  </p>
                </div>

                <Link
                  href={`/peta?provinsi=${catatanAktif.skenario.provinsiId}&komoditas=${catatanAktif.skenario.komoditas}`}
                  className="island-btn inline-flex items-center gap-1.5 bg-[#42B883] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#38a473]"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lihat di peta</span>
                </Link>
              </div>

              {/* Alasan Keputusan */}
              <div className="space-y-1 rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-4">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#527C63]">
                  Alasan Keputusan
                </div>
                <p className="text-sm leading-relaxed text-[#285943]">{catatanAktif.alasan}</p>
              </div>

              {/* Perbandingan Perkiraan (SIMULASI) vs Hasil Aktual Tercatat (AKTUAL) */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#BDE2FA] bg-[#E1F3FF]/50 p-3.5">
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-[#145882]">
                    <span>Perkiraan Dampak</span>
                    <StatusBadge status="SIMULASI" />
                  </div>
                  <div className="mt-1 font-mono text-sm font-extrabold text-[#285943]">
                    {catatanAktif.hasil.perubahanHargaPersen
                      ? `${formatPersen(catatanAktif.hasil.perubahanHargaPersen.rendah)} s.d. ${formatPersen(catatanAktif.hasil.perubahanHargaPersen.tinggi)}`
                      : 'Tidak berlaku'}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3.5">
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-[#527C63]">
                    <span>Estimasi Biaya</span>
                    <StatusBadge status="ASUMSI" />
                  </div>
                  <div className="mt-1 font-mono text-sm font-extrabold text-[#285943]">
                    {formatRupiah(catatanAktif.hasil.biayaRupiah)}
                  </div>
                  {catatanAktif.hasil.jarakKm !== null && (
                    <div className="text-[10px] text-[#527C63]">
                      ~{catatanAktif.hasil.jarakKm.toLocaleString('id-ID')} km garis lurus
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#8ED081] bg-[#DDF2D7]/55 p-3.5">
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-[#285943]">
                    <span>Harga Tercatat Setelah T</span>
                    <StatusBadge status="AKTUAL" />
                  </div>
                  <div className="mt-1 font-mono text-sm font-extrabold text-[#285943]">
                    {catatanAktif.hasilAktualPersen === null
                      ? 'Belum ada data setelah T'
                      : formatPersen(catatanAktif.hasilAktualPersen)}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-snug text-[#527C63]">
                    Perubahan tercatat di PIHPS — <strong>bukan bukti kausal dampak tindakan</strong>.
                  </div>
                </div>
              </div>

              {/* Asumsi & Risiko Skenario */}
              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E7F3DF] bg-white p-3.5">
                  <div className="mb-1.5 text-[11px] font-extrabold text-[#285943]">
                    Asumsi Terbuka
                  </div>
                  <ul className="space-y-1 text-[11px] text-[#527C63]">
                    {catatanAktif.hasil.asumsi.map((a, idx) => (
                      <li key={idx}>• {a}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-[#FFE0D4] bg-[#FFF8F5] p-3.5">
                  <div className="mb-1.5 text-[11px] font-extrabold text-[#9F3518]">
                    Risiko Pelaksanaan
                  </div>
                  <ul className="space-y-1 text-[11px] text-[#7A3520]">
                    {catatanAktif.hasil.risiko.map((r, idx) => (
                      <li key={idx}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Riwayat Perubahan Append-Only */}
              <div className="space-y-3 border-t-2 border-[#E7F3DF] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#285943]">
                    <History className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
                    <span>Riwayat Perubahan (Append-Only)</span>
                  </h3>
                  <span className="text-[10px] font-bold text-[#527C63]">
                    Entri lama tidak dapat diedit atau dihapus
                  </span>
                </div>

                <ol className="space-y-2.5 border-l-2 border-[#8ED081] pl-4">
                  {catatanAktif.riwayat.map((entry, idx) => (
                    <li key={`${entry.waktu}-${idx}`} className="relative space-y-0.5">
                      <span
                        className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#42B883]"
                        aria-hidden="true"
                      />
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-extrabold uppercase text-[#285943]">
                          {entry.status}
                        </span>
                        <span className="font-mono text-[10px] text-[#527C63]">
                          {formatWaktuWib(entry.waktu)}
                        </span>
                      </div>
                      <p className="text-xs text-[#285943]">{entry.catatan}</p>
                    </li>
                  ))}
                </ol>

                {/* Form Tambah Riwayat Status (hanya Analis Demo) */}
                <form
                  onSubmit={handleAppendStatus}
                  className="space-y-2.5 rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3.5"
                >
                  <div className="text-xs font-extrabold text-[#285943]">
                    Tambah Pembaruan Status (Hanya Menambah Riwayat)
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <select
                      id="riwayat-status-baru"
                      name="nextStatus"
                      aria-label="Pilih status keputusan baru"
                      value={nextStatus}
                      onChange={(e) =>
                        setNextStatus(e.target.value as CatatanKeputusan['status'])
                      }
                      className="rounded-xl border border-[#CFE6C2] bg-white px-3 py-2 text-xs font-bold text-[#285943] focus:border-[#42B883] focus:outline-none"
                    >
                      {STATUS_URUTAN.map((st) => (
                        <option key={st} value={st}>
                          {LABEL_STATUS_KEPUTUSAN[st]}
                        </option>
                      ))}
                    </select>
                    <input
                      id="riwayat-catatan-baru"
                      name="nextCatatan"
                      aria-label="Catatan tindak lanjut riwayat baru"
                      type="text"
                      required
                      minLength={8}
                      value={nextCatatan}
                      onChange={(e) => setNextCatatan(e.target.value)}
                      placeholder="Catatan tindak lanjut (min. 8 karakter)..."
                      className="rounded-xl border border-[#CFE6C2] bg-white px-3 py-2 text-xs font-medium text-[#285943] focus:border-[#42B883] focus:outline-none sm:col-span-2"
                    />
                  </div>

                  {statusPesan && (
                    <div
                      className={`rounded-xl px-3 py-2 text-xs font-bold ${
                        statusPesan.tipe === 'ok'
                          ? 'bg-[#DDF2D7] text-[#285943]'
                          : 'bg-[#FFE5DC] text-[#9F3518]'
                      }`}
                    >
                      {statusPesan.teks}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!sesiAnalis || updatingStatus || nextCatatan.trim().length < 8}
                    className="island-btn inline-flex items-center gap-1.5 bg-[#42B883] px-4 py-1.5 text-xs font-extrabold text-white hover:bg-[#38a473] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>
                      {updatingStatus
                        ? 'Menambahkan...'
                        : sesiAnalis
                          ? 'Tambah Entri Riwayat'
                          : 'Aktifkan Peran Demo Analis untuk Menambah'}
                    </span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
