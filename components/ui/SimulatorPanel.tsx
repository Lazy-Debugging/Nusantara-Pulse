'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ClipboardCheck, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import type {
  HasilSimulasi,
  JenisTindakan,
  Komoditas,
  RingkasanProvinsi,
  Skenario,
} from '@/lib/types';
import { formatPersen, formatRupiah, LABEL_KOMODITAS, LABEL_TINDAKAN } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  getKandidatAsalFdp,
  getKonsumsiDefaultTon,
  jalankanSimulasiMurni,
  OPSI_TINDAKAN_SIMULATOR,
} from '@/components/scene/data/timeMachineHelper';

export interface SavedScenarioItem {
  id: string;
  skenario: Skenario;
  hasil: HasilSimulasi;
  asalNama?: string;
}

interface SimulatorPanelProps {
  provinsi: RingkasanProvinsi;
  komoditas: Komoditas;
  tanggalAktif: string;
  semuaProvinsi: RingkasanProvinsi[];
  draft: Skenario;
  konsumsiTon: number;
  savedScenarios: SavedScenarioItem[];
  activeSavedId: string | null;
  onChangeDraft: (next: Skenario) => void;
  onChangeKonsumsiTon: (ton: number) => void;
  onSaveScenario: (item: SavedScenarioItem) => void;
  onSelectSaved: (id: string | null) => void;
  onRemoveSaved: (id: string) => void;
}

export function SimulatorPanel({
  provinsi,
  komoditas,
  tanggalAktif,
  semuaProvinsi,
  draft,
  konsumsiTon,
  savedScenarios,
  activeSavedId,
  onChangeDraft,
  onChangeKonsumsiTon,
  onSaveScenario,
  onSelectSaved,
  onRemoveSaved,
}: SimulatorPanelProps) {
  const kandidatAsal = useMemo(
    () => getKandidatAsalFdp(provinsi.provinsiId, semuaProvinsi),
    [provinsi.provinsiId, semuaProvinsi],
  );

  const hasilDraft = useMemo(
    () => jalankanSimulasiMurni(draft, konsumsiTon),
    [draft, konsumsiTon],
  );

  const maxVolume = Math.max(10, konsumsiTon);
  const asalTerpilih = kandidatAsal.find((p) => p.provinsiId === draft.asalProvinsiId);
  const savedAktif = savedScenarios.find((s) => s.id === activeSavedId) ?? null;
  const hasilTampil = savedAktif?.hasil ?? hasilDraft;
  const skenarioUntukRapor = savedAktif?.skenario ?? draft;
  const raporHref = `/keputusan?catat=1&provinsi=${skenarioUntukRapor.provinsiId}&komoditas=${skenarioUntukRapor.komoditas}&jenis=${skenarioUntukRapor.jenis}&volume=${skenarioUntukRapor.volumeTon}${
    skenarioUntukRapor.jenis === 'fdp' && skenarioUntukRapor.asalProvinsiId
      ? `&asal=${skenarioUntukRapor.asalProvinsiId}`
      : ''
  }`;

  const handleJenisChange = (jenis: JenisTindakan) => {
    if (jenis === 'sphp' && komoditas !== 'beras') return;
    onSelectSaved(null);
    onChangeDraft({
      ...draft,
      jenis,
      asalProvinsiId:
        jenis === 'fdp'
          ? (draft.asalProvinsiId ?? kandidatAsal[0]?.provinsiId ?? '35')
          : undefined,
      volumeTon: jenis === 'tanpa_tindakan' ? 0 : Math.max(10, draft.volumeTon || 25),
    });
  };

  const handleTambahBandingkan = () => {
    if (savedScenarios.length >= 3) return;
    const id = `sken-${Date.now()}`;
    onSaveScenario({
      id,
      skenario: { ...draft, tanggal: tanggalAktif },
      hasil: hasilDraft,
      asalNama: asalTerpilih?.nama,
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#BDE2FA] bg-[#E1F3FF]/70 p-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#145882]">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Model Elastisitas Ilustratif</span>
        </div>
        <div className="flex items-center gap-1">
          <StatusBadge status="SIMULASI" />
          <StatusBadge status="ASUMSI" />
        </div>
      </div>

      {/* Pilih Jenis Intervensi */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-extrabold uppercase tracking-wide text-[#527C63]">
          Instrumen Kebijakan
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {OPSI_TINDAKAN_SIMULATOR.map((opsi) => {
            const disabled = opsi.jenis === 'sphp' && komoditas !== 'beras';
            const aktif = draft.jenis === opsi.jenis;
            return (
              <button
                key={opsi.jenis}
                type="button"
                disabled={disabled}
                onClick={() => handleJenisChange(opsi.jenis)}
                title={disabled ? 'SPHP hanya tersedia untuk komoditas beras' : opsi.label}
                className={`rounded-xl border-2 px-2.5 py-2 text-left text-xs font-extrabold transition-colors ${
                  aktif
                    ? 'border-[#285943] bg-[#42B883] text-white'
                    : disabled
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                      : 'border-[#D5EAC9] bg-[#F7FBEA] text-[#285943] hover:bg-[#DDF2D7]'
                }`}
              >
                <div>{opsi.singkat}</div>
                <div className={`text-[9px] font-semibold ${aktif ? 'text-white/90' : 'text-[#527C63]'}`}>
                  {disabled ? 'Khusus Beras' : opsi.jenis === 'fdp' ? 'Antar Wilayah' : opsi.jenis === 'gpm' ? 'Pasar Murah' : opsi.jenis === 'sphp' ? 'Stok Beras' : 'Tanpa Aksi'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Parameter Volume */}
      {draft.jenis !== 'tanpa_tindakan' && (
        <div className="space-y-1.5 rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3">
          <div className="flex items-center justify-between text-xs font-bold text-[#285943]">
            <span>Volume Intervensi</span>
            <span className="font-mono font-extrabold">{draft.volumeTon} ton</span>
          </div>
          <input
            type="range"
            min={0}
            max={maxVolume}
            step={komoditas === 'beras' ? 25 : 2}
            value={Math.min(draft.volumeTon, maxVolume)}
            aria-label="Volume intervensi dalam ton"
            onChange={(e) => {
              onSelectSaved(null);
              onChangeDraft({
                ...draft,
                volumeTon: Math.max(0, Math.min(maxVolume, Number(e.target.value))),
              });
            }}
            className="h-2 w-full cursor-pointer accent-[#42B883]"
          />
          <div className="flex justify-between text-[10px] text-[#527C63]">
            <span>0 ton</span>
            <span>Maks. {maxVolume.toLocaleString('id-ID')} ton (batas konsumsi)</span>
          </div>
        </div>
      )}

      {/* Daerah Asal FDP */}
      {draft.jenis === 'fdp' && (
        <div className="space-y-1.5 rounded-2xl border border-[#FFCF56] bg-[#FFF2C7]/60 p-3">
          <label
            htmlFor="asal-fdp-select"
            className="block text-[11px] font-extrabold text-[#7A5600]"
          >
            Provinsi Asal Pasokan (FDP)
          </label>
          <select
            id="asal-fdp-select"
            value={draft.asalProvinsiId ?? ''}
            onChange={(e) => {
              onSelectSaved(null);
              onChangeDraft({ ...draft, asalProvinsiId: e.target.value });
            }}
            className="w-full rounded-xl border border-[#E7C254] bg-white px-2.5 py-1.5 text-xs font-bold text-[#285943] focus:border-[#42B883] focus:outline-none"
          >
            {kandidatAsal.map((k) => (
              <option key={k.provinsiId} value={k.provinsiId}>
                {k.nama} ({formatRupiah(k.harga)})
              </option>
            ))}
          </select>
          <p className="text-[10px] leading-snug text-[#7A5600]">
            Kandidat dipilih dari harga lebih rendah — pendekatan harga, bukan bukti surplus stok.
          </p>
        </div>
      )}

      {/* Asumsi Terbuka yang Bisa Diubah Pengguna */}
      <details className="rounded-2xl border border-[#D5EAC9] bg-white p-3">
        <summary className="flex cursor-pointer items-center justify-between text-[11px] font-extrabold text-[#285943]">
          <span>Ubah Asumsi Model (Elastisitas, Konsumsi, Tarif)</span>
          <StatusBadge status="ASUMSI" />
        </summary>
        <div className="mt-2.5 space-y-2 text-[11px]">
          <div className="grid grid-cols-3 gap-1.5">
            {(['rendah', 'tengah', 'tinggi'] as const).map((tier) => (
              <label key={tier} className="space-y-0.5 text-[#527C63]">
                <span className="capitalize">Elast. {tier}</span>
                <input
                  type="number"
                  step="0.1"
                  max="-0.1"
                  min="-2.0"
                  value={draft.elastisitas[tier]}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val) || val >= 0) return;
                    onSelectSaved(null);
                    onChangeDraft({
                      ...draft,
                      elastisitas: { ...draft.elastisitas, [tier]: val },
                    });
                  }}
                  className="w-full rounded-lg border border-[#CFE6C2] bg-[#F7FBEA] px-2 py-1 font-mono text-xs font-bold text-[#285943]"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-0.5 text-[#527C63]">
              <span>Konsumsi 14H (ton)</span>
              <input
                type="number"
                min={10}
                step={10}
                value={konsumsiTon}
                onChange={(e) => {
                  const v = Math.max(10, Number(e.target.value) || getKonsumsiDefaultTon(komoditas));
                  onChangeKonsumsiTon(v);
                }}
                className="w-full rounded-lg border border-[#CFE6C2] bg-[#F7FBEA] px-2 py-1 font-mono text-xs font-bold text-[#285943]"
              />
            </label>

            <label className="space-y-0.5 text-[#527C63]">
              <span>Tarif Rp/ton/km</span>
              <input
                type="number"
                min={100}
                step={100}
                value={draft.tarifPerTonKm}
                onChange={(e) => {
                  const v = Math.max(0, Number(e.target.value) || 0);
                  onSelectSaved(null);
                  onChangeDraft({ ...draft, tarifPerTonKm: v });
                }}
                className="w-full rounded-lg border border-[#CFE6C2] bg-[#F7FBEA] px-2 py-1 font-mono text-xs font-bold text-[#285943]"
              />
            </label>
          </div>
        </div>
      </details>

      {/* Hasil Simulasi Aktif */}
      <div className="space-y-2 rounded-2xl border-2 border-[#42B883] bg-[#DDF2D7]/55 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold text-[#285943]">
            Hasil Skenario Aktif ({LABEL_KOMODITAS[komoditas]})
          </span>
          <StatusBadge status="SIMULASI" />
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-white p-2">
            <div className="text-[10px] font-bold text-[#527C63]">Rentang Dampak Harga</div>
            <div className="font-mono text-xs font-extrabold text-[#285943]">
              {hasilTampil.perubahanHargaPersen
                ? `${formatPersen(hasilTampil.perubahanHargaPersen.rendah)} s.d. ${formatPersen(hasilTampil.perubahanHargaPersen.tinggi)}`
                : 'Tidak berlaku'}
            </div>
          </div>
          <div className="rounded-xl bg-white p-2">
            <div className="text-[10px] font-bold text-[#527C63]">Estimasi Biaya &amp; Waktu</div>
            <div className="font-mono text-xs font-extrabold text-[#285943]">
              {formatRupiah(hasilTampil.biayaRupiah)}
            </div>
            <div className="text-[10px] text-[#527C63]">
              {hasilTampil.waktuHari !== null ? `~${hasilTampil.waktuHari} hari` : '-'}
              {hasilTampil.jarakKm ? ` · ${hasilTampil.jarakKm} km (garis lurus)` : ''}
            </div>
          </div>
        </div>

        <ul className="space-y-0.5 text-[10px] text-[#285943]">
          {hasilTampil.asumsi.map((a, i) => (
            <li key={i}>• {a}</li>
          ))}
        </ul>

        {hasilTampil.risiko.length > 0 && (
          <div className="rounded-xl border border-[#FFD2C2] bg-[#FFF7F4] p-2 text-[10px] text-[#7A3520]">
            <div className="mb-0.5 font-extrabold text-[#9F3518]">Risiko &amp; Batasan</div>
            <ul className="space-y-0.5">
              {hasilTampil.risiko.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 gap-1.5">
          <button
            type="button"
            disabled={savedScenarios.length >= 3}
            onClick={handleTambahBandingkan}
            className="flex w-full items-center justify-center gap-1.5 rounded-full border-2 border-[#285943] bg-[#FFCF56] px-3 py-1.5 text-xs font-extrabold text-[#285943] hover:bg-[#ffd975] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {savedScenarios.length >= 3
                ? 'Batas 3 Skenario Tercapai'
                : `Bandingkan Skenario (${savedScenarios.length}/3)`}
            </span>
          </button>

          <Link
            href={raporHref}
            className="flex w-full items-center justify-center gap-1.5 rounded-full border-2 border-[#285943] bg-[#42B883] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#38a473]"
          >
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Catat Keputusan di Rapor →</span>
          </Link>
        </div>
      </div>

      {/* Perbandingan Maksimal 3 Skenario Berdampingan */}
      {savedScenarios.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-extrabold text-[#285943]">
            <span>Perbandingan Skenario ({savedScenarios.length}/3)</span>
            <StatusBadge status="SIMULASI" />
          </div>
          <div className="grid gap-2">
            {savedScenarios.map((item, idx) => {
              const terpilih = activeSavedId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (terpilih) {
                      onSelectSaved(null);
                    } else {
                      onSelectSaved(item.id);
                      onChangeDraft({ ...item.skenario });
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border-2 p-2.5 text-[11px] transition-colors ${
                    terpilih
                      ? 'border-[#42B883] bg-[#DDF2D7]/60'
                      : 'border-[#D5EAC9] bg-white hover:bg-[#F7FBEA]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-extrabold text-[#285943]">
                      #{idx + 1} {LABEL_TINDAKAN[item.skenario.jenis]} ({item.skenario.volumeTon}t)
                    </div>
                    <button
                      type="button"
                      aria-label="Hapus skenario"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveSaved(item.id);
                      }}
                      className="text-[#9F3518] hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-[#527C63]">
                    <span>
                      Dampak:{' '}
                      <strong className="text-[#285943]">
                        {item.hasil.perubahanHargaPersen
                          ? `${formatPersen(item.hasil.perubahanHargaPersen.rendah)}..${formatPersen(item.hasil.perubahanHargaPersen.tinggi)}`
                          : '-'}
                      </strong>
                    </span>
                    <span>
                      Biaya: <strong className="text-[#285943]">{formatRupiah(item.hasil.biayaRupiah)}</strong>
                    </span>
                    {item.hasil.waktuHari !== null && <span>{item.hasil.waktuHari}h</span>}
                  </div>
                  {item.asalNama && (
                    <div className="mt-0.5 text-[10px] text-[#7A5600]">
                      Asal FDP: {item.asalNama} ({item.hasil.jarakKm ?? '-'} km garis lurus)
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
