import {
  AlertCircle,
  BookOpen,
  Calculator,
  Database,
  Scale,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  DAFTAR_KOMODITAS,
  formatTanggalIndonesia,
  LABEL_KOMODITAS,
} from '@/lib/format';
import { getMetadataSnapshot, getSemuaEvaluasiPrakiraan } from '@/lib/data';
import {
  ASUMSI_KONSUMSI_14H_TON,
  ELASTISITAS_ASUMSI_DEFAULT,
  TARIF_ANGKUT_ASUMSI_DEFAULT,
} from '@/lib/model/simulasi';
import { StatusBadge } from '@/components/ui/StatusBadge';
import acuanJson from '@/data/snapshot/acuan.json';

function fmtAngka(val: number, desimal = 2): string {
  return val.toFixed(desimal).replace('.', ',');
}

function fmtPersenSigned(val: number): string {
  const pct = val * 100;
  const tanda = pct > 0 ? '+' : '';
  return `${tanda}${pct.toFixed(1).replace('.', ',')}%`;
}

export default function MetodologiPage() {
  const meta = getMetadataSnapshot();
  const semuaEval = getSemuaEvaluasiPrakiraan();

  const barisEvaluasi = DAFTAR_KOMODITAS.flatMap((kom) => [
    { komoditas: kom, eval: semuaEval[kom].horizon7 },
    { komoditas: kom, eval: semuaEval[kom].horizon14 },
  ]);

  const jumlahNaifTerbaik = barisEvaluasi.filter(
    (b) => b.eval.metodeTerpilih === 'naif',
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="island-panel space-y-2 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#E1F3FF] text-[#145882]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-extrabold text-[#285943]">Data dan Metodologi</h1>
          <StatusBadge status="AKTUAL" />
          <span className="rounded-full border border-[#8ED081] bg-[#DDF2D7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#285943]">
            SDG 16.10 · Akses Publik atas Informasi
          </span>
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-[#527C63]">
          Seluruh sumber data, tanggal unduh, rumus peringatan, hasil uji prakiraan statistik
          (<em>rolling-origin</em> MAPE), asumsi simulasi, dan keterbatasan model dibuka apa adanya
          agar setiap angka dapat diperiksa dan dipertanggungjawabkan.
        </p>
      </div>

      {/* 1. Sumber Data & Cakupan */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="island-card space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
              <Database className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
              <span>Sumber Harga Pangan</span>
            </h2>
            <StatusBadge status="AKTUAL" />
          </div>
          <dl className="space-y-1.5 text-xs text-[#527C63]">
            <div>
              <dt className="inline font-bold text-[#285943]">Sumber resmi: </dt>
              <dd className="inline">{meta.sumber}</dd>
            </div>
            <div>
              <dt className="inline font-bold text-[#285943]">Portal: </dt>
              <dd className="inline">
                <a
                  href={meta.urlSumber}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#145882] underline"
                >
                  {meta.urlSumber}
                </a>
              </dd>
            </div>
            <div>
              <dt className="inline font-bold text-[#285943]">Jenis survei: </dt>
              <dd className="inline">
                {meta.jenisPasar} · {meta.tipeLaporan}
              </dd>
            </div>
            <div>
              <dt className="inline font-bold text-[#285943]">Tanggal unduh: </dt>
              <dd className="inline font-semibold text-[#285943]">
                {formatTanggalIndonesia(meta.tanggalUnduh)}
              </dd>
            </div>
            <div>
              <dt className="inline font-bold text-[#285943]">Rentang data snapshot: </dt>
              <dd className="inline font-semibold text-[#285943]">
                {formatTanggalIndonesia(meta.komoditas[0]?.tanggalMulai ?? null)} s.d.{' '}
                {formatTanggalIndonesia(meta.tanggalDataTerakhir)} (
                {meta.komoditas[0]?.jumlahHariKerja ?? 0} hari kerja, {meta.komoditas.length}{' '}
                komoditas)
              </dd>
            </div>
            <div>
              <dt className="inline font-bold text-[#285943]">Cakupan provinsi: </dt>
              <dd className="inline">
                {meta.provinsiPihpsTersedia} dari {meta.totalProvinsiGeoJson} provinsi (sel kosong{' '}
                {fmtAngka(meta.komoditas[0]?.persenKosong ?? 0)}% tidak diisi angka karangan).
              </dd>
            </div>
          </dl>
        </div>

        <div className="island-card space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
              <AlertCircle className="h-4 w-4 text-[#FF8A65]" aria-hidden="true" />
              <span>Data Tidak Tersedia &amp; Acuan Resmi</span>
            </h2>
            <StatusBadge status="ASUMSI" />
          </div>
          <div className="space-y-2 text-xs leading-relaxed text-[#527C63]">
            <p>
              <strong className="text-[#285943]">4 Provinsi Pemekaran Papua tanpa data PIHPS:</strong>{' '}
              {meta.provinsiTanpaDataPihps.map((p) => `${p.nama} (${p.provinsiId})`).join(', ')}.
              Keempatnya tampil jujur abu-abu sebagai <em>Data tidak tersedia</em> pada peta 3D dan
              tabel 2D.
            </p>
            <p>
              <strong className="text-[#285943]">Status HET/HAP &amp; Konsumsi Resmi:</strong>{' '}
              {acuanJson.sumber ? `Sumber: ${acuanJson.sumber}` : acuanJson.catatan}
            </p>
            <p>
              <strong className="text-[#285943]">Peta GeoJSON:</strong> 38 provinsi dari{' '}
              <code>ardian28/GeoJson-Indonesia-38-Provinsi</code> (MIT License) + latar dunia{' '}
              Natural Earth 1:110m (Public Domain).
            </p>
          </div>
        </div>
      </section>

      {/* 2. Aturan Peringatan (PRD 5.1) */}
      <section className="island-card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#285943]">
            <Scale className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
            <span>Aturan Peringatan Risiko (PRD 5.1)</span>
          </h2>
          <StatusBadge status="ASUMSI" />
        </div>
        <p className="text-xs leading-relaxed text-[#527C63]">
          Ambang peringatan berikut adalah <strong className="text-[#285943]">ASUMSI tim</strong>{' '}
          (bukan ketetapan resmi instansi) dan dihitung murni dari data harga sampai tanggal acuan{' '}
          <code>T</code> tanpa kebocoran data masa depan:
        </p>
        <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3.5 font-mono text-xs text-[#285943]">
          selisih = (harga_terakhir - median_30_hari) / median_30_hari × 100%
        </div>
        <div className="grid gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#FF8A65] bg-[#FFE5DC]/70 p-3">
            <div className="font-extrabold text-[#9F3518]">Siaga</div>
            <p className="mt-0.5 text-[#7A3520]">
              Selisih ≥ 10% (atau harga melampaui HET/HAP bila data acuan resmi tersedia).
            </p>
          </div>
          <div className="rounded-2xl border border-[#FFCF56] bg-[#FFF2C7]/80 p-3">
            <div className="font-extrabold text-[#7A5600]">Waspada</div>
            <p className="mt-0.5 text-[#7A5600]">Selisih ≥ 5% dan &lt; 10% terhadap median 30H.</p>
          </div>
          <div className="rounded-2xl border border-[#8ED081] bg-[#DDF2D7]/70 p-3">
            <div className="font-extrabold text-[#285943]">Normal</div>
            <p className="mt-0.5 text-[#285943]">Selisih &lt; 5% terhadap median 30 hari.</p>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-slate-100 p-3">
            <div className="font-extrabold text-slate-700">Data tidak tersedia</div>
            <p className="mt-0.5 text-slate-600">
              Data kosong atau pengamatan terakhir lebih tua dari 7 hari kalender terhadap <code>T</code>.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Hasil Uji Prakiraan Sebenarnya (Rolling-Origin MAPE) */}
      <section className="island-panel space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#6D5BD0]" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[#285943]">
              Hasil Uji Bergulir Prakiraan Statistik (Rolling-Origin MAPE)
            </h2>
          </div>
          <StatusBadge status="PREDIKSI" />
        </div>

        <p className="text-xs leading-relaxed text-[#527C63]">
          Aplikasi membandingkan <strong>3 metode statistik murni</strong> (bukan &ldquo;AI&rdquo;):{' '}
          <strong>Naif (Harga Terakhir)</strong>, <strong>Rata-rata Bergerak 5 Hari Kerja</strong>,
          dan <strong>Holt Exponential Smoothing Tren Teredam</strong> (<code>α=0,4; β=0,2; φ=0,85</code>).
          Uji bergulir dijalankan pada seluruh 34 provinsi PIHPS dengan potongan tegas{' '}
          <code>data ≤ tanggal origin</code> (diverifikasi lewat test anti kebocoran Vitest). Rentang
          ketidakpastian memakai persentil ke-10 sampai ke-90 dari galat relatif uji bergulir.
        </p>

        <div className="rounded-2xl border border-[#FFCF56] bg-[#FFF2C7] p-3.5 text-xs font-semibold text-[#7A5600]">
          <strong>Temuan jujur uji bergulir:</strong> Dari {barisEvaluasi.length} kombinasi komoditas ×
          horizon (10 komoditas × 7H &amp; 14H), metode <strong>Naif (Harga Terakhir)</strong>{' '}
          memperoleh MAPE terendah pada <strong>{jumlahNaifTerbaik} dari {barisEvaluasi.length}</strong>{' '}
          kombinasi. Apabila metode lebih kompleks tidak mengalahkan Naif, aplikasi secara terbuka
          memilih dan menampilkan Naif apa adanya.
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#D5EAC9]">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-[#D5EAC9] bg-[#F7FBEA] text-[11px] font-extrabold uppercase tracking-wide text-[#527C63]">
                <th className="px-3 py-2.5">Komoditas</th>
                <th className="px-3 py-2.5">Horizon</th>
                <th className="px-3 py-2.5 text-right">Uji (n)</th>
                <th className="px-3 py-2.5 text-right">MAPE Naif</th>
                <th className="px-3 py-2.5 text-right">MAPE MA-5H</th>
                <th className="px-3 py-2.5 text-right">MAPE Damped Holt</th>
                <th className="px-3 py-2.5">Terpilih</th>
                <th className="px-3 py-2.5 text-right">Rentang P10..P90</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7F3DF] bg-white">
              {barisEvaluasi.map(({ komoditas, eval: ev }) => {
                const mNaif = ev.perbandingan.find((m) => m.kode === 'naif')?.mape ?? 0;
                const mMa = ev.perbandingan.find((m) => m.kode === 'moving_average')?.mape ?? 0;
                const mHolt = ev.perbandingan.find((m) => m.kode === 'damped_holt')?.mape ?? 0;
                return (
                  <tr key={`${komoditas}-${ev.horizon}`} className="hover:bg-[#FAFEF4]">
                    <td className="px-3 py-2 font-extrabold text-[#285943]">
                      {LABEL_KOMODITAS[komoditas]}
                    </td>
                    <td className="px-3 py-2 font-mono text-[#527C63]">{ev.horizon} hari kerja</td>
                    <td className="px-3 py-2 text-right font-mono text-[#527C63]">
                      {ev.jumlahEvaluasi.toLocaleString('id-ID')}
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono ${
                        ev.metodeTerpilih === 'naif' ? 'font-extrabold text-[#285943]' : 'text-[#527C63]'
                      }`}
                    >
                      {fmtAngka(mNaif)}%
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono ${
                        ev.metodeTerpilih === 'moving_average'
                          ? 'font-extrabold text-[#285943]'
                          : 'text-[#527C63]'
                      }`}
                    >
                      {fmtAngka(mMa)}%
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono ${
                        ev.metodeTerpilih === 'damped_holt'
                          ? 'font-extrabold text-[#285943]'
                          : 'text-[#527C63]'
                      }`}
                    >
                      {fmtAngka(mHolt)}%
                    </td>
                    <td className="px-3 py-2">
                      <span className="rounded-full bg-[#DDF2D7] px-2 py-0.5 text-[10px] font-extrabold text-[#285943]">
                        {ev.metodeTerpilih === 'naif'
                          ? 'Naif'
                          : ev.metodeTerpilih === 'moving_average'
                            ? 'MA-5H'
                            : 'Damped Holt'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[#527C63]">
                      {fmtPersenSigned(ev.p10Relatif)} s.d. {fmtPersenSigned(ev.p90Relatif)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Rumus & Asumsi Simulasi + Keterbatasan */}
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
          <div className="space-y-1.5 rounded-2xl border border-[#BDE2FA] bg-[#E1F3FF]/50 p-3 font-mono text-[11px] text-[#145882]">
            <div>perubahan_harga_% = -(tambahan_pasokan / konsumsi_periode) / |elastisitas| × 100</div>
            <div>biaya_angkut_FDP = volume_ton × jarak_haversine_km × tarif_per_ton_km</div>
          </div>
          <ul className="space-y-1 text-xs text-[#527C63]">
            <li>
              • Elastisitas bawaan (dapat diubah pengguna):{' '}
              <code>
                {ELASTISITAS_ASUMSI_DEFAULT.rendah} / {ELASTISITAS_ASUMSI_DEFAULT.tengah} /{' '}
                {ELASTISITAS_ASUMSI_DEFAULT.tinggi}
              </code>{' '}
              (<strong className="text-[#285943]">ASUMSI</strong>).
            </li>
            <li>
              • Tarif angkut FDP bawaan: <code>Rp {TARIF_ANGKUT_ASUMSI_DEFAULT.toLocaleString('id-ID')}/ton/km</code>{' '}
              (<strong className="text-[#285943]">ASUMSI</strong>), jarak dihitung garis lurus
              (Haversine) antar ibu kota provinsi.
            </li>
            <li>
              • Asumsi konsumsi 14 hari bawaan: Beras {ASUMSI_KONSUMSI_14H_TON.beras} ton, Cabai
              Merah {ASUMSI_KONSUMSI_14H_TON.cabai_merah} ton, Bawang Merah{' '}
              {ASUMSI_KONSUMSI_14H_TON.bawang_merah} ton, dll. (berlabel{' '}
              <strong className="text-[#285943]">ASUMSI</strong>, volume dibatasi ≤ konsumsi).
            </li>
            <li>• Penyaluran SPHP dikunci khusus untuk komoditas Beras.</li>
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
          <ul className="space-y-1.5 text-xs leading-relaxed text-[#527C63]">
            <li>
              • <strong className="text-[#285943]">Bukan bukti kausal:</strong> baik hasil simulasi
              maupun perubahan harga aktual setelah tanggal keputusan di Rapor Keputusan tidak
              membuktikan dampak sebab-akibat intervensi (harga dipengaruhi cuaca, panen, hari
              besar, dan logistik).
            </li>
            <li>
              • <strong className="text-[#285943]">Pendekatan harga asal FDP:</strong> provinsi asal
              disarankan dari harga di bawah rata-rata, <em>bukan</em> bukti surplus stok gudang.
            </li>
            <li>
              • <strong className="text-[#285943]">Rute 3D ilustratif:</strong> busur dan kapal/truk
              di peta 3D menggambarkan konektivitas antardaerah, bukan jalur jalan atau pelayaran
              aktual.
            </li>
            <li>
              • <strong className="text-[#285943]">Asisten AI opsional (LLM):</strong> hanya
              merangkum angka dan aturan yang tampil ke bahasa alami bila kunci API server
              dikonfigurasi; tidak dipakai untuk menghitung atau mengarang harga.
            </li>
            <li>
              • <strong className="text-[#285943]">Status prototipe:</strong> karya mahasiswa untuk
              TECHCOMFEST 2027, bukan situs resmi pemerintah; semua catatan di Rapor Keputusan
              berlabel <code>CONTOH</code>.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
