import { useEffect, useRef, useState } from 'react';
import { shortName } from '../../../lib/names.js';
import { newcomers } from '../lib/people.js';

/** "Meera joined" for a few seconds when the member list grows while you are looking at it. */
export function JoinToast({ group, myId }) {
  const seen = useRef(group.members);
  const [text, setText] = useState('');

  useEffect(() => {
    const joined = newcomers(seen.current, group.members, myId);
    seen.current = group.members;
    if (joined.length)
      setText(`${joined.map((m) => shortName(m, group.members)).join(', ')} joined!`);
  }, [group.members, myId]);

  useEffect(() => {
    if (!text) return undefined;
    const timer = setTimeout(() => setText(''), 5000);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div role="status">
      {text && (
        <div className="gr-toast" key={text}>
          {text}
        </div>
      )}
    </div>
  );
}
