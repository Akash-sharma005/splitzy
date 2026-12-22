import { useEffect } from 'react';
import { useRestoreExpense } from '../hooks.js';

const SECONDS = { plain: 4, undo: 8 };

/** "Dinner added" for a few seconds. After a delete it also offers Undo. */
export function ExpenseToast({ toast, onDone }) {
  const restore = useRestoreExpense(toast?.groupId);
  useEffect(() => {
    if (!toast) return undefined;
    const seconds = toast.deletedId ? SECONDS.undo : SECONDS.plain;
    const timer = setTimeout(onDone, seconds * 1000);
    return () => clearTimeout(timer);
  }, [toast, onDone]);

  return (
    <div role="status">
      {toast && (
        <div className="gr-toast ex-toast" key={toast.text}>
          <span>{toast.text}</span>
          {toast.deletedId && (
            <button
              type="button"
              disabled={restore.isPending}
              onClick={() => restore.mutate(toast.deletedId, { onSettled: onDone })}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
