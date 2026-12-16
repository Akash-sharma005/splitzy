import { useQuery } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { insightsApi } from './api.js';

export const useMyInsights = (month) =>
  useQuery({ queryKey: qk.insights(month), queryFn: () => insightsApi.mine(month) });
