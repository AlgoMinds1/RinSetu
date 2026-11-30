export const CASE_STATUSES = [
  'new',
  'scored',
  'assigned',
  'visited',
  'noted',
  'verified',
  'unconfirmed',
  'paused',
  'promised',
  'paid',
  'escalated',
  'closed',
] as const;

export type CaseStatus = (typeof CASE_STATUSES)[number];

/**
 * Enforced case lifecycle transitions:
 * - new -> scored (risk scoring)
 * - scored -> assigned (allocation) | paid (digital self-cure) | closed
 * - assigned -> visited (agent check-in) | assigned (reassignment) | promised | paid | escalated | closed
 * - visited -> noted (visit note saved) | visited (re-check-in) | escalated
 * - noted -> verified | unconfirmed | paused (borrower verification) | promised | paid | visited
 * - verified -> promised | paid | escalated | closed
 * - unconfirmed -> verified | paused | promised | paid | escalated | assigned | visited
 * - paused -> assigned | visited | noted | verified (dispute resolved) | escalated | closed
 * - promised -> paid | visited | assigned | escalated | closed
 * - escalated -> assigned | visited | paid | closed
 * - paid -> closed
 */
const LEGAL_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  new: ['scored'],
  scored: ['assigned', 'paid', 'closed'],
  assigned: ['assigned', 'visited', 'promised', 'paid', 'escalated', 'closed'],
  visited: ['noted', 'visited', 'escalated'],
  noted: ['verified', 'unconfirmed', 'paused', 'promised', 'paid', 'visited'],
  verified: ['promised', 'paid', 'escalated', 'closed'],
  unconfirmed: ['verified', 'paused', 'promised', 'paid', 'escalated', 'assigned', 'visited'],
  paused: ['assigned', 'visited', 'noted', 'verified', 'escalated', 'closed'],
  promised: ['paid', 'visited', 'assigned', 'escalated', 'closed'],
  paid: ['closed'],
  escalated: ['assigned', 'visited', 'paid', 'closed'],
  closed: [],
};

export function canTransition(from: CaseStatus, to: CaseStatus): boolean {
  return LEGAL_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertTransition(from: CaseStatus, to: CaseStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Illegal case status transition: ${from} -> ${to}`);
  }
}
