import { useQuery } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { activityApi } from './api.js';

export const useMyActivity = (params) =>
  useQuery({ queryKey: [...qk.activity, params], queryFn: () => activityApi.mine(params) });
export const useGroupActivity = (groupId, params) =>
  useQuery({
    queryKey: [...qk.groupActivity(groupId), params],
    queryFn: () => activityApi.group(groupId, params),
  });
