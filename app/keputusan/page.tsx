import Link from 'next/link';
import { ClipboardCheck, MapPin } from 'lucide-react';
import { FIXTURE_CATATAN_KEPUTUSAN } from '@/lib/data/fixtures';
import { formatRupiah, LABEL_KOMODITAS, LABEL_TINDAKAN } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function KeputusanPage() {
  const contoh = FIXTURE_CATATAN_KEPUTUSAN[0];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#DDF2D7] text-[#285943]">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-extrabold text-[#285943]">Rapor Keputusan</h1>
          <StatusBadge status="CONTOH" />
        </div>
        <p className="text-sm text-[#527C63]">
          Catatan tindak lanjut atas peringatan siaga beserta alasan, perkiraan dampak, dan riwayat
          perubahan yang hanya bertambah (append-only) untuk akuntabilitas publik.
        </p>
      </div>

      <div className="island-card border-[#FFCF56] bg-[#FFF2C7] p-4 text-sm text-[#7A5600]">
        <strong>Status pengerjaan:</strong> Antarmuka lengkap Rapor Keputusan dan penyimpanan ke
        Supabase PostgreSQL <strong>sedang dikerjakan</strong> pada Jalur B2. Di bawah ini hanya
        ditampilkan satu contoh struktur data fixture.
      </div>

      {contoh && (
        <section className="island-panel space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#E7F3DF] pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#285943]">
                  {LABEL_TINDAKAN[contoh.skenario.jenis]} —{' '}
                  {LABEL_KOMODITAS[contoh.skenario.komoditas]}
                </h2>
                <StatusBadge status={contoh.label} />
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#527C63]">
                ID: {contoh.id} · Kode Provinsi BPS {contoh.skenario.provinsiId} · Status:{' '}
                <span className="font-extrabold text-[#42B883]">{contoh.status}</span>
              </p>
            </div>
            <Link
              href={`/peta?provinsi=${contoh.skenario.provinsiId}`}
              className="island-btn inline-flex items-center gap-1.5 bg-[#42B883] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#38a473]"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lihat di peta</span>
            </Link>
          </div>

          <p className="text-sm font-medium text-[#285943]">{contoh.alasan}</p>

          <div className="grid gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3.5">
              <div className="font-bold text-[#527C63]">Volume Rencana</div>
              <div className="mt-1 font-mono text-sm font-extrabold text-[#285943]">
                {contoh.skenario.volumeTon} ton
              </div>
            </div>
            <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3.5">
              <div className="font-bold text-[#527C63]">Estimasi Biaya</div>
              <div className="mt-1 font-mono text-sm font-extrabold text-[#285943]">
                {formatRupiah(contoh.hasil.biayaRupiah)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3.5">
              <div className="font-bold text-[#527C63]">Hasil Aktual Tercatat</div>
              <div className="mt-1 font-mono text-sm font-extrabold text-[#285943]">
                {contoh.hasilAktualPersen === null ? 'Belum dievaluasi' : `${contoh.hasilAktualPersen}%`}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
