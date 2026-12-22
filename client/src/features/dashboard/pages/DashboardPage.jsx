import { useAuth } from '../../auth/AuthContext.jsx';
import { useRecentExpenses } from '../../expenses/hooks.js';
import { BalanceScale } from '../components/BalanceScale.jsx';
import { IslandHero } from '../components/IslandHero.jsx';
import { RecentExpenses } from '../components/RecentExpenses.jsx';
import { ConfirmCard } from '../../settlements/components/ConfirmCard.jsx';
import { SetupCard } from '../components/SetupCard.jsx';
import { useSummary } from '../hooks.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: totals } = useSummary();
  const { data: recent, isPending } = useRecentExpenses();
  // Not shown until it's known: ₹0 would look like an answer.
  const scale = totals && (
    <BalanceScale owedPaise={totals.youAreOwedPaise} owePaise={totals.youOwePaise} />
  );
  return (
    <>
      <title>Dashboard · Splitzy</title>
      <IslandHero />
      <ConfirmCard />
      {recent?.length > 0 ? (
        <div className="db-two db-money">
          <RecentExpenses expenses={recent} myId={user?.id} />
          <div className="ex-side">
            {scale}
            <SetupCard />
          </div>
        </div>
      ) : (
        !isPending && (
          <div className="db-two">
            {scale}
            <SetupCard />
          </div>
        )
      )}
    </>
  );
}
