// One place for query keys, so socket events can invalidate exactly the right data.
export const qk = {
  me: ['me'],
  summary: ['me', 'summary'],
  friends: ['me', 'friends'],
  groups: ['groups'],
  group: (groupId) => ['groups', groupId],
  invite: (groupId) => ['groups', groupId, 'invite'],
  expenses: (groupId) => ['groups', groupId, 'expenses'],
  expense: (groupId, expenseId) => ['groups', groupId, 'expenses', expenseId],
  balances: (groupId) => ['groups', groupId, 'balances'],
  settlements: (groupId) => ['groups', groupId, 'settlements'],
  budget: (groupId) => ['groups', groupId, 'budget'],
  groupActivity: (groupId) => ['groups', groupId, 'activity'],
  pendingSettlements: ['settlements', 'pending'],
  notifications: ['notifications'],
  activity: ['activity'],
  insights: (month) => ['insights', month],
};
