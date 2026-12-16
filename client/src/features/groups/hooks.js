import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { groupsApi } from './api.js';

export const useGroups = () => useQuery({ queryKey: qk.groups, queryFn: groupsApi.list });
export const useGroup = (groupId) =>
  useQuery({ queryKey: qk.group(groupId), queryFn: () => groupsApi.get(groupId) });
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
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.groups }),
  });
}

export function useJoinGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: groupsApi.join,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.groups }),
  });
}
