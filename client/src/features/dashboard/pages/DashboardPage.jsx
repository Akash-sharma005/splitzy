import { BalanceScale } from '../components/BalanceScale.jsx';
import { IslandHero } from '../components/IslandHero.jsx';
import { SetupCard } from '../components/SetupCard.jsx';

// Groups can't be created yet, so everyone's totals really are zero.
// When balances are built, replace this with useSummary().
const NO_GROUPS_YET = { owedPaise: 0, owePaise: 0 };

export default function DashboardPage() {
  return (
    <>
      <title>Dashboard · Splitzy</title>
      <IslandHero />
      <div className="db-two">
        <BalanceScale {...NO_GROUPS_YET} />
        <SetupCard />
      </div>
    </>
  );
}
