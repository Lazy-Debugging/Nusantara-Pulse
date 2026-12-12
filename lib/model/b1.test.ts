import { describe, expect, it } from 'vitest';
import type { TitikHarga } from '@/lib/types';
import { DAFTAR_KOMODITAS } from '@/lib/format';
import {
  getDeret,
  getEvaluasiPrakiraan,
  getPrakiraan,
  getRingkasan,
  getSemuaEvaluasiPrakiraan,
} from '@/lib/data';
import { evaluasiPeringatan } from '@/lib/model/peringatan';
import {
  buatPrakiraanDariDeret,
  ramalDampedHolt,
  ramalNaif,
  ramalRataRataBergerak,
  tambahHariKerja,
  ujiBergulirKomoditas,
} from '@/lib/model/prakiraan';

describe('Aturan Peringatan (PRD 5.1)', () => {
  const deretDasar: TitikHarga[] = [
    { tanggal: '2026-11-16', harga: 40000 },
    { tanggal: '2026-11-23', harga: 40000 },
    { tanggal: '2026-12-01', harga: 40000 },
    { tanggal: '2026-12-04', harga: 40000 },
    { tanggal: '2026-12-11', harga: 45000 }, // +12.5% di atas median 40.000
  ];

  it('menandai Siaga jika selisih median 30 hari >= 10%', () => {
    const res = evaluasiPeringatan({
      provinsiId: '31',
      nama: 'DKI Jakarta',
      komoditas: 'cabai_merah',
      deret: deretDasar,
      tanggalAcuan: '2026-12-11',
    });
    expect(res.risiko).toBe('siaga');
    expect(res.selisihMedian30h).toBe(12.5);
    expect(res.perubahan7h).toBe(12.5);
  });

  it('menandai Waspada jika selisih median 30 hari antara 5% dan < 10%', () => {
    const deret = [
      ...deretDasar.slice(0, 4),
      { tanggal: '2026-12-11', harga: 42800 }, // +7.0%
    ];
    const res = evaluasiPeringatan({
      provinsiId: '32',
      nama: 'Jawa Barat',
      komoditas: 'cabai_merah',
      deret,
      tanggalAcuan: '2026-12-11',
    });
    expect(res.risiko).toBe('waspada');
    expect(res.selisihMedian30h).toBe(7);
  });

  it('menandai Normal jika selisih median 30 hari < 5%', () => {
    const deret = [
      ...deretDasar.slice(0, 4),
      { tanggal: '2026-12-11', harga: 41000 }, // +2.5%
    ];
    const res = evaluasiPeringatan({
      provinsiId: '35',
      nama: 'Jawa Timur',
      komoditas: 'cabai_merah',
      deret,
      tanggalAcuan: '2026-12-11',
    });
    expect(res.risiko).toBe('normal');
    expect(res.selisihMedian30h).toBe(2.5);
  });

  it('menandai tanpa_data jika data terakhir lebih tua dari 7 hari', () => {
    const res = evaluasiPeringatan({
      provinsiId: '91',
      nama: 'Papua',
      komoditas: 'beras',
      deret: [{ tanggal: '2026-12-01', harga: 17000 }],
      tanggalAcuan: '2026-12-11', // 10 hari lebih tua
    });
    expect(res.risiko).toBe('tanpa_data');
    expect(res.harga).toBeNull();
  });

  it('menandai Siaga jika harga melampaui HET/HAP yang diberikan', () => {
    const deret = [
      ...deretDasar.slice(0, 4),
      { tanggal: '2026-12-11', harga: 40500 }, // hanya +1.3% vs median, tapi di atas HET 38.000
    ];
    const res = evaluasiPeringatan({
      provinsiId: '31',
      nama: 'DKI Jakarta',
      komoditas: 'beras',
      deret,
      tanggalAcuan: '2026-12-11',
      hetHap: 38000,
    });
    expect(res.risiko).toBe('siaga');
    expect(res.alasan.some((a) => a.includes('HET/HAP'))).toBe(true);
  });

  it('TIDAK membocorkan data setelah tanggalAcuan ke evaluasiPeringatan', () => {
    const denganMasaDepan: TitikHarga[] = [
      ...deretDasar,
      { tanggal: '2026-12-14', harga: 999999 },
      { tanggal: '2026-12-15', harga: 999999 },
    ];
    const hasilTanpaMasaDepan = evaluasiPeringatan({
      provinsiId: '31',
      nama: 'DKI Jakarta',
      komoditas: 'cabai_merah',
      deret: deretDasar,
      tanggalAcuan: '2026-12-11',
    });
    const hasilDenganMasaDepan = evaluasiPeringatan({
      provinsiId: '31',
      nama: 'DKI Jakarta',
      komoditas: 'cabai_merah',
      deret: denganMasaDepan,
      tanggalAcuan: '2026-12-11',
    });
    expect(hasilDenganMasaDepan).toEqual(hasilTanpaMasaDepan);
  });
});

describe('Metode Prakiraan & Anti Kebocoran Data Masa Depan (PRD 5.2)', () => {
  it('tambahHariKerja melewati akhir pekan (Sabtu & Minggu)', () => {
    // 2026-12-11 adalah Jumat -> +1 hari kerja = Senin 2026-12-14
    expect(tambahHariKerja('2026-12-11', 1)).toBe('2026-12-14');
    expect(tambahHariKerja('2026-12-11', 5)).toBe('2026-12-18');
  });

  it('menghasilkan nilai masuk akal untuk ketiga metode statistik', () => {
    const seriNaik = [15000, 15100, 15200, 15300, 15400, 15500];
    expect(ramalNaif(seriNaik, 3)).toEqual([15500, 15500, 15500]);
    expect(ramalRataRataBergerak(seriNaik, 3, 5)).toEqual([15300, 15300, 15300]);
    const holt = ramalDampedHolt(seriNaik, 3);
    expect(holt).toHaveLength(3);
    // Tren naik monoton dengan pertambahan teredam (damping)
    expect(holt[1]!).toBeGreaterThan(holt[0]!);
    expect(holt[2]!).toBeGreaterThan(holt[1]!);
    expect(holt[2]! - holt[1]!).toBeLessThanOrEqual(holt[1]! - holt[0]!);
    expect(holt[2]!).toBeGreaterThan(15500);
  });

  it('WAJIB: prakiraan pada tanggal T sama persis meski semua data setelah T diubah ekstrem', () => {
    const tanggalT = '2026-10-15';
    const deretAsli = getDeret('31', 'cabai_merah');
    expect(deretAsli.length).toBeGreaterThan(80);

    const deretHanyaSampaiT = deretAsli.filter((d) => d.tanggal <= tanggalT);
    const deretDenganLonjakanMasaDepan: TitikHarga[] = deretAsli.map((d) =>
      d.tanggal > tanggalT ? { tanggal: d.tanggal, harga: 999_999 } : d,
    );

    for (const horizon of [7, 14] as const) {
      const evaluasi = getEvaluasiPrakiraan('cabai_merah', horizon);
      const prakiraanAsli = buatPrakiraanDariDeret(deretAsli, tanggalT, horizon, evaluasi);
      const prakiraanTerpotong = buatPrakiraanDariDeret(
        deretHanyaSampaiT,
        tanggalT,
        horizon,
        evaluasi,
      );
      const prakiraanTercemarMasaDepan = buatPrakiraanDariDeret(
        deretDenganLonjakanMasaDepan,
        tanggalT,
        horizon,
        evaluasi,
      );

      expect(prakiraanAsli).toEqual(prakiraanTerpotong);
      expect(prakiraanAsli).toEqual(prakiraanTercemarMasaDepan);
      expect(prakiraanAsli.titik).toHaveLength(horizon);
      expect(prakiraanAsli.titik[0]!.tanggal > tanggalT).toBe(true);
    }
  });
});

describe('Integrasi Snapshot PIHPS Nasional (38 Provinsi & Uji Bergulir)', () => {
  it('memetakan 34 provinsi PIHPS dengan harga AKTUAL dan 4 DOB Papua sebagai tanpa_data', () => {
    const ringkasan = getRingkasan('cabai_merah');
    expect(ringkasan).toHaveLength(38);

    const dobPapua = ['93', '94', '95', '96'];
    for (const kode of dobPapua) {
      const prov = ringkasan.find((p) => p.provinsiId === kode);
      expect(prov).toBeDefined();
      expect(prov?.risiko).toBe('tanpa_data');
      expect(prov?.harga).toBeNull();
    }

    const provinsiDenganHarga = ringkasan.filter((p) => p.harga !== null);
    expect(provinsiDenganHarga.length).toBe(34);
  });

  it('menghasilkan evaluasi rolling-origin MAPE valid untuk seluruh 10 komoditas PIHPS x 2 horizon', () => {
    const semua = getSemuaEvaluasiPrakiraan();
    expect(DAFTAR_KOMODITAS).toHaveLength(10);

    for (const kom of DAFTAR_KOMODITAS) {
      for (const evalObj of [semua[kom].horizon7, semua[kom].horizon14]) {
        expect(evalObj.jumlahEvaluasi).toBeGreaterThan(500);
        expect(evalObj.mapeTerpilih).toBeGreaterThan(0);
        expect(evalObj.mapeNaif).toBeGreaterThan(0);
        expect(evalObj.mapeTerpilih).toBeLessThanOrEqual(evalObj.mapeNaif);
        expect(evalObj.p10Relatif).toBeLessThanOrEqual(evalObj.p90Relatif);
        expect(evalObj.perbandingan).toHaveLength(3);
      }

      const p7 = getPrakiraan('31', kom, '2026-12-11', 7);
      expect(p7.titik).toHaveLength(7);
      for (const t of p7.titik) {
        expect(t.bawah).toBeLessThanOrEqual(t.atas);
        expect(t.harga).toBeGreaterThan(0);
      }
    }
  });

  it('ujiBergulirKomoditas tidak menggunakan data masa depan saat menghitung galat', () => {
    // Deret konstan 20.000 -> semua metode harus menghasilkan MAPE 0%
    const deretKonstan: TitikHarga[] = [];
    let tgl = '2026-07-01';
    for (let i = 0; i < 45; i++) {
      deretKonstan.push({ tanggal: tgl, harga: 20000 });
      tgl = tambahHariKerja(tgl, 1);
    }
    const evalKonstan = ujiBergulirKomoditas({ '31': deretKonstan }, 7, 20, 2);
    expect(evalKonstan.mapeTerpilih).toBe(0);
    expect(evalKonstan.metodeTerpilih).toBe('naif');
  });
});
