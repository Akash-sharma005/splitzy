import { useQuery } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { dashboardApi } from './api.js';

export const useSummary = () => useQuery({ queryKey: qk.summary, queryFn: dashboardApi.summary });
export const useFriends = () => useQuery({ queryKey: qk.friends, queryFn: dashboardApi.friends });
