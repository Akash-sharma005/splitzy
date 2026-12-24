import { useState } from 'react';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { useAuth } from '../../auth/AuthContext.jsx';
import Confetti from '../../auth/components/Confetti.jsx';
import { useGroups } from '../../groups/hooks.js';
import { UpiModal } from './UpiModal.jsx';

/** Three small steps to get going, with a ring that fills up. Gone once they are all done. */
export function SetupCard() {
  const { user } = useAuth();
  const { data: groups } = useGroups();
  const hasGroup = groups?.length > 0;
  const [editing, setEditing] = useState(false);
  const [party, setParty] = useState(false);

  const steps = [
    { label: 'Account ready', done: true },
    {
      label: user?.upiId ? 'UPI ID added' : 'Add your UPI ID',
      done: Boolean(user?.upiId),
      action: (
        <Button variant="soft" onClick={() => setEditing(true)} aria-label="Add your UPI ID">
          Add
        </Button>
      ),
    },
    {
      label: hasGroup ? 'First group created' : 'Create a group',
      done: hasGroup,
      action: (
        <Button variant="soft" to="?new" aria-label="Create a group">
          Start
        </Button>
      ),
    },
  ];
  const done = steps.filter((s) => s.done).length;

  if (!groups) return null; // not known yet
  // Nothing left to set up (but let the confetti finish first).
  if (done === steps.length && !party) return null;

  return (
    <Card className="db-setup" aria-label="Get started">
      <div className="db-ring" role="img" aria-label={`${done} of ${steps.length} steps done`}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="db-ring" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#2557d6" />
              <stop offset="1" stopColor="#14b8a6" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="50" />
          <circle
            className="fill"
            cx="60"
            cy="60"
            r="50"
            pathLength={steps.length}
            strokeDasharray={`${done} ${steps.length}`}
          />
        </svg>
        <b aria-hidden="true">
          {done}
          <i>/{steps.length}</i>
        </b>
      </div>
      <ul>
        {steps.map((s, i) => (
          <li key={i} className={s.done ? 'done' : undefined}>
            <span>{s.done ? <Icon name="check" size={16} /> : i + 1}</span>
            {s.label}
            {!s.done && s.action}
          </li>
        ))}
      </ul>
      <UpiModal
        open={editing}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          setParty(true);
        }}
      />
      {party && <Confetti fire />}
    </Card>
  );
}
