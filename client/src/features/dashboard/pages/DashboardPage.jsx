import { BalanceScale } from '../components/BalanceScale.jsx';
import { IslandHero } from '../components/IslandHero.jsx';
import { SetupCard } from '../components/SetupCard.jsx';
import { useSummary } from '../hooks.js';

export default function DashboardPage() {
  const { data: totals } = useSummary();
  return (
    <>
      <title>Dashboard · Splitzy</title>
      <IslandHero />
      <div className="db-two">
        {/* Not shown until it's known: ₹0 would look like an answer. */}
        {totals && (
          <BalanceScale owedPaise={totals.youAreOwedPaise} owePaise={totals.youOwePaise} />
        )}
        <SetupCard />
      </div>
    </>
  );
}
