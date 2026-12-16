import { NextResponse } from 'next/server';
import { z } from 'zod';
import provinsiMapJson from '@/data/snapshot/provinsi-map.json';

interface ProvinsiMapEntry {
  provinsiId: string;
  nama: string;
  pihpsNama: string | null;
}

const PROVINSI_MAP = provinsiMapJson as ProvinsiMapEntry[];

const QuerySchema = z.object({
  provinsiId: z.string().regex(/^\d{2}$/),
});

export interface BpsIndikatorItem {
  id: string;
  judul: string;
  nilai: string;
  satuan: string;
  periode: string;
}

export interface BpsBrsItem {
  id: string;
  judul: string;
  tanggalRilis: string;
  pdfUrl: string | null;
}

const KATA_KUNCI_PANGAN = [
  'inflasi',
  'pangan',
  'beras',
  'padi',
  'ntp',
  'nilai tukar petani',
  'harga',
  'konsumen',
  'pertanian',
  'cabai',
];

function skorRelevansi(judul: string): number {
  const lower = judul.toLowerCase();
  let skor = 0;
  for (const kw of KATA_KUNCI_PANGAN) {
    if (lower.includes(kw)) skor += 1;
  }
  return skor;
}

function ekstrakArrayBps(json: unknown): Record<string, unknown>[] {
  if (!json || typeof json !== 'object') return [];
  const obj = json as { status?: string; data?: unknown };
  if (obj.status !== 'OK' || !Array.isArray(obj.data)) return [];
  // Format standar WebAPI BPS v1: data = [paginationMeta, itemsArray]
  const items = obj.data[1];
  return Array.isArray(items) ? (items as Record<string, unknown>[]) : [];
}

async function fetchBpsList(
  model: 'indicators' | 'pressrelease',
  domain: string,
  apiKey: string,
): Promise<Record<string, unknown>[]> {
  const url = `https://webapi.bps.go.id/v1/api/list/model/${model}/lang/ind/domain/${domain}/key/${encodeURIComponent(apiKey)}/`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'NUSANTARA-PULSE-TECHCOMFEST-Student-Project/1.0',
    },
    signal: AbortSignal.timeout(8_000),
    next: { revalidate: 3600 },
  });
  if (!res.ok) return [];
  const json: unknown = await res.json();
  return ekstrakArrayBps(json);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    provinsiId: searchParams.get('provinsiId'),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Parameter provinsiId harus berupa 2 digit kode BPS (mis. 35).' },
      { status: 400 },
    );
  }

  const { provinsiId } = parsed.data;
  const prov = PROVINSI_MAP.find((p) => p.provinsiId === provinsiId);
  if (!prov) {
    return NextResponse.json(
      { error: `Kode provinsi BPS ${provinsiId} tidak ditemukan.` },
      { status: 404 },
    );
  }

  const domainProvinsi = `${provinsiId}00`;
  const bpsApiKey = process.env.BPS_API_KEY?.trim();

  if (!bpsApiKey) {
    return NextResponse.json({
      tersedia: false,
      terkonfigurasi: false,
      statusData: null,
      sumber: 'WebAPI Resmi Badan Pusat Statistik (BPS)',
      urlPortal: 'https://webapi.bps.go.id/developer/',
      provinsiId,
      namaProvinsi: prov.nama,
      domainBps: domainProvinsi,
      cakupan: `Provinsi ${prov.nama} (${domainProvinsi})`,
      indikator: [] as BpsIndikatorItem[],
      brs: [] as BpsBrsItem[],
      pesan:
        'Integrasi WebAPI BPS bersifat opsional dan belum aktif karena BPS_API_KEY belum diisi di .env.local / Vercel. Data harga utama PIHPS Bank Indonesia tetap berjalan penuh.',
      diambilPada: new Date().toISOString(),
    });
  }

  try {
    let domainAktif = domainProvinsi;
    let cakupan = `BPS Provinsi ${prov.nama} (domain ${domainProvinsi})`;

    let [rawIndikator, rawBrs] = await Promise.all([
      fetchBpsList('indicators', domainProvinsi, bpsApiKey),
      fetchBpsList('pressrelease', domainProvinsi, bpsApiKey),
    ]);

    // Untuk provinsi pemekaran baru yang belum memiliki domain sendiri di WebAPI BPS, fallback jujur ke domain 0000 (Nasional)
    if (rawIndikator.length === 0 && rawBrs.length === 0) {
      domainAktif = '0000';
      cakupan = 'BPS Nasional (domain 0000 — domain provinsi belum tersedia di WebAPI BPS)';
      [rawIndikator, rawBrs] = await Promise.all([
        fetchBpsList('indicators', '0000', bpsApiKey),
        fetchBpsList('pressrelease', '0000', bpsApiKey),
      ]);
    }

    const indikator: BpsIndikatorItem[] = rawIndikator
      .map((item, idx) => {
        const nilaiRaw = item.value;
        const nilaiStr =
          typeof nilaiRaw === 'number'
            ? String(nilaiRaw).replace('.', ',')
            : String(nilaiRaw ?? '').trim();
        return {
          id: String(item.indicator_id ?? item.id ?? `ind-${idx}`),
          judul: String(item.title ?? item.name ?? '').trim(),
          nilai: nilaiStr,
          satuan: String(item.unit ?? '').trim(),
          periode: String(item.periode ?? item.period ?? item.data_source ?? '').trim(),
        };
      })
      .filter((item) => item.judul.length > 0 && item.nilai.length > 0)
      .sort((a, b) => skorRelevansi(b.judul) - skorRelevansi(a.judul))
      .slice(0, 3);

    const brs: BpsBrsItem[] = rawBrs
      .map((item, idx) => {
        const pdfRaw = String(item.pdf ?? '').trim();
        return {
          id: String(item.brs_id ?? `brs-${idx}`),
          judul: String(item.title ?? '').trim(),
          tanggalRilis: String(item.rl_date ?? '').trim(),
          pdfUrl: pdfRaw.startsWith('http') ? pdfRaw : null,
        };
      })
      .filter((item) => item.judul.length > 0)
      .sort((a, b) => skorRelevansi(b.judul) - skorRelevansi(a.judul))
      .slice(0, 2);

    const adaHasil = indikator.length > 0 || brs.length > 0;

    return NextResponse.json({
      tersedia: adaHasil,
      terkonfigurasi: true,
      statusData: adaHasil ? 'AKTUAL' : null,
      sumber: 'WebAPI Resmi Badan Pusat Statistik (BPS)',
      urlPortal: 'https://www.bps.go.id',
      provinsiId,
      namaProvinsi: prov.nama,
      domainBps: domainAktif,
      cakupan,
      indikator,
      brs,
      pesan: adaHasil
        ? null
        : 'WebAPI BPS tidak mengembalikan indikator strategis atau BRS untuk domain ini (periksa validitas BPS_API_KEY).',
      diambilPada: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      tersedia: false,
      terkonfigurasi: true,
      statusData: null,
      sumber: 'WebAPI Resmi Badan Pusat Statistik (BPS)',
      urlPortal: 'https://www.bps.go.id',
      provinsiId,
      namaProvinsi: prov.nama,
      domainBps: domainProvinsi,
      cakupan: `BPS Provinsi ${prov.nama} (${domainProvinsi})`,
      indikator: [] as BpsIndikatorItem[],
      brs: [] as BpsBrsItem[],
      pesan:
        'Gagal menghubungi WebAPI BPS dalam 8 detik. Data harga utama PIHPS Bank Indonesia tetap tersedia penuh.',
      diambilPada: new Date().toISOString(),
    });
  }
}
