import { useSlow } from '../hooks/useSlow.js';

/** Before we know who is here. Says a little more when the server is still waking up. */
export function PageLoading() {
  const slow = useSlow();
  return (
    <div className="page-loading" role="status">
      {slow ? 'Still loading. The first visit can take up to a minute…' : 'Loading…'}
    </div>
  );
}
