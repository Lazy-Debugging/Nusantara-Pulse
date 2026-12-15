import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type {
  CatatanKeputusan,
  HasilSimulasi,
  Komoditas,
  Skenario,
} from '@/lib/types';
import { DAFTAR_KOMODITAS } from '@/lib/format';
import { getDeret, simulasikan } from '@/lib/data';
import {
  hitungHasilAktualSetelahKeputusan,
  KOORDINAT_38_PROVINSI,
} from '@/lib/model/simulasi';

export const DEMO_COOKIE_NAME = 'np_demo_analis';
export type StatusKeputusan = CatatanKeputusan['status'];

const VALID_PROVINSI_IDS = new Set(Object.keys(KOORDINAT_38_PROVINSI));
const VALID_KOMODITAS_TUPLE = DAFTAR_KOMODITAS as [Komoditas, ...Komoditas[]];

export const CreateKeputusanSchema = z
  .object({
    skenario: z.object({
      jenis: z.enum(['tanpa_tindakan', 'gpm', 'fdp', 'sphp']),
      provinsiId: z
        .string()
        .refine((id) => VALID_PROVINSI_IDS.has(id), 'Kode provinsi BPS tidak dikenal.'),
      komoditas: z.enum(VALID_KOMODITAS_TUPLE),
      tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD.'),
      volumeTon: z.number().finite().min(0, 'Volume tidak boleh negatif.').max(100_000),
      asalProvinsiId: z
        .string()
        .refine((id) => VALID_PROVINSI_IDS.has(id), 'Kode provinsi asal FDP tidak dikenal.')
        .optional(),
      elastisitas: z.object({
        rendah: z.number().finite().max(-0.05).min(-5),
        tengah: z.number().finite().max(-0.05).min(-5),
        tinggi: z.number().finite().max(-0.05).min(-5),
      }),
      tarifPerTonKm: z.number().finite().min(0).max(100_000),
    }),
    alasan: z
      .string()
      .trim()
      .min(15, 'Alasan keputusan wajib diisi minimal 15 karakter agar dapat dipertanggungjawabkan.')
      .max(1000, 'Alasan maksimal 1000 karakter.'),
    statusAwal: z.enum(['ditinjau', 'diputuskan']).optional().default('ditinjau'),
  })
  .superRefine((val, ctx) => {
    if (val.skenario.jenis === 'sphp' && val.skenario.komoditas !== 'beras') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['skenario', 'jenis'],
        message: 'Instrumen SPHP hanya tersedia untuk komoditas beras.',
      });
    }
    if (val.skenario.jenis === 'fdp' && val.skenario.volumeTon > 0 && !val.skenario.asalProvinsiId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['skenario', 'asalProvinsiId'],
        message: 'Provinsi asal wajib dipilih untuk skenario FDP.',
      });
    }
  });

export const UpdateStatusKeputusanSchema = z.object({
  status: z.enum(['ditinjau', 'diputuskan', 'dilaksanakan', 'dievaluasi']),
  catatan: z
    .string()
    .trim()
    .min(8, 'Catatan riwayat perubahan wajib diisi minimal 8 karakter.')
    .max(600, 'Catatan maksimal 600 karakter.'),
});

function getDemoSecret(): string {
  return process.env.DEMO_SESSION_SECRET?.trim() || 'nusantara-pulse-local-demo-secret-v1';
}

export function buatTokenSesiDemo(): string {
  const payload = `analis_demo.${Date.now()}`;
  const sig = crypto.createHmac('sha256', getDemoSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifikasiTokenSesiDemo(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [role, tsStr, sig] = parts;
  if (role !== 'analis_demo' || !tsStr || !sig) return false;
  const ts = Number(tsStr);
  if (!Number.isFinite(ts)) return false;
  // Berlaku 24 jam
  if (Date.now() - ts > 86_400_000) return false;

  const expected = crypto
    .createHmac('sha256', getDemoSecret())
    .update(`${role}.${tsStr}`)
    .digest('hex');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

// Pembatas frekuensi penulisan sederhana per IP (sliding window: maks 10 tulisan per 5 menit)
const writeBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_WRITES = 10;

export function cekRateLimitPenulisan(clientKey: string): {
  diizinkan: boolean;
  cobaLagiDetik: number;
} {
  const now = Date.now();
  const riwayat = (writeBuckets.get(clientKey) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (riwayat.length >= RATE_MAX_WRITES) {
    const palingLama = riwayat[0] ?? now;
    const sisaMs = Math.max(1000, RATE_WINDOW_MS - (now - palingLama));
    writeBuckets.set(clientKey, riwayat);
    return { diizinkan: false, cobaLagiDetik: Math.ceil(sisaMs / 1000) };
  }
  riwayat.push(now);
  writeBuckets.set(clientKey, riwayat);
  return { diizinkan: true, cobaLagiDetik: 0 };
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
  if (!url || !serviceKey) return false;
  if (url.includes('your-project-id') || serviceKey.includes('your-service-role')) return false;
  return url.startsWith('https://');
}

function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function perkayaDenganHasilAktual(item: CatatanKeputusan): CatatanKeputusan {
  const deret = getDeret(item.skenario.provinsiId, item.skenario.komoditas);
  const evaluasi = hitungHasilAktualSetelahKeputusan(deret, item.skenario.tanggal);
  return {
    ...item,
    hasilAktualPersen: evaluasi.perubahanPersen,
  };
}

function buatContohFallback(): CatatanKeputusan[] {
  const skenario1: Skenario = {
    jenis: 'fdp',
    provinsiId: '13',
    komoditas: 'cabai_merah',
    tanggal: '2026-12-04',
    volumeTon: 24,
    asalProvinsiId: '35',
    elastisitas: { rendah: -0.3, tengah: -0.5, tinggi: -0.7 },
    tarifPerTonKm: 1800,
  };
  const skenario2: Skenario = {
    jenis: 'gpm',
    provinsiId: '19',
    komoditas: 'cabai_merah',
    tanggal: '2026-12-08',
    volumeTon: 18,
    elastisitas: { rendah: -0.3, tengah: -0.5, tinggi: -0.7 },
    tarifPerTonKm: 1800,
  };

  return [
    perkayaDenganHasilAktual({
      id: 'KEP-CONTOH-13-CABAI-01',
      skenario: skenario1,
      hasil: simulasikan(skenario1),
      hasilAktualPersen: null,
      alasan:
        '[CONTOH] Harga cabai merah Sumatera Barat menembus ambang Siaga (>10% di atas median 30 hari). Diusulkan fasilitasi distribusi 24 ton dari provinsi berharga lebih rendah (Jawa Timur) untuk meredam gejolak menjelang akhir tahun.',
      status: 'dilaksanakan',
      label: 'CONTOH',
      dibuatPada: '2026-12-04T06:30:00Z',
      riwayat: [
        {
          waktu: '2026-12-04T06:30:00Z',
          status: 'ditinjau',
          catatan: '[CONTOH] Peringatan Siaga cabai merah terdeteksi; skenario FDP 24 ton mulai ditinjau.',
        },
        {
          waktu: '2026-12-05T04:00:00Z',
          status: 'diputuskan',
          catatan: '[CONTOH] Skenario FDP 24 ton disetujui dengan pemantauan biaya angkut dan susut hortikultura.',
        },
        {
          waktu: '2026-12-08T08:15:00Z',
          status: 'dilaksanakan',
          catatan: '[CONTOH] Pengiriman bertahap ke pasar tradisional tujuan dicatat; menunggu evaluasi harga aktual.',
        },
      ],
    }),
    perkayaDenganHasilAktual({
      id: 'KEP-CONTOH-19-CABAI-02',
      skenario: skenario2,
      hasil: simulasikan(skenario2),
      hasilAktualPersen: null,
      alasan:
        '[CONTOH] Lonjakan harga cabai merah di Kepulauan Bangka Belitung melewati ambang Siaga. Gerakan Pangan Murah 18 ton sedang ditinjau untuk meredam tekanan di pasar tradisional utama.',
      status: 'ditinjau',
      label: 'CONTOH',
      dibuatPada: '2026-12-08T09:00:00Z',
      riwayat: [
        {
          waktu: '2026-12-08T09:00:00Z',
          status: 'ditinjau',
          catatan: '[CONTOH] Usulan GPM 18 ton dicatat untuk merespons peringatan Siaga di Kepulauan Bangka Belitung.',
        },
      ],
    }),
  ];
}

interface DbKeputusanRow {
  id: string;
  skenario: Skenario;
  hasil: HasilSimulasi;
  alasan: string;
  status: StatusKeputusan;
  label: 'CONTOH';
  dibuat_pada: string;
}

interface DbRiwayatRow {
  keputusan_id: string;
  waktu: string;
  status: string;
  catatan: string;
}

export async function ambilSemuaKeputusanServer(): Promise<{
  supabaseTerkonfigurasi: boolean;
  catatan: CatatanKeputusan[];
  peringatanDb?: string;
}> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      supabaseTerkonfigurasi: false,
      catatan: buatContohFallback(),
      peringatanDb:
        'Supabase belum dikonfigurasi pada server (.env.local). Menampilkan 2 catatan contoh statis (read-only); isi kunci Supabase dan jalankan supabase/schema.sql untuk mengaktifkan penyimpanan permanen.',
    };
  }

  const { data: rows, error } = await admin
    .from('catatan_keputusan')
    .select('id, skenario, hasil, alasan, status, label, dibuat_pada')
    .order('dibuat_pada', { ascending: false });

  if (error) {
    return {
      supabaseTerkonfigurasi: true,
      catatan: buatContohFallback(),
      peringatanDb: `Gagal membaca tabel Supabase (${error.message}). Pastikan supabase/schema.sql sudah dijalankan.`,
    };
  }

  const keputusanRows = (rows ?? []) as DbKeputusanRow[];
  if (keputusanRows.length === 0) {
    return {
      supabaseTerkonfigurasi: true,
      catatan: [],
    };
  }

  const ids = keputusanRows.map((r) => r.id);
  const { data: riwayatData } = await admin
    .from('riwayat_keputusan')
    .select('keputusan_id, waktu, status, catatan')
    .in('keputusan_id', ids)
    .order('waktu', { ascending: true });

  const riwayatByKeputusan = new Map<string, { waktu: string; status: string; catatan: string }[]>();
  for (const r of (riwayatData ?? []) as DbRiwayatRow[]) {
    const list = riwayatByKeputusan.get(r.keputusan_id) ?? [];
    list.push({ waktu: r.waktu, status: r.status, catatan: r.catatan });
    riwayatByKeputusan.set(r.keputusan_id, list);
  }

  const hasilAkhir = keputusanRows.map((row) =>
    perkayaDenganHasilAktual({
      id: row.id,
      skenario: row.skenario,
      hasil: row.hasil,
      hasilAktualPersen: null,
      alasan: row.alasan,
      status: row.status,
      label: 'CONTOH',
      dibuatPada: row.dibuat_pada,
      riwayat: riwayatByKeputusan.get(row.id) ?? [],
    }),
  );

  return {
    supabaseTerkonfigurasi: true,
    catatan: hasilAkhir,
  };
}

export async function simpanKeputusanBaruServer(
  input: z.infer<typeof CreateKeputusanSchema>,
): Promise<{ ok: true; data: CatatanKeputusan } | { ok: false; status: number; error: string }> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      ok: false,
      status: 503,
      error:
        'Database Supabase belum dikonfigurasi pada server (.env.local). Jalankan supabase/schema.sql dan isi kunci Supabase untuk menyimpan catatan keputusan.',
    };
  }

  const hasilSimulasi = simulasikan(input.skenario);
  const sekarang = new Date().toISOString();
  const id = `KEP-${input.skenario.provinsiId}-${Date.now().toString(36).toUpperCase()}`;

  const { error: insertErr } = await admin.from('catatan_keputusan').insert({
    id,
    provinsi_id: input.skenario.provinsiId,
    komoditas: input.skenario.komoditas,
    skenario: input.skenario,
    hasil: hasilSimulasi,
    alasan: input.alasan,
    status: input.statusAwal,
    label: 'CONTOH',
    dibuat_pada: sekarang,
    diperbarui_pada: sekarang,
  });

  if (insertErr) {
    return { ok: false, status: 500, error: `Gagal menyimpan catatan: ${insertErr.message}` };
  }

  const catatanRiwayatAwal = `Catatan keputusan baru (${input.statusAwal}) dibuat oleh Peran Demo Analis.`;
  const { error: riwayatErr } = await admin.from('riwayat_keputusan').insert({
    keputusan_id: id,
    waktu: sekarang,
    status: input.statusAwal,
    catatan: catatanRiwayatAwal,
  });

  if (riwayatErr) {
    return { ok: false, status: 500, error: `Gagal mencatat riwayat awal: ${riwayatErr.message}` };
  }

  const data = perkayaDenganHasilAktual({
    id,
    skenario: input.skenario,
    hasil: hasilSimulasi,
    hasilAktualPersen: null,
    alasan: input.alasan,
    status: input.statusAwal,
    label: 'CONTOH',
    dibuatPada: sekarang,
    riwayat: [{ waktu: sekarang, status: input.statusAwal, catatan: catatanRiwayatAwal }],
  });

  return { ok: true, data };
}

export async function tambahStatusRiwayatServer(
  id: string,
  input: z.infer<typeof UpdateStatusKeputusanSchema>,
): Promise<{ ok: true; waktu: string } | { ok: false; status: number; error: string }> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      ok: false,
      status: 503,
      error:
        'Database Supabase belum dikonfigurasi pada server (.env.local). Perubahan status hanya dapat disimpan saat Supabase terhubung.',
    };
  }

  const { data: existing, error: fetchErr } = await admin
    .from('catatan_keputusan')
    .select('id, status')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return { ok: false, status: 404, error: 'Catatan keputusan tidak ditemukan.' };
  }

  const sekarang = new Date().toISOString();

  // 1. Tambah entri riwayat baru (append-only; entri lama tidak pernah diubah/dihapus)
  const { error: riwayatErr } = await admin.from('riwayat_keputusan').insert({
    keputusan_id: id,
    waktu: sekarang,
    status: input.status,
    catatan: input.catatan,
  });

  if (riwayatErr) {
    return { ok: false, status: 500, error: `Gagal menambah riwayat: ${riwayatErr.message}` };
  }

  // 2. Perbarui status terkini pada tabel induk
  const { error: updateErr } = await admin
    .from('catatan_keputusan')
    .update({ status: input.status, diperbarui_pada: sekarang })
    .eq('id', id);

  if (updateErr) {
    return { ok: false, status: 500, error: `Gagal memperbarui status: ${updateErr.message}` };
  }

  return { ok: true, waktu: sekarang };
}
