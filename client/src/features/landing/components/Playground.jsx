import { useRef, useState } from 'react';
import {
  DEFAULT_EXPENSES,
  DEFAULT_PEOPLE,
  MAX_PEOPLE,
  addPerson,
  computeGroup,
  edgePath,
  emojiFor,
  layoutNodes,
  parseRupees,
  randomExpenses,
} from '../lib/playground.js';
import { useToast } from '../lib/toast.js';
import { rupees, wholeRupees } from '../lib/format.js';

/** "Try it yourself": a demo Goa group. Add or remove friends and bills, and see the debt graph. */
export default function Playground() {
  const toast = useToast();
  const [people, setPeople] = useState(DEFAULT_PEOPLE);
  const [expenses, setExpenses] = useState(DEFAULT_EXPENSES);
  const [mode, setMode] = useState('simple');
  const [friend, setFriend] = useState('');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(DEFAULT_PEOPLE[0].id);
  const nextId = useRef(100);

  const { net, raw, simple } = computeGroup(people, expenses);
  const edges = mode === 'raw' ? raw : simple;
  const total = expenses.reduce((a, e) => a + e.amountPaise, 0);
  const sum = net.reduce((a, b) => a + b, 0);
  const nameOf = (id) => people.find((p) => p.id === id)?.name ?? '?';
  const payer = people.some((p) => p.id === paidBy) ? paidBy : people[0]?.id;

  function addFriend(e) {
    e.preventDefault();
    const name = friend.trim();
    if (!name) return;
    if (people.length >= MAX_PEOPLE) {
      toast(`This demo holds up to ${MAX_PEOPLE} friends`);
      return;
    }
    setPeople(addPerson(people, name, nextId.current++));
    setFriend('');
  }

  function removeFriend(id) {
    if (people.length <= 2) {
      toast('A group needs at least 2 people');
      return;
    }
    setPeople(people.filter((p) => p.id !== id));
    setExpenses(expenses.filter((x) => x.paidBy !== id));
  }

  function addExpense(e) {
    e.preventDefault();
    const paise = parseRupees(amount);
    if (!paise) {
      toast('Enter an amount in rupees');
      return;
    }
    const d = desc.trim() || 'Something fun';
    setExpenses([
      { id: nextId.current++, emoji: emojiFor(d), desc: d, amountPaise: paise, paidBy: payer },
      ...expenses,
    ]);
    setDesc('');
    setAmount('');
    toast(`Added ${rupees(paise)}, split ${people.length} ways to the paisa`);
  }

  function shuffle() {
    setExpenses(randomExpenses(people, () => nextId.current++));
  }

  return (
    <section id="x-play" className="y-sec">
      <div className="y-wrap">
        <div className="y-head">
          <p className="y-eye">Try it yourself</p>
          <h2 className="y-h2">
            Plan a Goa weekend. <em>Watch the maths vanish.</em>
          </h2>
          <p className="y-lead">
            Add friends and expenses. Splitzy works out every share to the paisa, then shrinks a
            mess of IOUs into the fewest UPI payments.
          </p>
        </div>

        <div className="y-play">
          <div className="y-card y-in">
            <div className="y-row y-between">
              <h3 className="y-h3">Group · Goa Weekend</h3>
              <button type="button" className="y-chipbtn" onClick={shuffle}>
                🎲 Shuffle
              </button>
            </div>
            <div className="y-people">
              {people.map((p) => (
                <span key={p.id} className="y-person">
                  <i style={{ background: p.color }}>{p.name[0].toUpperCase()}</i>
                  {p.name}
                  <button
                    type="button"
                    aria-label={`Remove ${p.name}`}
                    onClick={() => removeFriend(p.id)}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <form className="y-addp" onSubmit={addFriend}>
              <input
                value={friend}
                onChange={(e) => setFriend(e.target.value)}
                maxLength={12}
                placeholder="Add a friend…"
                aria-label="Friend name"
              />
              <button type="submit" aria-label="Add friend">
                ＋
              </button>
            </form>
            <div className="y-exps">
              {expenses.map((x) => (
                <div key={x.id} className="y-exp">
                  <i>{x.emoji}</i>
                  <div>
                    <b>{x.desc}</b>
                    <small>
                      {nameOf(x.paidBy)} paid · split {people.length} ways
                    </small>
                  </div>
                  <span className="y-mono">{rupees(x.amountPaise)}</span>
                  <button
                    type="button"
                    aria-label={`Delete ${x.desc}`}
                    onClick={() => setExpenses(expenses.filter((y) => y.id !== x.id))}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <form className="y-adde" onSubmit={addExpense}>
              <input
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="What for? e.g. Beach shack"
                maxLength={22}
                aria-label="Expense name"
              />
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                type="number"
                min="1"
                max="200000"
                step="0.01"
                placeholder="₹ Amount"
                aria-label="Amount in rupees"
              />
              <select
                aria-label="Paid by"
                value={payer}
                onChange={(e) => setPaidBy(Number(e.target.value))}
              >
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    Paid by {p.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="y-btn">
                Add expense
              </button>
            </form>
          </div>

          <div className="y-card y-dark y-out">
            <div className="y-row y-between">
              <div className="y-seg" role="group" aria-label="Graph mode">
                <button
                  type="button"
                  className={mode === 'raw' ? 'on' : undefined}
                  aria-pressed={mode === 'raw'}
                  onClick={() => setMode('raw')}
                >
                  Who owes whom
                </button>
                <button
                  type="button"
                  className={mode === 'simple' ? 'on' : undefined}
                  aria-pressed={mode === 'simple'}
                  onClick={() => setMode('simple')}
                >
                  Simplified ✨
                </button>
              </div>
              <span className="y-pay">
                <b>{edges.length}</b> UPI payment{edges.length === 1 ? '' : 's'}{' '}
                {mode === 'simple' && raw.length > simple.length && <s>{raw.length}</s>}
              </span>
            </div>
            <DebtGraph
              people={people}
              net={net}
              edges={edges}
              curved={mode === 'raw'}
              empty={!expenses.length}
            />
            <div className="y-bal">
              {people.map((p, i) => (
                <div key={p.id}>
                  {p.name}
                  <b className={net[i] > 0 ? 'pos' : net[i] < 0 ? 'neg' : undefined}>
                    {net[i] > 0
                      ? `gets ${rupees(net[i])}`
                      : net[i] < 0
                        ? `owes ${rupees(-net[i])}`
                        : 'settled ✓'}
                  </b>
                </div>
              ))}
            </div>
            <p className="y-check">
              {expenses.length} expenses · {rupees(total)} total · balances sum to {rupees(sum)} ✓
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function DebtGraph({ people, net, edges, curved, empty }) {
  const pos = layoutNodes(people.length);
  const color = curved ? '#7CA2FF' : '#5EEAD4';
  const cy = 208;
  return (
    <svg id="yp-graph" viewBox="0 0 520 420" role="img" aria-label="Debt graph">
      <defs>
        <marker
          id="yar"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0L10 5L0 10z" fill={color} />
        </marker>
        <filter id="ygl">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      {edges.map(([a, b, v]) => {
        const { d, lx, ly } = edgePath(pos[a], pos[b], curved);
        const label = wholeRupees(v);
        const w = label.length * 7.6 + 16;
        return (
          <g key={`${a}-${b}`}>
            <path className="edge" d={d} stroke={color} markerEnd="url(#yar)" />
            <g className="lbl" transform={`translate(${lx - w / 2},${ly - 11})`}>
              <rect width={w} height="22" rx="11" />
              <text x={w / 2} y="15" textAnchor="middle">
                {label}
              </text>
            </g>
          </g>
        );
      })}
      {people.map((p, i) => {
        const [x, y] = pos[i];
        const v = net[i];
        const above = y < cy;
        return (
          <g key={p.id} className="node">
            <circle cx={x} cy={y} r="38" fill={p.color} opacity=".25" filter="url(#ygl)" />
            <circle className="r" cx={x} cy={y} r="33" stroke={p.color} />
            <circle cx={x} cy={y} r="27" fill={p.color} />
            <text className="n" x={x} y={y + 5} textAnchor="middle">
              {p.name[0].toUpperCase()}
            </text>
            <text className="t" x={x} y={y + (above ? -44 : 52)} textAnchor="middle">
              {p.name}
            </text>
            <text
              className="v"
              x={x}
              y={y + (above ? -58 : 66)}
              textAnchor="middle"
              fill={v > 0 ? '#5EEAD4' : v < 0 ? '#FBBF24' : '#8A96AD'}
            >
              {v > 0 ? '+' : v < 0 ? '−' : ''}
              {wholeRupees(Math.abs(v))}
            </text>
          </g>
        );
      })}
      {empty && (
        <text
          x="260"
          y="196"
          textAnchor="middle"
          fill="#8A96AD"
          style={{ font: "500 14px 'Plus Jakarta Sans'" }}
        >
          Add an expense to see who owes whom
        </text>
      )}
    </svg>
  );
}
