import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { ExpenseRow } from '../../expenses/components/ExpenseRow.jsx';
import { peopleIn } from '../../expenses/lib/words.js';

/** The newest expenses from all my groups. */
export function RecentExpenses({ expenses, myId }) {
  const people = expenses.flatMap(peopleIn);
  return (
    <Card
      title="Recent expenses"
      className="ex-list db-recent"
      actions={
        <Button variant="soft" to="?add" aria-label="Add expense">
          <Icon name="plus" size={18} />
          Add
        </Button>
      }
    >
      {expenses.map((e) => (
        <ExpenseRow key={e.id} expense={e} people={people} myId={myId} showGroup />
      ))}
      <Link className="db-more" to="/app/activity">
        See all activity
        <Icon name="next" size={16} />
      </Link>
    </Card>
  );
}
