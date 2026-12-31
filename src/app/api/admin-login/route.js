import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const validEmail = (process.env.ADMIN_EMAIL || 'Doggerjutt39@gmail.com').trim().toLowerCase();
    const validPass = process.env.ADMIN_PASSWORD || 'Date0405';

    if (String(email || '').trim().toLowerCase() === validEmail && password === validPass) {
      return NextResponse.json({ ok: true, email: validEmail });
    }
    return NextResponse.json({ ok: false, error: 'Invalid admin credentials.' }, { status: 401 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: 'Bad request.' }, { status: 400 });
  }
}
