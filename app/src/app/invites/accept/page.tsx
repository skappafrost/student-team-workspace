import { getCurrentUser } from '@/lib/auth';
import { AcceptInviteCard } from '@/features/workspace/components/accept-invite-card';

/**
 * The invite link's destination. Reads the token from the query string on the
 * server (Next's `searchParams` is a promise here) and hands the card to a client
 * component, so the accept action stays an explicit click.
 */
export default async function AcceptInvitePage({
  searchParams
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = params.token;
  const token = (Array.isArray(raw) ? raw[0] : raw) ?? '';
  const user = token ? await getCurrentUser() : null;

  return <AcceptInviteCard token={token} signedInEmail={user?.email ?? null} />;
}
