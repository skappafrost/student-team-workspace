'use client';

import { useQuery } from '@tanstack/react-query';

import { getWorkspaceDirectory } from '../service';

/**
 * The people a task can be assigned to, readable by every member.
 *
 * It replaces `useWorkspaceMembers()` in the assignee picker: that hook reads
 * the admin-only member list, so a plain member's dropdown was empty and the
 * 403 behind it was never rendered (FE-11). `error` is returned rather than
 * swallowed — an empty picker must be able to say why it is empty.
 */
export const directoryQueryKey = ['workspace', 'directory'] as const;

export function useWorkspaceDirectory() {
  const query = useQuery({
    queryKey: directoryQueryKey,
    queryFn: getWorkspaceDirectory,
    staleTime: 60_000
  });

  return {
    people: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error
  };
}
