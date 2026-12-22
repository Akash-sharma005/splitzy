import { useEffect, useId, useRef } from 'react';
import { Icon } from './Icon.jsx';

/** Native <dialog>: focus trapping and Esc-to-close for free. Clicking outside closes it too. `className` changes the layout. */
export function Modal({ open, onClose, title, art, className = '', children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`ui-modal ${className}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      {/* Only drawn while open, so forms inside start fresh each time. */}
      {open && (
        <div className="ui-modal-body">
          <button type="button" className="ui-modal-x" onClick={onClose} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
          {art}
          <h2 id={titleId}>{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
