import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  cekRateLimitPenulisan,
  DEMO_COOKIE_NAME,
  tambahStatusRiwayatServer,
  UpdateStatusKeputusanSchema,
  verifikasiTokenSesiDemo,
} from '@/lib/data/keputusanServer';

function getClientKey(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() || 'unknown';
  return req.headers.get('x-real-ip') || 'local';
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const store = await cookies();
  const token = store.get(DEMO_COOKIE_NAME)?.value;
  if (!verifikasiTokenSesiDemo(token)) {
    return NextResponse.json(
      {
        error:
          'Akses penulisan ditolak. Aktifkan Peran Demo Analis terlebih dahulu untuk memperbarui status keputusan.',
      },
      { status: 401 },
    );
  }

  const rate = cekRateLimitPenulisan(getClientKey(req));
  if (!rate.diizinkan) {
    return NextResponse.json(
      {
        error: `Terlalu banyak permintaan pembaruan. Coba lagi dalam ${rate.cobaLagiDetik} detik.`,
      },
      { status: 429, headers: { 'Retry-After': String(rate.cobaLagiDetik) } },
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json({ error: 'ID catatan keputusan tidak valid.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = UpdateStatusKeputusanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Input pembaruan status tidak valid.',
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  const updated = await tambahStatusRiwayatServer(id, parsed.data);
  if (!updated.ok) {
    return NextResponse.json({ error: updated.error }, { status: updated.status });
  }

  return NextResponse.json({ ok: true, waktu: updated.waktu }, { status: 200 });
}
