import { format, parseISO, differenceInDays } from 'date-fns';

export function formatBDT(amount: number | undefined | null, showDecimals = false): string {
  const val = Number(amount || 0);
  const abs = Math.abs(val);
  // Indian/Bangladeshi numbering format (e.g. 12,34,567)
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(abs);
  return val < 0 ? `-৳${formatted}` : `৳${formatted}`;
}

export function formatCompactBDT(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}৳${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}৳${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}৳${(abs / 1e3).toFixed(1)}K`;
  return `${sign}৳${abs.toFixed(0)}`;
}

export function formatDate(dateStr?: string, pattern = 'dd MMM yyyy'): string {
  if (!dateStr) return '—';
  try {
    const parsed = dateStr.includes('T') ? parseISO(dateStr) : new Date(dateStr);
    return format(parsed, pattern);
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr?: string): string {
  return formatDate(dateStr, 'dd MMM yyyy, hh:mm a');
}

export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  try {
    return differenceInDays(new Date(dateStr), new Date());
  } catch {
    return null;
  }
}

export function docNumber(prefix: string, date: Date, seq: number): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${prefix}-${yyyy}${mm}${dd}-${String(seq).padStart(3, '0')}`;
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
