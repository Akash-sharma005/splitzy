export function Card({ title, actions, children, className = '', ...props }) {
  return (
    <section className={`ui-card ${className}`} {...props}>
      {(title || actions) && (
        <header className="ui-card-head">
          {title && <h2>{title}</h2>}
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}
