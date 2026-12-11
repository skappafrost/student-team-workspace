import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

async function getSessionCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get('session_token')?.value;
}

/**
 * The assignee picker's roster, for every member.
 *
 * It proxies `/workspaces/{id}/directory`, not `/members`: the member list is
 * admin-only and carries emails and roles, and reading it from here is exactly
 * how a non-admin used to get an empty dropdown plus a 403 nobody rendered
 * (FE-11). A refusal is forwarded with its own status so the picker can say
 * "couldn't load people" instead of silently showing none.
 */
export async function GET() {
  const sessionCookie = await getSessionCookie();
  if (!sessionCookie) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const wsRes = await fetch(`${BACKEND_URL}/workspaces`, {
    headers: { Cookie: `session_token=${sessionCookie}` },
    cache: 'no-store'
  }).catch(() => null);
  if (!wsRes) {
    return NextResponse.json({ error: 'Backend unreachable' }, { status: 503 });
  }
  if (!wsRes.ok) {
    return NextResponse.json({ error: 'Failed to load workspaces' }, { status: wsRes.status });
  }
  const workspaces = (await wsRes.json().catch(() => [])) as Array<{ id: string }>;
  const workspaceId = workspaces[0]?.id;
  if (!workspaceId) {
    return NextResponse.json({ error: 'No workspace found' }, { status: 404 });
  }

  const res = await fetch(`${BACKEND_URL}/workspaces/${workspaceId}/directory`, {
    headers: { Cookie: `session_token=${sessionCookie}` },
    cache: 'no-store'
  }).catch(() => null);
  if (!res) {
    return NextResponse.json({ error: 'Backend unreachable' }, { status: 503 });
  }
  const data = (await res.json().catch(() => null)) as
    | Array<{ user_id: string; display_name: string }>
    | { detail?: string }
    | null;
  if (!res.ok) {
    const detail = data && !Array.isArray(data) ? data.detail : undefined;
    return NextResponse.json(
      { error: detail || 'Failed to load the workspace directory' },
      { status: res.status }
    );
  }
  return NextResponse.json({ directory: Array.isArray(data) ? data : [] });
}
