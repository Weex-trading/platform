import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const { email, password } = await req.json();
    const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envPass = process.env.ADMIN_PASSWORD || '';

    if (!envEmail || !envPass) {
      return NextResponse.json(
        { ok: false, error: 'ADMIN_EMAIL / ADMIN_PASSWORD not configured in Vercel Environment Variables.' },
        { status: 500 }
      );
    }

    if (
      String(email || '').trim().toLowerCase() === envEmail &&
      String(password || '') === envPass
    ) {
      return NextResponse.json({ ok: true, email: envEmail });
    }

    return NextResponse.json(
      { ok: false, error: 'Invalid admin credentials.' },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Bad request.' }, { status: 400 });
  }
}
