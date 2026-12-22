import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { qk } from '../../lib/queryKeys.js';
import { activityApi } from './api.js';

/** What happened in all my groups, 20 at a time. `kind`: 'expenses', 'people' or nothing. */
export const useMyActivity = (kind) =>
  useInfiniteQuery({
    queryKey: [...qk.activity, kind ?? 'all'],
    queryFn: ({ pageParam }) => activityApi.mine({ page: pageParam, kind }),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) => (meta.page < meta.totalPages ? meta.page + 1 : undefined),
    placeholderData: keepPreviousData, // no empty flash when switching the filter
    // Something new between two pages can push one entry onto both.
    select: ({ pages }) => [
      ...new Map(pages.flatMap((p) => p.data).map((a) => [a.id, a])).values(),
    ],
  });
