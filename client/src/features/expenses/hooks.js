import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { expensesApi } from './api.js';

/** The group's expenses, 20 at a time. `data` is the flat list. */
export const useExpenses = (groupId) =>
  useInfiniteQuery({
    queryKey: [...qk.expenses(groupId), 'list'],
    queryFn: ({ pageParam }) => expensesApi.list(groupId, { page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) => (meta.page < meta.totalPages ? meta.page + 1 : undefined),
    // Someone adding an expense between two pages can push one onto both.
    select: ({ pages }) => [
      ...new Map(pages.flatMap((p) => p.data).map((e) => [e.id, e])).values(),
    ],
  });

export const useExpense = (groupId, expenseId) =>
  useQuery({
    queryKey: qk.expense(groupId, expenseId),
    queryFn: () => expensesApi.get(groupId, expenseId),
    enabled: Boolean(groupId && expenseId),
  });

export const useExpenseHistory = (groupId, expenseId) =>
  useQuery({
    queryKey: qk.expenseHistory(groupId, expenseId),
    queryFn: () => expensesApi.history(groupId, expenseId),
  });

/** Any change to an expense moves the list, the balances and my totals. */
function useExpenseChange(groupId, mutationFn) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (expense) => {
      qc.setQueryData(qk.expense(groupId, expense.id), expense);
      qc.invalidateQueries({ queryKey: qk.groups });
      qc.invalidateQueries({ queryKey: qk.summary });
    },
  });
}

/** Adds an expense, or saves the one being edited: { expenseId, body }. */
export const useSaveExpense = (groupId) =>
  useExpenseChange(groupId, ({ expenseId, body }) =>
    expenseId ? expensesApi.update(groupId, expenseId, body) : expensesApi.create(groupId, body),
  );
export const useDeleteExpense = (groupId) =>
  useExpenseChange(groupId, (id) => expensesApi.remove(groupId, id));
export const useRestoreExpense = (groupId) =>
  useExpenseChange(groupId, (id) => expensesApi.restore(groupId, id));
