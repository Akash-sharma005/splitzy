import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AFTER_GROUP, AFTER_JOIN, qk } from '../../lib/queryKeys.js';
import { groupsApi } from './api.js';

export const useGroups = () => useQuery({ queryKey: qk.groups, queryFn: groupsApi.list });
export const useGroup = (groupId) =>
  useQuery({
    queryKey: qk.group(groupId),
    queryFn: () => groupsApi.get(groupId),
    enabled: Boolean(groupId),
  });
export const useInviteLink = (groupId) =>
  useQuery({ queryKey: qk.invite(groupId), queryFn: () => groupsApi.invite(groupId) });
export const useBudget = (groupId, enabled = true) =>
  useQuery({ queryKey: qk.budget(groupId), queryFn: () => groupsApi.budget(groupId), enabled });
export const useInvitePreview = (token) =>
  useQuery({
    queryKey: ['invite', token],
    queryFn: () => groupsApi.previewInvite(token),
    retry: false,
  });

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: groupsApi.create,
    onSuccess: (group) => qc.setQueryData(qk.group(group.id), group), // the next screen shows it right away
    // Also after an error: when only the answer got lost, the group is there.
    onSettled: () => AFTER_JOIN.forEach((queryKey) => qc.invalidateQueries({ queryKey })),
  });
}

/** Admins only: turn the link off. Nobody can join until a new one is made. */
export function useTurnOffInviteLink(groupId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => groupsApi.disableInvite(groupId),
    onSuccess: (link) => qc.setQueryData(qk.invite(groupId), link),
  });
}

/** Admins only: a fresh link. The old one stops working. */
export function useNewInviteLink(groupId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => groupsApi.resetInvite(groupId),
    onSuccess: (link) => qc.setQueryData(qk.invite(groupId), link),
  });
}

export function useJoinGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: groupsApi.join,
    onSuccess: () =>
      [...AFTER_JOIN, qk.recentExpenses].forEach((queryKey) => qc.invalidateQueries({ queryKey })),
  });
}

/** A change to a group you stay in: the server sends the group back. */
function useGroupChange(groupId, mutationFn) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (group) => qc.setQueryData(qk.group(groupId), group),
    // Also after an error: someone else may have changed the group meanwhile.
    onSettled: () => AFTER_GROUP.forEach((queryKey) => qc.invalidateQueries({ queryKey })),
  });
}
export const useUpdateGroup = (groupId) =>
  useGroupChange(groupId, (body) => groupsApi.update(groupId, body));
export const useSetArchived = (groupId) =>
  useGroupChange(groupId, (on) => (on ? groupsApi.archive : groupsApi.unarchive)(groupId));
export const useSetRole = (groupId) =>
  useGroupChange(groupId, ({ userId, role }) => groupsApi.setRole(groupId, userId, role));
export const useRemoveMember = (groupId) =>
  useGroupChange(groupId, (userId) => groupsApi.removeMember(groupId, userId));

/** After this the group can't be opened any more, so it isn't loaded again, only marked as old. */
function useGoodbye(groupId, mutationFn) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      const isIt = (query) => query.queryKey[1] === groupId;
      // Off the list at once, not only when the server's new list arrives.
      qc.setQueryData(qk.groups, (list) => list?.filter((g) => g.id !== groupId));
      AFTER_GROUP.forEach((queryKey) =>
        qc.invalidateQueries({ queryKey, predicate: (q) => !isIt(q) }),
      );
      qc.invalidateQueries({ queryKey: qk.group(groupId), refetchType: 'none' });
    },
    onError: () => qc.invalidateQueries({ queryKey: qk.group(groupId) }),
  });
}
export const useLeaveGroup = (groupId) => useGoodbye(groupId, () => groupsApi.leave(groupId));
export const useDeleteGroup = (groupId) => useGoodbye(groupId, () => groupsApi.remove(groupId));
