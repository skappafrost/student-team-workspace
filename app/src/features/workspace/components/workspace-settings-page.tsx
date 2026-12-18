'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PresenceDot } from '@/components/ui/presence-dot';
import { usePresence } from '@/features/presence/hooks/use-presence';
import type { PresenceStatus } from '@/features/presence/api/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useWorkspaceMembers } from '../hooks/use-workspace-members';
import AccountCard from '@/features/account/components/account-card';
import {
  ASSIGNABLE_WORKSPACE_ROLES,
  WorkspaceRole,
  WorkspaceMember,
  WorkspaceInvite
} from '../types';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';

// `owner` is not offered anywhere: the API refuses to assign it, and ownership
// moves through the transfer-ownership action (SEC-01). Everything else a
// caller picks here is still rank-checked server-side — assigning a role at or
// above your own is a 403 (D-3c).
const ROLES = ASSIGNABLE_WORKSPACE_ROLES;

function RoleSelect({
  value,
  onChange,
  disabled = false
}: {
  value: WorkspaceRole;
  onChange: (value: WorkspaceRole) => void | Promise<void>;
  disabled?: boolean;
}) {
  return (
    <Select
      value={value}
      onValueChange={(value) => onChange(value as WorkspaceRole)}
      disabled={disabled}
    >
      <SelectTrigger className='w-28 capitalize'>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {/* `owner` stays out of the assignable list (SEC-01, D-3c), but a row
            that already *is* the owner must still render its own value, so the
            current value is prepended when it is not assignable. */}
        {(ROLES.includes(value) ? ROLES : [value, ...ROLES]).map((role) => (
          <SelectItem key={role} value={role} className='capitalize'>
            {role}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function MemberRow({
  member,
  status,
  onRoleChange
}: {
  member: WorkspaceMember;
  status: PresenceStatus | undefined;
  onRoleChange: (id: string, role: WorkspaceRole) => void | Promise<void>;
}) {
  const initials = member.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
  const isOwner = member.role === 'owner';

  return (
    <TableRow className='border-border/50'>
      <TableCell>
        <div className='flex items-center gap-3'>
          <Avatar>
            {member.avatar ? <AvatarImage src={member.avatar} alt={member.name} /> : null}
            <AvatarFallback>{initials || member.name.slice(0, 2).toUpperCase()}</AvatarFallback>
            {status ? <PresenceDot status={status} /> : null}
          </Avatar>
          <div>
            <div className='font-medium'>{member.name}</div>
            <div className='text-muted-foreground text-sm'>{member.email}</div>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <RoleSelect
          value={member.role}
          onChange={(role) => onRoleChange(member.id, role)}
          disabled={isOwner}
        />
      </TableCell>
    </TableRow>
  );
}

function InviteRow({
  invite,
  onRoleChange,
  onCancel
}: {
  invite: WorkspaceInvite;
  onRoleChange: (id: string, role: WorkspaceRole) => void | Promise<void>;
  onCancel: (id: string) => void | Promise<void>;
}) {
  return (
    <TableRow data-invite-id={invite.id} className='border-border/50'>
      <TableCell>
        <div className='flex items-center gap-3'>
          <div className='orbit-chip orbit-chip-cyan flex size-8 items-center justify-center rounded-full'>
            <Icons.mail className='size-4' />
          </div>
          <div>
            <div className='font-medium'>{invite.email}</div>
            <div className='text-muted-foreground text-sm'>Pending invite</div>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className='flex items-center gap-2'>
          <RoleSelect value={invite.role} onChange={(role) => onRoleChange(invite.id, role)} />
          <Button
            variant='ghost'
            size='icon'
            onClick={() => onCancel(invite.id)}
            aria-label='Cancel invite'
          >
            <Icons.trash className='size-4 text-muted-foreground' />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

export default function WorkspaceSettingsPage() {
  const {
    members,
    invites,
    isLoading,
    error,
    refresh,
    updateMemberRole,
    updateInviteRole,
    sendInvite,
    cancelInvite
  } = useWorkspaceMembers();
  // `member.id` is the backend user id (`service.ts` maps `user_id ?? id`), so
  // the roster keys line up with the presence payload without a second lookup.
  const { byUser, hidden: presenceHidden } = usePresence();
  const showPresence = !presenceHidden;
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<WorkspaceRole>('member');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Only the create response carries the token, so the copy-link affordance can
  // exist exactly once — for the invitation just minted.
  const [lastInvite, setLastInvite] = useState<WorkspaceInvite | null>(null);

  const copyInviteLink = async () => {
    if (!lastInvite?.token) return;
    const url = `${window.location.origin}/invites/accept?token=${encodeURIComponent(lastInvite.token)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Invite link copied');
    } catch {
      toast.error('Could not copy the link — copy it from the address bar of a new tab.');
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter an email address.');
      return;
    }
    setIsSubmitting(true);
    try {
      const invite = await sendInvite(email.trim(), role);
      setLastInvite(invite);
      toast.success(`Invitation sent to ${email.trim()}`);
      setEmail('');
      setRole('member');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send invitation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMemberRoleChange = async (id: string, role: WorkspaceRole) => {
    try {
      await updateMemberRole(id, role);
      toast.success('Role updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update role.');
    }
  };

  const handleInviteRoleChange = async (id: string, role: WorkspaceRole) => {
    try {
      await updateInviteRole(id, role);
      toast.success('Invite role updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update invite role.');
    }
  };

  const handleCancelInvite = async (id: string) => {
    try {
      await cancelInvite(id);
      toast.success('Invite cancelled');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel invite.');
    }
  };

  return (
    <PageContainer
      pageTitle='Workspace settings'
      pageDescription='Manage members, invites, and roles.'
    >
      <div className='grid gap-6'>
        <Card className='glass orbit-panel orbit-card ring-0'>
          <CardHeader>
            <CardTitle className='orbit-display text-glow text-base font-semibold tracking-tight'>
              Invite member
            </CardTitle>
            <CardDescription>Send an invitation to join this workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className='flex flex-col gap-3 sm:flex-row sm:items-end'>
              <div className='flex-1 space-y-2'>
                <Label htmlFor='invite-email'>Email address</Label>
                <Input
                  id='invite-email'
                  type='email'
                  className='orbit-field'
                  placeholder='colleague@example.com'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className='w-full space-y-2 sm:w-40'>
                <Label htmlFor='invite-role'>Role</Label>
                <Select value={role} onValueChange={(value) => setRole(value as WorkspaceRole)}>
                  <SelectTrigger id='invite-role' className='orbit-field w-full capitalize'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r} className='capitalize'>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type='submit'
                className='gap-2 shadow-[0_0_28px_-12px_var(--primary)]'
                disabled={isSubmitting}
              >
                <Icons.add className='size-4' />
                Invite
              </Button>
            </form>

            {lastInvite?.token ? (
              <div className='glass glow-border orbit-card orbit-invite-ready mt-4 p-4'>
                <p className='text-sm font-medium'>Invitation ready for {lastInvite.email}</p>
                <p className='text-muted-foreground mt-1 text-xs'>
                  The link appears once, right now. Send it to them: they must sign in with that
                  address, and only that account can accept.
                </p>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='mt-2 gap-2'
                  onClick={() => void copyInviteLink()}
                >
                  <Icons.share className='size-4' />
                  Copy invite link
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className='glass orbit-panel orbit-card ring-0'>
          <CardHeader>
            <CardTitle className='orbit-display text-glow text-base font-semibold tracking-tight'>
              Members
            </CardTitle>
            <CardDescription>People with access to this workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className='text-muted-foreground py-8 text-center'>Loading members…</div>
            ) : error ? (
              <div className='py-8 text-center'>
                <p className='text-destructive text-sm'>Couldn&apos;t load members: {error}</p>
                <Button
                  variant='outline'
                  size='sm'
                  className='mt-3'
                  onClick={() => {
                    void refresh();
                  }}
                >
                  Retry
                </Button>
              </div>
            ) : members.length === 0 ? (
              <div className='text-muted-foreground py-8 text-center'>No members yet.</div>
            ) : (
              <Table className='orbit-table'>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead className='w-40'>Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <MemberRow
                      key={member.id}
                      member={member}
                      status={showPresence ? byUser.get(member.id)?.status : undefined}
                      onRoleChange={handleMemberRoleChange}
                    />
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {invites.length > 0 && (
          <Card className='glass orbit-panel orbit-card ring-0'>
            <CardHeader>
              <CardTitle className='orbit-display text-glow text-base font-semibold tracking-tight'>
                Pending invites
              </CardTitle>
              <CardDescription>Invitations that have not been accepted yet.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table className='orbit-table'>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead className='w-48'>Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invites.map((invite) => (
                    <InviteRow
                      key={invite.id}
                      invite={invite}
                      onRoleChange={handleInviteRoleChange}
                      onCancel={handleCancelInvite}
                    />
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        <AccountCard />
      </div>
    </PageContainer>
  );
}
