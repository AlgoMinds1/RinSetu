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

const LEGAL_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  new: ['scored'],
  scored: ['assigned', 'paid', 'closed'],
  assigned: ['assigned', 'visited', 'promised', 'paid', 'escalated', 'closed'],
  visited: ['noted', 'escalated'],
  noted: ['verified', 'unconfirmed', 'paused', 'promised', 'paid'],
  verified: ['promised', 'paid', 'escalated', 'closed'],
  unconfirmed: ['verified', 'paused', 'promised', 'paid', 'escalated'],
  paused: ['assigned', 'visited', 'escalated', 'closed'],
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
