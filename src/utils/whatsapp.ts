import type { Client, Entry } from '../types/models';
import {
  ENTRY_SERVICE_SHORT_LABELS,
  HEBREW_MONTHS,
  formatCurrency,
  formatShortDate,
} from './formatters';

/**
 * ממיר מספר טלפון ישראלי לפורמט בינלאומי עבור wa.me (למשל: 050-1234567 -> 972501234567).
 */
export function normalizeIsraeliPhone(rawPhone: string): string | null {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;

  if (digits.startsWith('9720') && digits.length >= 12) {
    return `972${digits.slice(4)}`;
  }
  if (digits.startsWith('972') && digits.length >= 11) {
    return digits;
  }
  if (digits.startsWith('0') && digits.length >= 9 && digits.length <= 10) {
    return `972${digits.slice(1)}`;
  }
  if (digits.length === 9 && digits.startsWith('5')) {
    return `972${digits}`;
  }
  return digits.length >= 9 ? digits : null;
}

interface WhatsAppSummaryParams {
  client: Client;
  entries: Entry[];
  month: number; // 1-12
  year: number;
  total: number;
}

export function buildMonthlySummaryMessage({
  client,
  entries,
  month,
  year,
  total,
}: WhatsAppSummaryParams): string {
  const monthName = HEBREW_MONTHS[month - 1] ?? String(month);
  const sortedEntries = [...entries].sort((a, b) => a.date.localeCompare(b.date));

  const daycareCount = sortedEntries.filter(
    (e) => e.serviceType === 'daycare' && !e.isCancellation
  ).length;
  const flute30Count = sortedEntries.filter(
    (e) => e.serviceType === 'flute_30' && !e.isCancellation
  ).length;
  const flute45Count = sortedEntries.filter(
    (e) => e.serviceType === 'flute_45' && !e.isCancellation
  ).length;
  const cancellationCount = sortedEntries.filter((e) => e.isCancellation).length;

  const lines: string[] = [
    `שלום ${client.parentName},`,
    `להלן סיכום חודש ${monthName} ${year} עבור ${client.childName}:`,
    '',
  ];

  for (const entry of sortedEntries) {
    const baseLabel = ENTRY_SERVICE_SHORT_LABELS[entry.serviceType];
    const label = entry.isCancellation ? `ביטול יום – ${baseLabel} (50%)` : baseLabel;
    const notePart = entry.notes ? ` (${entry.notes})` : '';
    lines.push(
      `• ${formatShortDate(entry.date)} – ${label}${notePart}: ${formatCurrency(entry.priceSnapshot)}`
    );
  }

  lines.push('');

  const summaryParts: string[] = [];
  if (daycareCount > 0) {
    summaryParts.push(daycareCount === 1 ? 'יום תינוקייה אחד' : `${daycareCount} ימי תינוקייה`);
  }
  if (flute30Count > 0) {
    summaryParts.push(
      flute30Count === 1 ? 'שיעור חליל אחד (30 דק׳)' : `${flute30Count} שיעורי חליל (30 דק׳)`
    );
  }
  if (flute45Count > 0) {
    summaryParts.push(
      flute45Count === 1 ? 'שיעור חליל אחד (45 דק׳)' : `${flute45Count} שיעורי חליל (45 דק׳)`
    );
  }
  if (cancellationCount > 0) {
    summaryParts.push(
      cancellationCount === 1
        ? 'ביטול יום אחד (חצי מחיר)'
        : `${cancellationCount} ביטולי יום (חצי מחיר)`
    );
  }

  if (summaryParts.length > 0) {
    lines.push(`פירוט: ${summaryParts.join(' + ')}`);
  }

  lines.push(`סה״כ לתשלום: ${formatCurrency(total)}`);
  lines.push('');
  lines.push('תודה רבה!');

  return lines.join('\n');
}

export function buildWhatsAppUrl(rawPhone: string, message: string): string | null {
  const normalized = normalizeIsraeliPhone(rawPhone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
