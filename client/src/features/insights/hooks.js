import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { insightsApi } from './api.js';

export const useMyInsights = (month) =>
  useQuery({
    queryKey: qk.myInsights(month),
    queryFn: () => insightsApi.mine(month),
    placeholderData: keepPreviousData, // the jars fill or empty instead of vanishing
  });

const categoryExpenses = (month, category) => ({
  queryKey: qk.categoryExpenses(month, category),
  queryFn: () => insightsApi.expenses(month, category),
});
/** `category` can be null: then nothing is asked. */
export const useCategoryExpenses = (month, category) =>
  useQuery({ ...categoryExpenses(month, category), enabled: Boolean(category) });

const groupInsights = (groupId) => ({
  queryKey: qk.groupInsights(groupId),
  queryFn: () => insightsApi.group(groupId),
});
export const useGroupInsights = (groupId, enabled = true) =>
  useQuery({ ...groupInsights(groupId), enabled });

/** Asks early, when the pointer or finger touches the link, so the answer is there sooner. */
export function useInsightsAhead() {
  const qc = useQueryClient();
  const ahead = (query) => qc.prefetchQuery({ ...query, staleTime: 10_000 });
  return {
    category: (month, category) => ahead(categoryExpenses(month, category)),
    group: (groupId) => ahead(groupInsights(groupId)),
  };
}
