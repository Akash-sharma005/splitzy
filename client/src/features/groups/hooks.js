import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AFTER_JOIN, qk } from '../../lib/queryKeys.js';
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
    onSuccess: (group) => {
      AFTER_JOIN.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
      qc.setQueryData(qk.group(group.id), group); // the next screen can show it right away
    },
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
