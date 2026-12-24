import { Link } from 'react-router-dom';
import { rupees } from '../../../lib/money.js';
import { CategoryIcon } from '../../expenses/components/CategoryIcon.jsx';
import { CATEGORY_INFO } from '../../expenses/lib/categories.js';

/** Spending by category, biggest first. With `linkTo`, each row opens its expenses. */
export function CategoryBars({ parts, linkTo, onHover }) {
  const max = parts[0]?.amountPaise || 1;
  return (
    <ul className="in-bars">
      {parts.map((p) => {
        const { label, color } = CATEGORY_INFO[p.category];
        const inside = (
          <>
            <CategoryIcon category={p.category} size={42} />
            <Bar
              label={label}
              amountPaise={p.amountPaise}
              share={p.amountPaise / max}
              color={color}
            />
          </>
        );
        return (
          <li
            key={p.category}
            onPointerEnter={() => onHover?.(p.category)}
            onPointerLeave={() => onHover?.(null)}
          >
            {linkTo ? <Link to={linkTo(p.category)}>{inside}</Link> : <div>{inside}</div>}
          </li>
        );
      })}
    </ul>
  );
}

export function Bar({ label, amountPaise, share, color }) {
  return (
    <span className="in-bar">
      <b>{label}</b>
      <strong>{rupees(amountPaise)}</strong>
      <i>
        <u style={{ width: `${Math.max(share * 100, 2)}%`, background: color }} />
      </i>
    </span>
  );
}
