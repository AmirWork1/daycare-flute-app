import type { Client, ClientServiceType, EntryServiceType } from '../types/models';

export const HEBREW_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
] as const;

export const CLIENT_SERVICE_LABELS: Record<ClientServiceType, string> = {
  daycare: 'תינוקייה / בייביסיטר',
  flute: 'שיעורי חליל צד',
};

export const ENTRY_SERVICE_LABELS: Record<EntryServiceType, string> = {
  daycare: 'תינוקייה (יום)',
  flute_30: 'חליל צד – 30 דק׳',
  flute_45: 'חליל צד – 45 דק׳',
};

export const ENTRY_SERVICE_SHORT_LABELS: Record<EntryServiceType, string> = {
  daycare: 'תינוקייה',
  flute_30: 'חליל 30 דק׳',
  flute_45: 'חליל 45 דק׳',
};

export function formatCurrency(amount: number): string {
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  return `₪${rounded.toLocaleString('he-IL')}`;
}

/**
 * מחזיר תאריך מקומי בפורמט YYYY-MM-DD (ללא היסט UTC).
 */
export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + deltaDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatHebrewDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('he-IL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

export function getDefaultEntryServiceForClient(client: Client): EntryServiceType {
  if (client.serviceType === 'daycare') {
    return 'daycare';
  }
  if (client.rates.flute30 > 0) {
    return 'flute_30';
  }
  if (client.rates.flute45 > 0) {
    return 'flute_45';
  }
  return 'flute_30';
}

export function getRateForService(client: Client, serviceType: EntryServiceType): number {
  switch (serviceType) {
    case 'daycare':
      return client.rates.daily || 0;
    case 'flute_30':
      return client.rates.flute30 || 0;
    case 'flute_45':
      return client.rates.flute45 || 0;
  }
}
