import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AFTER_PAYMENT, qk } from '../../lib/queryKeys.js';
import { settlementsApi } from './api.js';

/** Payments that wait for my "I got it", from all my groups. */
export const usePendingSettlements = () =>
  useQuery({ queryKey: qk.pendingSettlements, queryFn: settlementsApi.pendingForMe });

export const useSettlements = (groupId) =>
  useQuery({
    queryKey: qk.settlements(groupId),
    queryFn: () => settlementsApi.list(groupId, { limit: 100 }),
    enabled: Boolean(groupId),
    select: ({ data }) => data,
  });

export const usePayInfo = (groupId, to) =>
  useQuery({
    queryKey: [...qk.settlements(groupId), 'pay-info', to],
    queryFn: () => settlementsApi.payInfo(groupId, to),
    enabled: Boolean(groupId && to),
  });

function useSettlementChange(mutationFn) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    // Also after an error: the other person may have changed the payment meanwhile.
    onSettled: () => AFTER_PAYMENT.forEach((queryKey) => qc.invalidateQueries({ queryKey })),
  });
}
export const useSendPayment = (groupId) =>
  useSettlementChange((body) => settlementsApi.create(groupId, body));
export const useConfirmPayment = () =>
  useSettlementChange(({ group, id }) => settlementsApi.confirm(group.id, id));
export const useRejectPayment = () =>
  useSettlementChange(({ group, id }) => settlementsApi.reject(group.id, id));
export const useCancelPayment = (groupId) =>
  useSettlementChange((id) => settlementsApi.cancel(groupId, id));
