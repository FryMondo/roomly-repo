export const TELEGRAM_PATTERN = /^@?[A-Za-z0-9_]{5,32}$/;

/**
 * Normalizes a user-supplied phone string to E.164-like form (`+<digits>`).
 * Ukrainian local formats (`0671234567`, `380671234567`) normalize to `+380671234567`.
 */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  if (!hasPlus) {
    if (digits.length === 10 && digits.startsWith('0')) {
      return `+38${digits}`;
    }
    if (digits.length === 12 && digits.startsWith('380')) {
      return `+${digits}`;
    }
  }

  return `+${digits}`;
}

export function isValidPhone(normalized: string): boolean {
  if (normalized.startsWith('+380')) {
    return /^\+380\d{9}$/.test(normalized);
  }
  return /^\+\d{10,15}$/.test(normalized);
}

export function formatPhoneDisplay(phone?: string): string {
  if (!phone) return '';
  const normalized = normalizePhone(phone);
  if (/^\+380\d{9}$/.test(normalized)) {
    return `+380 ${normalized.slice(4, 6)} ${normalized.slice(6, 9)} ${normalized.slice(9, 11)} ${normalized.slice(11, 13)}`;
  }
  return phone;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function normalizeTelegram(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return `@${trimmed.replace(/^@/, '')}`;
}
