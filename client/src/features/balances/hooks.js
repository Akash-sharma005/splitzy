import { useQuery } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { balancesApi } from './api.js';

export const useBalances = (groupId) =>
  useQuery({ queryKey: [...qk.balances(groupId), 'all'], queryFn: () => balancesApi.all(groupId) });
export const useSimplifiedBalances = (groupId) =>
  useQuery({
    queryKey: [...qk.balances(groupId), 'simplified'],
    queryFn: () => balancesApi.simplified(groupId),
    enabled: Boolean(groupId),
  });
export const useMyBalances = (groupId) =>
  useQuery({ queryKey: [...qk.balances(groupId), 'me'], queryFn: () => balancesApi.mine(groupId) });
