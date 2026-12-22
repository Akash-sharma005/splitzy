import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { groupsApi } from '../groups/api.js';
import { friendsApi } from './api.js';

/** Everyone I share a group with, biggest amounts first. */
export const useFriends = () => useQuery({ queryKey: qk.friends, queryFn: friendsApi.list });

/** The hidden group for just me and a friend. The server makes it the first time. */
export function useDirectGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: groupsApi.direct,
    onSuccess: (group) => qc.setQueryData(qk.group(group.id), group),
  });
}
