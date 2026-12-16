import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { settlementsApi } from './api.js';

export const usePendingSettlements = () =>
  useQuery({ queryKey: qk.pendingSettlements, queryFn: settlementsApi.pendingForMe });

export function useConfirmSettlement(groupId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => settlementsApi.confirm(groupId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.pendingSettlements });
      qc.invalidateQueries({ queryKey: qk.balances(groupId) });
    },
  });
}
