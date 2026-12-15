import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ambilSemuaKeputusanServer,
  cekRateLimitPenulisan,
  CreateKeputusanSchema,
  DEMO_COOKIE_NAME,
  simpanKeputusanBaruServer,
  verifikasiTokenSesiDemo,
} from '@/lib/data/keputusanServer';

function getClientKey(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() || 'unknown';
  return req.headers.get('x-real-ip') || 'local';
}

export async function GET() {
  const hasil = await ambilSemuaKeputusanServer();
  return NextResponse.json(hasil, { status: 200 });
}

export async function POST(req: Request) {
  const store = await cookies();
  const token = store.get(DEMO_COOKIE_NAME)?.value;
  if (!verifikasiTokenSesiDemo(token)) {
    return NextResponse.json(
      {
        error:
          'Akses penulisan ditolak. Aktifkan Peran Demo Analis terlebih dahulu untuk mencatat keputusan.',
      },
      { status: 401 },
    );
  }

  const rate = cekRateLimitPenulisan(getClientKey(req));
  if (!rate.diizinkan) {
    return NextResponse.json(
      {
        error: `Terlalu banyak permintaan penyimpanan. Coba lagi dalam ${rate.cobaLagiDetik} detik.`,
      },
      { status: 429, headers: { 'Retry-After': String(rate.cobaLagiDetik) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = CreateKeputusanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Data keputusan tidak valid.',
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  const saved = await simpanKeputusanBaruServer(parsed.data);
  if (!saved.ok) {
    return NextResponse.json({ error: saved.error }, { status: saved.status });
  }

  return NextResponse.json({ data: saved.data }, { status: 201 });
}
