import { Placeholder } from '../../../components/ui/Placeholder.jsx';

export default function DashboardPage() {
  return (
    <Placeholder
      title="Dashboard"
      todo={[
        'You owe / you are owed totals (useSummary)',
        'Friends with balances (useFriends)',
        'Pending confirmations',
      ]}
    />
  );
}
