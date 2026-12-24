import { Link } from 'react-router-dom';
import { rupees } from '../../../lib/money.js';
import { Face } from '../../friends/components/Face.jsx';
import { activityLink, sayActivity } from '../lib/words.js';

const PLUS = 'M12 6v12M6 12h12';
const PEN = 'M5 19l1-4L16 5l3 3L9 18z';
const BIN = 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13';
const TICK = 'M5 12.5l4.5 4.5L19 7.5';
const BOX = 'M4 5h16v4H4zM6 9v10h12V9';
const AWAY = 'M6 12h12M13 7l5 5-5 5';
const RUPEE = 'M7 5h10M7 10h10M9 5c8 0 8 9 0 9l7 6';
/** Small badge on the photo: [colour class, icon]. */
const BADGES = {
  expense_created: ['add', PLUS],
  expense_edited: ['edit', PEN],
  expense_deleted: ['del', BIN],
  expense_restored: ['add', PLUS],
  group_created: ['people', PLUS],
  member_joined: ['people', TICK],
  group_archived: ['edit', BOX],
  group_unarchived: ['people', BOX],
  member_left: ['del', AWAY],
  member_removed: ['del', AWAY],
  member_role_changed: ['people', TICK],
  settlement_requested: ['pay', RUPEE],
  settlement_confirmed: ['add', TICK],
  settlement_rejected: ['del', PLUS],
};
const clock = (date) =>
  new Date(date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** One thing that happened: "Priya added Dinner", where, when and how much. */
export function ActivityRow({ entry, people, myId, color }) {
  const { who, did, what, end } = sayActivity(entry, myId, people);
  const [look, icon] = BADGES[entry.action] ?? BADGES.expense_edited;
  return (
    <Link to={activityLink(entry)} className="ex-row">
      <span className="ac-face" aria-hidden="true">
        <Face person={entry.actor} color={color} />
        <span className={`ac-badge ${look}`}>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={icon} />
          </svg>
        </span>
      </span>
      <span className="ex-row-what">
        <span className="ac-say">
          <b>{who}</b> {did} <b>{what}</b> {end}
        </span>
        <small>
          {(entry.expense || entry.person) && `${entry.group.name} · `}
          {clock(entry.at)}
        </small>
      </span>
      {entry.amountPaise !== undefined && (
        <span className="ac-sum">
          {entry.oldAmountPaise !== undefined && <s>{rupees(entry.oldAmountPaise)}</s>}
          <strong className={entry.action === 'expense_deleted' ? 'gone' : undefined}>
            {rupees(entry.amountPaise)}
          </strong>
        </span>
      )}
    </Link>
  );
}
