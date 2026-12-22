/** Profile picture, or the first letter of the name when there is no photo. */
export function Avatar({ name, src, size = 42 }) {
  const letter = name?.trim()?.[0]?.toUpperCase() || '?';
  return (
    <span className="ui-avatar" style={{ width: size, height: size }} aria-hidden="true">
      {src ? <img src={src} alt="" /> : letter}
    </span>
  );
}
