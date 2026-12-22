import { Icon } from './Icon.jsx';

/** A page that is not built yet: floating icon, title, one short line. Replace as pages land. */
export function Placeholder({ title, icon = 'compass', line, soon = true, children }) {
  return (
    <section className="ui-soon">
      <title>{`${title} · Splitzy`}</title>
      <div className="ui-soon-art" aria-hidden="true">
        <i />
        <i />
        <span>
          <Icon name={icon} size={44} />
        </span>
      </div>
      <h1>{title}</h1>
      {line && <p>{line}</p>}
      {soon && <span className="ui-badge ui-badge-info">Coming soon</span>}
      {children}
    </section>
  );
}
