// Single source of truth for enums used by BOTH client and server.
// Mongoose schemas and express-validator rules import from here.

export const SPLIT_TYPES = Object.freeze({
  EQUAL: 'equal',
  EXACT: 'exact',
  PERCENT: 'percent',
  SHARES: 'shares',
});

export const CATEGORIES = Object.freeze([
  'food',
  'rent',
  'travel',
  'shopping',
  'stay',
  'utilities',
  'entertainment',
  'other',
]);

export const BASE_CURRENCY = 'INR';
export const CURRENCIES = Object.freeze(['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'THB', 'JPY']);

export const GROUP_TYPES = Object.freeze({
  NORMAL: 'normal',
  TRIP: 'trip',
  FLAT: 'flat',
  FOOD: 'food',
  DIRECT: 'direct', // hidden two-person group; never picked by hand
});
export const MEMBER_ROLES = Object.freeze({ ADMIN: 'admin', MEMBER: 'member' });
export const MEMBER_STATUSES = Object.freeze({ ACTIVE: 'active', LEFT: 'left' });
export const MAX_GROUP_MEMBERS = 50;
export const INVITE_DAYS = 7;
export const MAX_EXPENSE_PAISE = 10_000_000_000; // ₹10 crore
export const MAX_SHARES = 100; // per person, in a split by shares

export const SETTLEMENT_STATUSES = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  REJECTED: 'rejected',
});
export const SETTLEMENT_METHODS = Object.freeze(['upi', 'cash', 'other']);

export const ACTIVITY_ACTIONS = Object.freeze([
  'group_created',
  'group_updated',
  'group_archived',
  'group_unarchived',
  'expense_created',
  'expense_edited',
  'expense_deleted',
  'expense_restored',
  'settlement_requested',
  'settlement_confirmed',
  'settlement_rejected',
  'settlement_cancelled',
  'member_joined',
  'member_left',
  'member_removed',
  'member_role_changed',
]);

export const NOTIFICATION_TYPES = Object.freeze([
  'expense_added',
  'expense_edited',
  'expense_deleted',
  'settlement_requested',
  'settlement_confirmed',
  'settlement_rejected',
  'member_joined',
  'member_left',
  'member_removed',
  'member_role_changed',
  'group_archived',
  'group_unarchived',
  'group_deleted',
  'budget_alert',
  'reminder',
]);

/** Trip budget alert thresholds, in percent of budget used. */
export const BUDGET_ALERT_THRESHOLDS = Object.freeze([80, 100]);

/** Socket.io event names. Server emits them; client maps them to query refetches. */
export const SOCKET_EVENTS = Object.freeze({
  EXPENSE_CREATED: 'expense:created',
  EXPENSE_UPDATED: 'expense:updated',
  EXPENSE_DELETED: 'expense:deleted',
  SETTLEMENT_REQUESTED: 'settlement:requested',
  SETTLEMENT_CONFIRMED: 'settlement:confirmed',
  SETTLEMENT_REJECTED: 'settlement:rejected',
  SETTLEMENT_CANCELLED: 'settlement:cancelled',
  MEMBER_JOINED: 'member:joined',
  GROUP_UPDATED: 'group:updated', // renamed, archived, deleted, or a member left or changed
  BUDGET_ALERT: 'budget:alert',
  NOTIFICATION_NEW: 'notification:new',
});
