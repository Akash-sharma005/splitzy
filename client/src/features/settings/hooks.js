import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { settingsApi } from './api.js';

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.updateProfile,
    onSuccess: (user) => qc.setQueryData(qk.me, user),
  });
}

export const useChangePassword = () => useMutation({ mutationFn: settingsApi.changePassword });
