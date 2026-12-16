'use client';

import { useState } from 'react';
import {
  Building2,
  ExternalLink,
  FileText,
  Radio,
  RefreshCw,
} from 'lucide-react';
import type { Komoditas } from '@/lib/types';
import { formatPersen, formatRupiah, formatTanggalIndonesia } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface PihpsLiveResult {
  key: string;
  loading: boolean;
  tersedia?: boolean;
  mode?: 'live' | 'snapshot_fallback' | 'tanpa_data';
  sumber?: string;
  urlSumber?: string;
  hargaLive?: number | null;
  tanggalLive?: string | null;
  hargaSnapshot?: number | null;
  tanggalSnapshot?: string | null;
  selisihSnapshotRupiah?: number | null;
  selisihSnapshotPersen?: number | null;
  pesan?: string | null;
}

interface BpsIndikatorItem {
  id: string;
  judul: string;
  nilai: string;
  satuan: string;
  periode: string;
}

interface BpsBrsItem {
  id: string;
  judul: string;
  tanggalRilis: string;
  pdfUrl: string | null;
}

interface BpsSupportResult {
  key: string;
  loading: boolean;
  tersedia?: boolean;
  terkonfigurasi?: boolean;
  sumber?: string;
  urlPortal?: string;
  domainBps?: string;
  cakupan?: string;
  indikator?: BpsIndikatorItem[];
  brs?: BpsBrsItem[];
  pesan?: string | null;
}

interface OfficialSupportDataCardProps {
  provinsiId: string;
  namaProvinsi: string;
  komoditas: Komoditas;
}

export function OfficialSupportDataCard({
  provinsiId,
  namaProvinsi,
  komoditas,
}: OfficialSupportDataCardProps) {
  const [pihpsState, setPihpsState] = useState<PihpsLiveResult | null>(null);
  const [bpsState, setBpsState] = useState<BpsSupportResult | null>(null);

  const pihpsKey = `${provinsiId}:${komoditas}`;
  const bpsKey = provinsiId;

  const activePihps = pihpsState && pihpsState.key === pihpsKey ? pihpsState : null;
  const activeBps = bpsState && bpsState.key === bpsKey ? bpsState : null;

  const handleCekPihpsLive = async () => {
    const key = pihpsKey;
    setPihpsState({ key, loading: true });
    try {
      const res = await fetch(
        `/api/pihps-live?komoditas=${encodeURIComponent(komoditas)}&provinsiId=${encodeURIComponent(provinsiId)}`,
      );
      const json = (await res.json()) as Omit<PihpsLiveResult, 'key' | 'loading'>;
      setPihpsState({ key, loading: false, ...json });
    } catch {
      setPihpsState({
        key,
        loading: false,
        tersedia: false,
        mode: 'snapshot_fallback',
        pesan: 'Gagal menghubungi endpoint /api/pihps-live. Data snapshot tetap tersedia.',
      });
    }
  };

  const handleCekBps = async () => {
    const key = bpsKey;
    setBpsState({ key, loading: true });
    try {
      const res = await fetch(
        `/api/bps-pendukung?provinsiId=${encodeURIComponent(provinsiId)}`,
      );
      const json = (await res.json()) as Omit<BpsSupportResult, 'key' | 'loading'>;
      setBpsState({ key, loading: false, ...json });
    } catch {
      setBpsState({
        key,
        loading: false,
        tersedia: false,
        terkonfigurasi: false,
        pesan: 'Gagal menghubungi endpoint /api/bps-pendukung.',
      });
    }
  };

  return (
    <div className="space-y-2.5 rounded-2xl border border-[#BDE2FA] bg-[#E1F3FF]/55 p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#145882]">
          <Radio className="h-3.5 w-3.5 text-[#145882]" aria-hidden="true" />
          <span>Data Pendukung Resmi</span>
        </h2>
        <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-[#145882]">
          PIHPS Live · BPS
        </span>
      </div>

      {/* Tombol pemicu on-demand agar tidak membebani muat awal peta */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={handleCekPihpsLive}
          disabled={Boolean(activePihps?.loading)}
          className="inline-flex items-center justify-center gap-1 rounded-full border border-[#65B9E8] bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#145882] transition-colors hover:bg-[#D4EEFC] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3 w-3 ${activePihps?.loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Cek PIHPS Live</span>
        </button>

        <button
          type="button"
          onClick={handleCekBps}
          disabled={Boolean(activeBps?.loading)}
          className="inline-flex items-center justify-center gap-1 rounded-full border border-[#8ED081] bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#285943] transition-colors hover:bg-[#DDF2D7] disabled:opacity-50"
        >
          <Building2 className="h-3 w-3" aria-hidden="true" />
          <span>Cek WebAPI BPS</span>
        </button>
      </div>

      {/* Hasil Live Check PIHPS BI */}
      {activePihps && (
        <div className="space-y-1.5 rounded-xl border border-[#BDE2FA] bg-white p-2.5 text-[11px]">
          {activePihps.loading ? (
            <p className="font-semibold text-[#145882]">
              Memeriksa harga terbaru {namaProvinsi} di portal PIHPS BI...
            </p>
          ) : activePihps.tersedia && activePihps.hargaLive !== null && activePihps.hargaLive !== undefined ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-extrabold text-[#145882]">PIHPS Bank Indonesia (Live)</span>
                <StatusBadge status="AKTUAL" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-sm font-extrabold text-[#285943]">
                  {formatRupiah(activePihps.hargaLive)}
                </span>
                <span className="text-[10px] font-bold text-[#527C63]">
                  per {formatTanggalIndonesia(activePihps.tanggalLive ?? null)}
                </span>
              </div>
              {activePihps.selisihSnapshotRupiah !== null &&
                activePihps.selisihSnapshotRupiah !== undefined && (
                  <p className="text-[10px] text-[#527C63]">
                    vs snapshot ({formatTanggalIndonesia(activePihps.tanggalSnapshot ?? null)}):{' '}
                    <strong className="text-[#285943]">
                      {activePihps.selisihSnapshotRupiah === 0
                        ? 'Tidak berubah (Rp 0)'
                        : `${activePihps.selisihSnapshotRupiah > 0 ? '+' : ''}${formatRupiah(activePihps.selisihSnapshotRupiah)} (${formatPersen(activePihps.selisihSnapshotPersen ?? null)})`}
                    </strong>
                  </p>
                )}
              {activePihps.urlSumber && (
                <a
                  href={activePihps.urlSumber}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#145882] underline"
                >
                  <span>Portal PIHPS BI</span>
                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                </a>
              )}
            </>
          ) : (
            <div className="space-y-1 text-[10px] text-[#527C63]">
              <div className="font-extrabold text-[#145882]">PIHPS Live (Fallback Snapshot)</div>
              <p className="leading-snug">{activePihps.pesan}</p>
            </div>
          )}
        </div>
      )}

      {/* Hasil Data Pendukung WebAPI BPS */}
      {activeBps && (
        <div className="space-y-1.5 rounded-xl border border-[#D5EAC9] bg-white p-2.5 text-[11px]">
          {activeBps.loading ? (
            <p className="font-semibold text-[#285943]">
              Mengambil indikator strategis &amp; BRS BPS untuk {namaProvinsi}...
            </p>
          ) : activeBps.tersedia ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-extrabold text-[#285943]">
                  WebAPI BPS ({activeBps.domainBps})
                </span>
                <StatusBadge status="AKTUAL" />
              </div>
              <p className="text-[10px] font-semibold text-[#527C63]">{activeBps.cakupan}</p>

              {activeBps.indikator && activeBps.indikator.length > 0 && (
                <ul className="space-y-1 border-t border-[#E7F3DF] pt-1.5 text-[10px]">
                  {activeBps.indikator.map((ind) => (
                    <li key={ind.id} className="flex items-start justify-between gap-2">
                      <span className="text-[#527C63]">{ind.judul}</span>
                      <span className="shrink-0 font-mono font-extrabold text-[#285943]">
                        {ind.nilai} {ind.satuan}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {activeBps.brs && activeBps.brs.length > 0 && (
                <div className="space-y-1 border-t border-[#E7F3DF] pt-1.5">
                  <div className="text-[10px] font-extrabold text-[#285943]">
                    Berita Resmi Statistik (BRS) Terbaru
                  </div>
                  {activeBps.brs.map((item) => (
                    <div key={item.id} className="flex items-start gap-1.5 text-[10px]">
                      <FileText className="mt-0.5 h-3 w-3 shrink-0 text-[#42B883]" aria-hidden="true" />
                      <div className="min-w-0">
                        {item.pdfUrl ? (
                          <a
                            href={item.pdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-[#145882] underline"
                          >
                            {item.judul}
                          </a>
                        ) : (
                          <span className="font-semibold text-[#285943]">{item.judul}</span>
                        )}
                        {item.tanggalRilis && (
                          <div className="text-[9px] text-[#527C63]">{item.tanggalRilis}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-1 text-[10px] text-[#527C63]">
              <div className="flex items-center justify-between gap-1 font-extrabold text-[#285943]">
                <span>WebAPI BPS (Domain {activeBps.domainBps ?? `${provinsiId}00`})</span>
                <span className="rounded-full bg-[#FFF2C7] px-1.5 py-0.5 text-[9px] text-[#7A5600]">
                  Opsional
                </span>
              </div>
              <p className="leading-snug">{activeBps.pesan}</p>
              {activeBps.urlPortal && !activeBps.terkonfigurasi && (
                <a
                  href={activeBps.urlPortal}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#145882] underline"
                >
                  <span>Daftar API Key gratis di webapi.bps.go.id</span>
                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
