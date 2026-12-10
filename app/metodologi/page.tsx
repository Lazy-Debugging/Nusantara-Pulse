import { BookOpen } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function MetodologiPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#E1F3FF] text-[#145882]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-extrabold text-[#285943]">Data dan Metodologi</h1>
        </div>
        <p className="text-sm text-[#527C63]">
          Keterbukaan sumber data, rumus peringatan, hasil uji prakiraan, dan keterbatasan model.
        </p>
      </div>

      <div className="island-card border-[#FFCF56] bg-[#FFF2C7] p-4 text-sm text-[#7A5600]">
        <strong>Status pengerjaan:</strong> Halaman Data dan Metodologi lengkap beserta hasil uji
        MAPE aktual <strong>sedang dikerjakan</strong> pada Jalur B1 dan B2.
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="island-card space-y-2 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#285943]">Sumber Data Rencana</h2>
            <StatusBadge status="AKTUAL" />
          </div>
          <p className="text-sm leading-relaxed text-[#527C63]">
            Data harga pangan tingkat provinsi (pasar tradisional, hari kerja) akan diambil dari
            PIHPS Nasional Bank Indonesia dan dibersihkan ke berkas snapshot statis pada tahap B1.
            Saat ini pada Phase 1, aplikasi masih memakai fixture berlabel{' '}
            <StatusBadge status="CONTOH" />.
          </p>
        </section>

        <section className="island-card space-y-2 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#285943]">Aturan Ambang Peringatan</h2>
            <StatusBadge status="ASUMSI" />
          </div>
          <ul className="space-y-1 text-sm text-[#527C63]">
            <li>• Siaga: selisih terhadap median 30 hari ≥ 10% (atau di atas HET/HAP bila tersedia).</li>
            <li>• Waspada: selisih terhadap median 30 hari ≥ 5%.</li>
            <li>• Normal: di bawah 5%.</li>
            <li>• Data tidak tersedia: data terakhir lebih tua dari 7 hari atau kosong.</li>
          </ul>
        </section>

        <section className="island-card space-y-2 p-5 md:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#285943]">Metode Prakiraan dan Simulasi</h2>
            <StatusBadge status="PREDIKSI" />
          </div>
          <p className="text-sm leading-relaxed text-[#527C63]">
            Prakiraan 7 dan 14 hari membandingkan metode naif, rata-rata bergerak, dan exponential
            smoothing dengan tren teredam melalui uji bergulir (rolling-origin) di Jalur B1.
            Simulasi intervensi (GPM, FDP, SPHP) di Jalur B2 adalah model elastisitas harga
            ilustratif, bukan bukti kausal. Fitur Asisten AI (LLM) di panel provinsi hanya berperan
            merangkum angka dan aturan yang tampil ke bahasa alami apabila kunci API server
            dikonfigurasi, bukan untuk mengarang angka harga.
          </p>
        </section>
      </div>
    </div>
  );
}
