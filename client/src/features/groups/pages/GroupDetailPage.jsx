import { useParams } from 'react-router-dom';
import { Placeholder } from '../../../components/ui/Placeholder.jsx';

export default function GroupDetailPage() {
  const { groupId } = useParams();
  return (
    <Placeholder
      title={`Group ${groupId}`}
      todo={[
        'Header + BudgetBar for trips',
        'Expenses list (ExpenseRow) + AddExpenseModal',
        'Balances + simplified "who pays whom"',
        'Settle up: PayCard / UpiButtons / ConfirmCard',
        'Members + InvitePanel, activity timeline',
      ]}
    />
  );
}
