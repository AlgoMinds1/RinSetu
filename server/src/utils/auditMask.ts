import { maskAccountId, maskPhone } from './masking.js';

const SENSITIVE_PHONE_KEYS = new Set(['phone', 'borrower_phone', 'mobile']);
const SENSITIVE_ACCOUNT_KEYS = new Set(['account_id', 'accountId']);
const REDACT_KEYS = new Set(['password', 'password_hash', 'otp', 'otp_code', 'otpCode', 'token']);

export function maskAuditObject(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(maskAuditObject);
  if (typeof value !== 'object') return value;

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (REDACT_KEYS.has(k)) {
      out[k] = '[REDACTED]';
    } else if (SENSITIVE_PHONE_KEYS.has(k) && typeof v === 'string') {
      out[k] = maskPhone(v);
    } else if (SENSITIVE_ACCOUNT_KEYS.has(k) && typeof v === 'string') {
      out[k] = maskAccountId(v);
    } else {
      out[k] = maskAuditObject(v);
    }
  }
  return out;
}

export function sanitizeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
