import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  buatTokenSesiDemo,
  DEMO_COOKIE_NAME,
  verifikasiTokenSesiDemo,
} from '@/lib/data/keputusanServer';

export async function GET() {
  const store = await cookies();
  const token = store.get(DEMO_COOKIE_NAME)?.value;
  const aktif = verifikasiTokenSesiDemo(token);
  return NextResponse.json({ aktif, peran: aktif ? 'analis_demo' : 'warga' });
}

export async function POST() {
  const token = buatTokenSesiDemo();
  const res = NextResponse.json({ aktif: true, peran: 'analis_demo' });
  res.cookies.set(DEMO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ aktif: false, peran: 'warga' });
  res.cookies.set(DEMO_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
