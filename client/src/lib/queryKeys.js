// One place for query keys, so socket events can invalidate exactly the right data.
export const qk = {
  me: ['me'],
  summary: ['me', 'summary'],
  friends: ['me', 'friends'],
  devices: ['me', 'devices'],
  groups: ['groups'],
  group: (groupId) => ['groups', groupId],
  invite: (groupId) => ['groups', groupId, 'invite'],
  expenses: (groupId) => ['groups', groupId, 'expenses'],
  expense: (groupId, expenseId) => ['groups', groupId, 'expenses', expenseId],
  expenseHistory: (groupId, expenseId) => ['groups', groupId, 'expenses', expenseId, 'history'],
  balances: (groupId) => ['groups', groupId, 'balances'],
  settlements: (groupId) => ['groups', groupId, 'settlements'],
  budget: (groupId) => ['groups', groupId, 'budget'],
  recentExpenses: ['expenses', 'recent'],
  pendingSettlements: ['settlements', 'pending'],
  notifications: ['notifications'],
  activity: ['activity'],
  insights: (month) => ['insights', month],
};

/** Everything an expense changes. `groups` covers each group's own lists and balances too. */
export const AFTER_EXPENSE = [qk.groups, qk.summary, qk.friends, qk.recentExpenses, qk.activity];
/** Everything a payment changes. */
export const AFTER_PAYMENT = [...AFTER_EXPENSE, qk.pendingSettlements];
/** Everything a new group, or someone joining one, changes. */
export const AFTER_JOIN = [qk.groups, qk.friends, qk.activity];
