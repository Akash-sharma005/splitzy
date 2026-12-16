import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { expensesApi } from './api.js';

export const useExpenses = (groupId, params) =>
  useQuery({
    queryKey: [...qk.expenses(groupId), params],
    queryFn: () => expensesApi.list(groupId, params),
  });

export function useCreateExpense(groupId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => expensesApi.create(groupId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.expenses(groupId) });
      qc.invalidateQueries({ queryKey: qk.balances(groupId) });
    },
  });
}
