import { describe, expect, it } from 'vitest';
import type { Skenario } from '@/lib/types';
import { simulasikan } from '@/lib/data';
import {
  ASUMSI_KONSUMSI_14H_TON,
  hitungHasilAktualSetelahKeputusan,
  hitungJarakHaversineKm,
  simulasikanMurni,
} from '@/lib/model/simulasi';

const BASE_SKENARIO: Skenario = {
  jenis: 'fdp',
  provinsiId: '13', // Sumatera Barat
  komoditas: 'cabai_merah',
  tanggal: '2026-12-11',
  volumeTon: 24,
  asalProvinsiId: '35', // Jawa Timur
  elastisitas: { rendah: -0.3, tengah: -0.5, tinggi: -0.7 },
  tarifPerTonKm: 1800,
};

describe('simulasikan() fungsi murni & kasus batas tepi (PRD 5.3)', () => {
  it('menghitung rentang perubahan harga, jarak haversine, dan biaya angkut FDP dengan tepat', () => {
    const hasil = simulasikanMurni(BASE_SKENARIO);
    // 24 / 240 = 0.1 -> / 0.7 = -14.3%, / 0.5 = -20.0%, / 0.3 = -33.3%
    expect(hasil.perubahanHargaPersen).toEqual({
      rendah: -14.3,
      tengah: -20,
      tinggi: -33.3,
    });
    expect(hasil.jarakKm).toBeGreaterThan(1200);
    expect(hasil.jarakKm).toBeLessThan(1800);
    expect(hasil.biayaRupiah).toBe(24 * (hasil.jarakKm ?? 0) * 1800);
    expect(hasil.waktuHari).toBeGreaterThanOrEqual(1);
    expect(hasil.asumsi.some((a) => a.includes('garis lurus (haversine)'))).toBe(true);
  });

  it('menangani volume 0 dengan dampak 0% dan biaya Rp 0', () => {
    const hasil = simulasikanMurni({ ...BASE_SKENARIO, volumeTon: 0 });
    expect(hasil.perubahanHargaPersen).toEqual({ rendah: 0, tengah: 0, tinggi: 0 });
    expect(hasil.biayaRupiah).toBe(0);
    expect(hasil.waktuHari).toBe(0);
  });

  it('menolak input volume negatif secara aman', () => {
    const hasil = simulasikanMurni({ ...BASE_SKENARIO, volumeTon: -10 });
    expect(hasil.perubahanHargaPersen).toBeNull();
    expect(hasil.biayaRupiah).toBeNull();
    expect(hasil.jarakKm).toBeNull();
    expect(hasil.risiko.some((r) => r.toLowerCase().includes('negatif'))).toBe(true);
  });

  it('membatasi volume terlalu besar agar tidak melebihi konsumsi periode', () => {
    const konsumsi = ASUMSI_KONSUMSI_14H_TON.cabai_merah; // 240 ton
    const hasilTerlaluBesar = simulasikanMurni({ ...BASE_SKENARIO, volumeTon: 5000 });
    const hasilPasBatas = simulasikanMurni({ ...BASE_SKENARIO, volumeTon: konsumsi });

    expect(hasilTerlaluBesar.perubahanHargaPersen).toEqual(hasilPasBatas.perubahanHargaPersen);
    expect(hasilTerlaluBesar.biayaRupiah).toBe(hasilPasBatas.biayaRupiah);
    expect(hasilTerlaluBesar.asumsi.some((a) => a.includes('dibatasi'))).toBe(true);
  });

  it('mengembalikan dampak harga null bila data konsumsi tidak tersedia', () => {
    const hasil = simulasikanMurni(BASE_SKENARIO, { konsumsiPeriodeTon: null });
    expect(hasil.perubahanHargaPersen).toBeNull();
    expect(hasil.biayaRupiah).toBeNull();
    expect(hasil.asumsi.some((a) => a.toLowerCase().includes('tidak tersedia'))).toBe(true);
  });

  it('menolak SPHP untuk komoditas selain beras dan mengizinkan untuk beras', () => {
    const ditolak = simulasikanMurni({ ...BASE_SKENARIO, jenis: 'sphp', komoditas: 'cabai_merah' });
    expect(ditolak.perubahanHargaPersen).toBeNull();
    expect(ditolak.risiko.some((r) => r.toLowerCase().includes('non-beras'))).toBe(true);

    const diterima = simulasikan({
      ...BASE_SKENARIO,
      jenis: 'sphp',
      komoditas: 'beras',
      volumeTon: 450,
    });
    expect(diterima.perubahanHargaPersen).not.toBeNull();
    expect(diterima.perubahanHargaPersen?.tengah).toBe(-20);
    expect(diterima.biayaRupiah).toBe(450 * 950_000);
  });

  it('menolak elastisitas nol atau positif dan tarif negatif', () => {
    const elastPositif = simulasikanMurni({
      ...BASE_SKENARIO,
      elastisitas: { rendah: 0.3, tengah: -0.5, tinggi: -0.7 },
    });
    expect(elastPositif.perubahanHargaPersen).toBeNull();

    const tarifNegatif = simulasikanMurni({ ...BASE_SKENARIO, tarifPerTonKm: -500 });
    expect(tarifNegatif.biayaRupiah).toBeNull();
  });

  it('menghitung jarak haversine 0 km jika asal sama dengan tujuan dan null jika kode tidak dikenal', () => {
    expect(hitungJarakHaversineKm('31', '31')).toBe(0);
    expect(hitungJarakHaversineKm('99', '31')).toBeNull();
    expect(hitungJarakHaversineKm('31', '91')).toBeGreaterThan(3500);
  });

  it('menghitung perubahan harga aktual tercatat setelah tanggal keputusan (bukan bukti kausal)', () => {
    const deret = [
      { tanggal: '2026-12-01', harga: 80000 },
      { tanggal: '2026-12-04', harga: 85000 },
      { tanggal: '2026-12-11', harga: 76500 },
    ];
    const res = hitungHasilAktualSetelahKeputusan(deret, '2026-12-04');
    expect(res.hargaAwal).toBe(85000);
    expect(res.hargaAkhir).toBe(76500);
    expect(res.perubahanPersen).toBe(-10);

    const belumAda = hitungHasilAktualSetelahKeputusan(deret, '2026-12-11');
    expect(belumAda.perubahanPersen).toBeNull();
  });
});
