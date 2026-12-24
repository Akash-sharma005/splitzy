import { useEffect, useState } from 'react';

/** Before we know who is here. Says a little more when the server is still waking up. */
export function PageLoading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="page-loading" role="status">
      {slow ? 'Still loading. The first visit can take up to a minute…' : 'Loading…'}
    </div>
  );
}
