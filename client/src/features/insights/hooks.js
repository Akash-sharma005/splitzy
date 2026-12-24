import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { insightsApi } from './api.js';

export const useMyInsights = (month) =>
  useQuery({
    queryKey: qk.myInsights(month),
    queryFn: () => insightsApi.mine(month),
    placeholderData: keepPreviousData, // the jars fill or empty instead of vanishing
  });

export const useCategoryExpenses = (month, category) =>
  useQuery({
    queryKey: qk.categoryExpenses(month, category),
    queryFn: () => insightsApi.expenses(month, category),
  });

export const useGroupInsights = (groupId) =>
  useQuery({ queryKey: qk.groupInsights(groupId), queryFn: () => insightsApi.group(groupId) });
