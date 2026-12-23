import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { settingsApi } from './api.js';

/** Your name and photo are also shown in groups, friends and activity: load those again. */
function useProfileChange(mutationFn) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (user) => {
      qc.setQueryData(qk.me, user);
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== qk.me[0] });
    },
  });
}

export const useUpdateProfile = () => useProfileChange(settingsApi.updateProfile);

/** Saves a photo, or removes it when there is none. */
export const useSavePhoto = () =>
  useProfileChange((photo) => (photo ? settingsApi.savePhoto(photo) : settingsApi.removePhoto()));

export function useChangePassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.changePassword,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.devices }),
  });
}

export const useDevices = () =>
  useQuery({ queryKey: qk.devices, queryFn: settingsApi.devices, staleTime: 0 });
