/** Marks a screen that is scaffolded but not built yet. Delete as features land. */
export function Placeholder({ title, todo = [] }) {
  return (
    <div className="placeholder">
      <h1>{title}</h1>
      {todo.length > 0 && (
        <ul>
          {todo.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
