import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { notificationsApi } from './api.js';

export const useNotifications = () =>
  useQuery({ queryKey: qk.notifications, queryFn: () => notificationsApi.list(), retry: false });

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.notifications }),
  });
}
