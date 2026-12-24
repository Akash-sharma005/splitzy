import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { remindersApi } from './api.js';

export const useReminder = (groupId, friendId) =>
  useQuery({
    queryKey: qk.reminder(groupId, friendId),
    queryFn: () => remindersApi.get(groupId, friendId),
    enabled: Boolean(groupId && friendId),
    staleTime: 0,
  });

export function useSendReminder(groupId, friendId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => remindersApi.send(groupId, friendId),
    // Also after an error: the friend may have paid meanwhile.
    onSettled: () => qc.invalidateQueries({ queryKey: qk.reminder(groupId, friendId) }),
  });
}
