export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '—';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return '****';
  return `${digits.slice(0, 2)}****${digits.slice(-4)}`;
}

export function maskAccountId(accountId: string | null | undefined): string {
  if (!accountId) return '—';
  if (accountId.length <= 4) return '****';
  return `${accountId.slice(0, 2)}****${accountId.slice(-4)}`;
}
