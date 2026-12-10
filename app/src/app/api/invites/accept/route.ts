import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

/**
 * Redeem an invitation by its token.
 *
 * The page at `/invites/accept` is the reason this exists: the token is handed to
 * the admin once (see `InviteCreated` in `backend/schemas.py`), copied into a
 * link, and this is the endpoint that link calls. Nothing about it needs admin
 * rights — the backend accepts the invitation only when the session's account
 * address matches the one the invitation names.
 */
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session_token')?.value;
  if (!sessionCookie) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { token?: string };
  const token = (body.token ?? '').trim();
  if (!token) {
    return NextResponse.json({ error: 'token is required' }, { status: 400 });
  }

  const res = await fetch(`${BACKEND_URL}/invites/accept`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `session_token=${sessionCookie}`
    },
    body: JSON.stringify({ token }),
    cache: 'no-store'
  }).catch(() => null);
  if (!res) {
    return NextResponse.json({ error: 'Backend unreachable' }, { status: 503 });
  }

  if (!res.ok) {
    // FastAPI's envelope is `{detail: "..."}`; keep it readable instead of
    // handing the page an unparseable body.
    const payload = (await res.json().catch(() => null)) as { detail?: string } | null;
    return NextResponse.json(
      { error: payload?.detail || `Could not accept the invitation (${res.status})` },
      { status: res.status }
    );
  }

  const membership = (await res.json()) as Record<string, unknown>;
  return NextResponse.json({ membership });
}
