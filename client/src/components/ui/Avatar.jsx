import { useState } from 'react';

/** Profile picture, or the first letter of the name when there is no photo (or it won't load). */
export function Avatar({ name, src, size = 42 }) {
  const [broken, setBroken] = useState(null);
  const letter = name?.trim()?.[0]?.toUpperCase() || '?';
  return (
    <span className="ui-avatar" style={{ width: size, height: size }} aria-hidden="true">
      {src && src !== broken ? <img src={src} alt="" onError={() => setBroken(src)} /> : letter}
    </span>
  );
}
