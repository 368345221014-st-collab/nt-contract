import { ContractStatusInfo } from '../types/contract';

/**
 * Normalizes incoming date strings (YYYY-MM-DD, ISO timestamps, or slash-separated)
 * into strict YYYY-MM-DD format in local time.
 */
export function normalizeDateString(input: string | undefined | null): string {
  if (!input) return '';
  const trimmed = String(input).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const slashMatch = trimmed.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (slashMatch) {
    const [, y, m, d] = slashMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return trimmed.slice(0, 10);
}

/**
 * Parses YYYY-MM-DD into a local Date object at 00:00:00.
 */
export function parseLocalDate(dateStr: string): Date | null {
  const normalized = normalizeDateString(dateStr);
  const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day, 0, 0, 0, 0);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

/**
 * Calculates remaining days from today (local midnight) to expiryDate (local midnight).
 */
export function getDaysRemaining(expiryDate: string): number {
  const target = parseLocalDate(expiryDate);
  if (!target) return 0;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86400000);
}

/**
 * Computes the semantic status tier and Thai display labels for a contract expiry date.
 */
export function getContractStatus(expiryDate: string): ContractStatusInfo {
  const daysRemaining = getDaysRemaining(expiryDate);

  if (daysRemaining > 30) {
    return {
      level: 'normal',
      daysRemaining,
      label: `อยู่ในสัญญา (เหลือ ${daysRemaining} วัน)`,
      shortLabel: 'ปกติ',
      topBarClass: 'bg-emerald-600',
      badgeTextClass: 'text-emerald-700',
      badgeBgClass: 'bg-emerald-50',
    };
  }

  if (daysRemaining >= 16 && daysRemaining <= 30) {
    return {
      level: 'warning30',
      daysRemaining,
      label: `เตือนล่วงหน้า 1 เดือน (เหลือ ${daysRemaining} วัน)`,
      shortLabel: 'เตือน 30 วัน',
      topBarClass: 'bg-amber-500',
      badgeTextClass: 'text-amber-700',
      badgeBgClass: 'bg-amber-50',
    };
  }

  if (daysRemaining >= 1 && daysRemaining <= 15) {
    return {
      level: 'urgent15',
      daysRemaining,
      label: `เตือนด่วน! เหลือ ${daysRemaining} วัน`,
      shortLabel: 'เตือนด่วน 15 วัน',
      topBarClass: 'bg-orange-600',
      badgeTextClass: 'text-red-700',
      badgeBgClass: 'bg-red-50',
    };
  }

  const overdueDays = Math.abs(daysRemaining);
  return {
    level: 'expired',
    daysRemaining,
    label: `หมดสัญญาแล้ว (เกินมา ${overdueDays} วัน)`,
    shortLabel: 'หมดสัญญา',
    topBarClass: 'bg-gray-700',
    badgeTextClass: 'text-red-800',
    badgeBgClass: 'bg-red-100/80',
  };
}

/**
 * Adds 12 months (1 year) to a YYYY-MM-DD date string safely.
 */
export function addOneYear(expiryDate: string): string {
  const current = parseLocalDate(expiryDate);
  const base = current ?? new Date();
  const targetYear = base.getFullYear() + 1;
  const targetMonth = base.getMonth();
  const originalDay = base.getDate();

  // Clamp to last day of target month (handles Feb 29 -> Feb 28)
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(originalDay, lastDayOfTargetMonth);

  const monthStr = String(targetMonth + 1).padStart(2, '0');
  const dayStr = String(clampedDay).padStart(2, '0');
  return `${targetYear}-${monthStr}-${dayStr}`;
}

/**
 * Formats YYYY-MM-DD into readable Thai Buddhist Era date (e.g., 31 ธ.ค. 2569).
 */
export function formatThaiDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr || '-';
  return date.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Returns today's date as YYYY-MM-DD in local time.
 */
export function getTodayInputString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns a date N days from today as YYYY-MM-DD (used for sample seeding).
 */
export function getOffsetDateString(offsetDays: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
