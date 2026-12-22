import { Link } from 'react-router-dom';

/**
 * Pill button. Variants: primary, secondary, ghost, danger, frost (over pictures).
 * Pass `to` to get a link that looks like a button.
 */
export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  to,
  type = 'button',
  children,
  className = '',
  ...props
}) {
  const classes = `ui-btn ui-btn-${variant} ${className}`;
  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} {...props}>
      {loading ? 'Please wait…' : children}
    </button>
  );
}
