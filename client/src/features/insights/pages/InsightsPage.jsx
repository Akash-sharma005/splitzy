import { lazy, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CATEGORIES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { Sky } from '../../../components/three/Sky.jsx';
import { rupees } from '../../../lib/money.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { CategoryIcon } from '../../expenses/components/CategoryIcon.jsx';
import { CATEGORY_INFO } from '../../expenses/lib/categories.js';
import { dayLabel } from '../../expenses/lib/dates.js';
import { Bar, CategoryBars } from '../components/CategoryBars.jsx';
import { JarStill } from '../components/JarStill.jsx';
import { SpendLine } from '../components/SpendLine.jsx';
import { useCategoryExpenses, useInsightsAhead, useMyInsights } from '../hooks.js';
import { runningTotal } from '../lib/chart.js';
import { monthFrom, monthName, shiftMonth, todayInIndia } from '../lib/months.js';

// three.js is only downloaded when the shelf is actually shown.
const JarScene = lazy(() => import('../three/JarScene.jsx'));

const total = (list) => list.reduce((a, b) => a + b, 0);

/** Where my money goes, one month at a time: my share of every expense, in all my groups. */
export default function InsightsPage() {
  const [params, setParams] = useSearchParams();
  const [hover, setHover] = useState(null);
  const today = todayInIndia();
  const month = monthFrom(params.get('month'), today);
  const asked = params.get('category');
  const category = CATEGORIES.includes(asked) ? asked : null;
  const { data, error, isPlaceholderData, refetch } = useMyInsights(month);
  useCategoryExpenses(month, category); // asked now, so it doesn't wait for the page
  const ahead = useInsightsAhead();
  if (error && !data) {
    return (
      <div className="gr-problem" role="alert">
        <p>{authErrorMessage(error)}</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  if (!data) return <p role="status">Adding up your month…</p>;

  const go = (by) => setParams({ month: shiftMonth(month, by) }, { replace: true });
  const isNow = month === today.slice(0, 7);
  const name = monthName(month, today);
  const before = monthName(shiftMonth(month, -1), today);
  // This month is compared with the same days of last month, a finished one with all of it.
  const upTo = isNow ? Number(today.slice(8)) : 31;
  const lastTotal = total(data.lastDaily);
  const then = total(data.lastDaily.slice(0, upTo));
  const less = then - data.totalPaise;
  const days = Array.from(
    { length: Math.max(data.daily.length, data.lastDaily.length) },
    (_, i) => `${i + 1}`,
  );
  const spent = data.totalPaise > 0;
  const topGroup = data.byGroup[0]?.amountPaise || 1;

  return (
    <>
      <title>Insights · Splitzy</title>
      <section className={`gr-banner in-hero ${isPlaceholderData ? 'in-wait' : ''}`}>
        <Sky
          look="jars"
          scene={JarScene}
          drawing={JarStill}
          parts={data.byCategory}
          hover={hover}
          wideX={0.225}
          paused={Boolean(category) || params.has('add')}
        />
        <div className="gr-banner-copy in-copy">
          <h1 className="in-sr">Insights</h1>
          <div className="in-month">
            <button type="button" onClick={() => go(-1)} aria-label="Month before">
              <Icon name="next" size={18} />
            </button>
            <b aria-live="polite">{name}</b>
            <button type="button" onClick={() => go(1)} disabled={isNow} aria-label="Month after">
              <Icon name="next" size={18} />
            </button>
          </div>
          <div className="in-total">
            <small>{spent ? 'You spent' : 'Nothing spent'}</small>
            <strong>{rupees(data.totalPaise)}</strong>
          </div>
          {spent && then > 0 && (
            <p>
              <b>{rupees(Math.abs(less))}</b> {less >= 0 ? 'less' : 'more'} than{' '}
              {isNow ? 'this time last month' : before}
            </p>
          )}
        </div>
      </section>

      {spent ? (
        <div className="in-grid-2">
          <Card title="Where it went">
            <CategoryBars
              parts={data.byCategory}
              linkTo={(c) => `?month=${month}&category=${c}`}
              onHover={(c) => {
                setHover(c);
                if (c) ahead.category(month, c);
              }}
            />
          </Card>
          <div className="ex-side in-side">
            <Card title="Day by day">
              <SpendLine
                label={`You spent ${rupees(data.totalPaise)} in ${name}, and ${rupees(lastTotal)} in ${before}.`}
                days={days}
                lines={[
                  ...(lastTotal > 0
                    ? [{ name: before, values: runningTotal(data.lastDaily) }]
                    : []),
                  { name, values: runningTotal(data.daily.slice(0, upTo)), main: true },
                ]}
              />
              {lastTotal > 0 && (
                <div className="in-key">
                  <span>
                    <i className="main" />
                    {name}
                  </span>
                  <span>
                    <i />
                    {before}
                  </span>
                </div>
              )}
            </Card>
            <Card title="By group">
              <ul className="in-bars">
                {data.byGroup.map((g) => (
                  <li key={g.id}>
                    <Link to={`/app/groups/${g.id}?tab=insights`}>
                      <span className="pf-tile">
                        <Icon name={g.type === 'direct' ? 'friends' : 'groups'} />
                      </span>
                      <Bar
                        label={g.name}
                        amountPaise={g.amountPaise}
                        share={g.amountPaise / topGroup}
                        color="var(--c-primary)"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      ) : (
        <Card className="in-none">
          <h2>A quiet month</h2>
          <p>Add an expense and the jars fill up.</p>
          <Button to="?add">
            <Icon name="plus" size={20} />
            Add expense
          </Button>
        </Card>
      )}

      <Modal
        open={Boolean(category)}
        onClose={() => category && setParams({ month }, { replace: true })}
        className="gr-modal in-modal"
        title={CATEGORY_INFO[category]?.label}
        art={
          <Sky
            look="jars"
            scene={JarScene}
            drawing={JarStill}
            parts={data.byCategory}
            only={category}
          />
        }
      >
        {category && (
          <CategoryDetail
            {...{ month, category, name }}
            part={data.byCategory.find((p) => p.category === category)}
          />
        )}
      </Modal>
    </>
  );
}

function CategoryDetail({ month, category, name, part }) {
  const { data, error } = useCategoryExpenses(month, category);
  return (
    <div className="gr-side">
      <p className="ex-net">
        <small>You spent in {name}</small>
        <b>{rupees(part?.amountPaise ?? 0)}</b>
      </p>
      {!data && <p role="status">{error ? authErrorMessage(error) : 'Loading…'}</p>}
      <div className="in-list">
        {data?.map((e) => (
          <Link key={e.id} to={`/app/groups/${e.group.id}?expense=${e.id}`} className="ex-row">
            <CategoryIcon category={category} size={42} />
            <span className="ex-row-what">
              <b>{e.description}</b>
              <small>
                {dayLabel(e.date)} · {e.group.name}
              </small>
            </span>
            <strong>{rupees(e.myPaise)}</strong>
          </Link>
        ))}
      </div>
    </div>
  );
}
