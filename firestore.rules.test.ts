/**
 * Phase 0 Security Rules Verification Matrix (Dirty Dozen Adversarial Payloads)
 * Maps each attack vector to the exact Firestore Rules invariant that enforces PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'users' | 'tools' | 'rentals';
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedBy: string;
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Tool Create',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isSignedIn() && isVerifiedUser()',
    payload: { id: 'tool_1', title: 'Hammer Drill', category: 'Power Tools' },
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.token.email_verified == true',
    payload: { id: 'tool_2', title: 'Hammer Drill', ownerId: 'u_unverified' },
  },
  {
    id: 3,
    name: 'Shadow Field Injection (Ghost Key)',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.keys().hasOnly([...])',
    payload: { id: 'tool_3', title: 'Drill', isFeaturedAdmin: true },
  },
  {
    id: 4,
    name: 'Non-Tool Category Injection (Plants)',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidToolCategory(data.category)',
    payload: { id: 'tool_4', title: 'Monstera Plant', category: 'Plants' },
  },
  {
    id: 5,
    name: 'Daily Rate Below 10% Floor',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.dailyRate >= data.originalPrice * 0.10',
    payload: { id: 'tool_5', originalPrice: 10000, dailyRate: 500 },
  },
  {
    id: 6,
    name: 'Daily Rate Above 15% Ceiling',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.dailyRate <= data.originalPrice * 0.15',
    payload: { id: 'tool_6', originalPrice: 10000, dailyRate: 2000 },
  },
  {
    id: 7,
    name: 'Owner Identity Spoofing',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.ownerId == request.auth.uid',
    payload: { id: 'tool_7', ownerId: 'someone_else_uid' },
  },
  {
    id: 8,
    name: 'Path ID Poisoning',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(toolId)',
    payload: { id: 'invalid..id$with/slashes' },
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    collection: 'tools',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time',
    payload: { id: 'tool_9', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 10,
    name: 'Cross-User PII Read on Users',
    collection: 'users',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.uid == userId',
    payload: { targetUserId: 'victim_uid' },
  },
  {
    id: 11,
    name: 'Escrow Commission & Status Forgery on Rental Create',
    collection: 'rentals',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'status == active_escrow && escrowStatus == held_by_usebuddy && commissionAmount + ownerPayoutAmount == totalAmount',
    payload: { id: 'rental_11', status: 'completed', commissionAmount: 0 },
  },
  {
    id: 12,
    name: 'Terminal State Mutation After Rental Completion',
    collection: 'rentals',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "existing().status == 'active_escrow'",
    payload: { id: 'rental_12', status: 'active_escrow' },
  },
];
