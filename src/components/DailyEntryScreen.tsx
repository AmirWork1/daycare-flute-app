import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Baby,
  Calendar,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Music,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { Client, Entry, EntryInput, EntryServiceType } from '../types/models';
import {
  ENTRY_SERVICE_SHORT_LABELS,
  formatCurrency,
  formatHebrewDate,
  getDefaultEntryServiceForClient,
  getRateForService,
  getTodayDateString,
  shiftDateString,
} from '../utils/formatters';

interface DailyEntryScreenProps {
  clients: Client[];
  entries: Entry[];
  onAddEntry: (input: EntryInput) => Promise<void>;
  onUpdateEntry: (entryId: string, input: EntryInput) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
  onNavigateToClients: () => void;
}

const SERVICE_OPTIONS: Array<{
  id: EntryServiceType;
  label: string;
  sublabel: string;
  activeClass: string;
}> = [
  {
    id: 'daycare',
    label: 'תינוקייה',
    sublabel: 'תעריף יומי',
    activeClass: 'bg-teal-600 text-white border-teal-600 shadow-sm shadow-teal-600/20',
  },
  {
    id: 'flute_30',
    label: 'חליל 30 דק׳',
    sublabel: 'שיעור קצר',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/20',
  },
  {
    id: 'flute_45',
    label: 'חליל 45 דק׳',
    sublabel: 'שיעור ארוך',
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/20',
  },
];

function calcPrice(rate: number, isCancellation: boolean): number {
  if (!isCancellation) return rate;
  return Math.round((rate / 2) * 100) / 100;
}

export function DailyEntryScreen({
  clients,
  entries,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onNavigateToClients,
}: DailyEntryScreenProps) {
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString());
  const [clientId, setClientId] = useState<string>('');
  const [serviceType, setServiceType] = useState<EntryServiceType>('daycare');
  const [isCancellation, setIsCancellation] = useState<boolean>(false);
  const [price, setPrice] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const clientMap = useMemo(() => {
    const map = new Map<string, Client>();
    for (const c of clients) map.set(c.id, c);
    return map;
  }, [clients]);

  const selectedClient = clientId ? clientMap.get(clientId) : undefined;

  // בחירת לקוח ברירת מחדל כשיש לקוחות וטרם נבחר אחד
  useEffect(() => {
    if (!clientId && clients.length > 0 && !editingEntryId) {
      const first = clients[0];
      const defaultService = getDefaultEntryServiceForClient(first);
      setClientId(first.id);
      setServiceType(defaultService);
      setIsCancellation(false);
      const defaultPrice = getRateForService(first, defaultService);
      setPrice(defaultPrice > 0 ? String(defaultPrice) : '');
    }
  }, [clients, clientId, editingEntryId]);

  const fullRateForSelection = selectedClient
    ? getRateForService(selectedClient, serviceType)
    : 0;
  const expectedRateForSelection = calcPrice(fullRateForSelection, isCancellation);

  const isPriceOverridden =
    selectedClient !== undefined &&
    price !== '' &&
    Number(price) !== expectedRateForSelection;

  function handleClientChange(newClientId: string) {
    setClientId(newClientId);
    setIsCancellation(false);
    const client = clientMap.get(newClientId);
    if (client) {
      const defaultService = getDefaultEntryServiceForClient(client);
      setServiceType(defaultService);
      const rate = getRateForService(client, defaultService);
      setPrice(rate > 0 ? String(rate) : '');
    }
  }

  function handleServiceChange(newService: EntryServiceType) {
    setServiceType(newService);
    if (selectedClient) {
      const rate = getRateForService(selectedClient, newService);
      const computed = calcPrice(rate, isCancellation);
      setPrice(computed > 0 ? String(computed) : '');
    }
  }

  function handleToggleCancellation() {
    const next = !isCancellation;
    setIsCancellation(next);
    if (selectedClient) {
      const rate = getRateForService(selectedClient, serviceType);
      const computed = calcPrice(rate, next);
      setPrice(computed > 0 ? String(computed) : '');
    } else if (price !== '' && !Number.isNaN(Number(price))) {
      const current = Number(price);
      setPrice(String(next ? Math.round((current / 2) * 100) / 100 : current * 2));
    }
  }

  function resetFormToDefault() {
    setEditingEntryId(null);
    setIsCancellation(false);
    setNotes('');
    if (selectedClient) {
      const defaultService = getDefaultEntryServiceForClient(selectedClient);
      setServiceType(defaultService);
      const rate = getRateForService(selectedClient, defaultService);
      setPrice(rate > 0 ? String(rate) : '');
    }
  }

  function startEditEntry(entry: Entry) {
    setEditingEntryId(entry.id);
    setSelectedDate(entry.date);
    setClientId(entry.clientId);
    setServiceType(entry.serviceType);
    setIsCancellation(Boolean(entry.isCancellation));
    setPrice(String(entry.priceSnapshot));
    setNotes(entry.notes ?? '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!clientId || !selectedDate) return;

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) return;

    setSaving(true);
    try {
      const payload: EntryInput = {
        clientId,
        date: selectedDate,
        serviceType,
        priceSnapshot: numericPrice,
        isCancellation,
        notes: notes.trim() || undefined,
      };

      if (editingEntryId) {
        await onUpdateEntry(editingEntryId, payload);
        resetFormToDefault();
      } else {
        await onAddEntry(payload);
        setNotes('');
        if (isCancellation && selectedClient) {
          setIsCancellation(false);
          const fullRate = getRateForService(selectedClient, serviceType);
          setPrice(fullRate > 0 ? String(fullRate) : '');
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entryId: string) {
    setDeletingId(entryId);
    try {
      await onDeleteEntry(entryId);
      if (editingEntryId === entryId) {
        resetFormToDefault();
      }
    } finally {
      setDeletingId(null);
    }
  }

  const dayEntries = useMemo(() => {
    return entries
      .filter((e) => e.date === selectedDate)
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }, [entries, selectedDate]);

  const dayTotal = useMemo(
    () => dayEntries.reduce((sum, e) => sum + e.priceSnapshot, 0),
    [dayEntries]
  );

  const isToday = selectedDate === getTodayDateString();

  return (
    <div className="space-y-4">
      {/* Date Navigator Card */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate((d) => shiftDateString(d, -1))}
            aria-label="יום קודם"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center text-slate-700 transition cursor-pointer shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="flex-1 flex items-center justify-center gap-2">
            <label className="relative flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer">
              <Calendar className="w-4 h-4 text-teal-600 shrink-0" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                className="bg-transparent text-sm font-bold text-slate-800 focus:outline-none cursor-pointer"
              />
            </label>

            {!isToday && (
              <button
                type="button"
                onClick={() => setSelectedDate(getTodayDateString())}
                className="px-2.5 py-2 rounded-xl bg-teal-50 text-teal-700 text-xs font-bold hover:bg-teal-100 transition cursor-pointer shrink-0"
              >
                היום
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate((d) => shiftDateString(d, 1))}
            aria-label="יום הבא"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center text-slate-700 transition cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        <p className="text-center text-xs font-medium text-slate-500">
          {formatHebrewDate(selectedDate)}
        </p>
      </section>

      {/* No Clients Empty State */}
      {clients.length === 0 ? (
        <section className="bg-white rounded-3xl border border-slate-200/80 p-7 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <UserPlus className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">
              עדיין אין לקוחות במערכת
            </h2>
            <p className="text-sm text-slate-500">
              הוסיפו את הלקוח הראשון (הורה, ילד ותעריפים) כדי להתחיל ברישום היומי.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToClients}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>מעבר להוספת לקוח</span>
          </button>
        </section>
      ) : (
        /* Entry Form Card */
        <form
          onSubmit={handleSubmit}
          className={`bg-white rounded-3xl border shadow-xs p-5 space-y-4 transition ${
            editingEntryId
              ? 'border-amber-300 ring-2 ring-amber-100'
              : isCancellation
                ? 'border-rose-300 ring-2 ring-rose-50'
                : 'border-slate-200/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editingEntryId ? 'עריכת רישום קיים' : 'רישום חדש ליום זה'}
            </h2>
            {editingEntryId && (
              <button
                type="button"
                onClick={resetFormToDefault}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>ביטול עריכה</span>
              </button>
            )}
          </div>

          {/* Client Select */}
          <div className="space-y-1.5">
            <label htmlFor="entry-client" className="block text-xs font-semibold text-slate-600">
              בחירת לקוח (ילד / תלמיד)
            </label>
            <select
              id="entry-client"
              value={clientId}
              onChange={(e) => handleClientChange(e.target.value)}
              required
              className="w-full h-12 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.childName} ({c.parentName}) –{' '}
                  {c.serviceType === 'daycare' ? 'תינוקייה' : 'חליל צד'}
                </option>
              ))}
            </select>
          </div>

          {/* Service Type Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600">סוג שירות</span>
            <div className="grid grid-cols-3 gap-2">
              {SERVICE_OPTIONS.map((opt) => {
                const active = serviceType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleServiceChange(opt.id)}
                    className={`rounded-2xl border p-2.5 text-center transition cursor-pointer ${
                      active
                        ? opt.activeClass
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{opt.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        active ? 'text-white/85' : 'text-slate-400'
                      }`}
                    >
                      {opt.sublabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Half-Price Day Cancellation Toggle Button */}
          <button
            type="button"
            onClick={handleToggleCancellation}
            className={`w-full rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer ${
              isCancellation
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-rose-50/50 hover:border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5 text-right">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isCancellation
                    ? 'bg-rose-600 text-white'
                    : 'bg-white border border-slate-200 text-rose-600'
                }`}
              >
                <CalendarX2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold">ביטול יום (חיוב חצי מחיר)</div>
                <div className="text-[11px] opacity-75">
                  {isCancellation
                    ? 'מופעל: מחשב אוטומטית 50% מהתעריף'
                    : 'הלקוח היה אמור להגיע ולא הגיע? לחצו לחיוב 50%'}
                </div>
              </div>
            </div>
            <span
              className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                isCancellation
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-200/80 text-slate-600'
              }`}
            >
              {isCancellation ? '50% פעיל' : 'כבוי'}
            </span>
          </button>

          {/* Price Input (priceSnapshot) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="entry-price" className="block text-xs font-semibold text-slate-600">
                {isCancellation ? 'מחיר ביטול יום – 50% (₪)' : 'מחיר לרישום זה (₪)'}
              </label>
              {isPriceOverridden && (
                <button
                  type="button"
                  onClick={() =>
                    setPrice(expectedRateForSelection > 0 ? String(expectedRateForSelection) : '0')
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>
                    החזר ל-{isCancellation ? '50%' : 'תעריף'} ({formatCurrency(expectedRateForSelection)})
                  </span>
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="entry-price"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                required
                placeholder="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full h-12 pr-4 pl-10 rounded-2xl bg-slate-50 border border-slate-200 text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                ₪
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              המחיר נשמר נקודתית לרישום זה, כך ששינוי תעריף עתידי לא ישנה חודשים קודמים.
            </p>
          </div>

          {/* Optional Notes */}
          <div className="space-y-1.5">
            <label htmlFor="entry-notes" className="block text-xs font-semibold text-slate-600">
              הערה (אופציונלי)
            </label>
            <input
              id="entry-notes"
              type="text"
              maxLength={80}
              placeholder="למשל: חצי יום, ביטול בהתראה קצרה..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
            />
          </div>

          <button
            type="submit"
            disabled={saving || !clientId || price === ''}
            className={`w-full h-12 rounded-2xl active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer ${
              isCancellation
                ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                : 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20'
            }`}
          >
            {isCancellation ? (
              <CalendarX2 className="w-5 h-5" />
            ) : (
              <Plus className="w-5 h-5" />
            )}
            <span>
              {saving
                ? 'שומר...'
                : editingEntryId
                  ? 'שמור שינויים ברישום'
                  : isCancellation
                    ? 'שמור ביטול יום (חצי מחיר)'
                    : 'הוסף רישום'}
            </span>
          </button>
        </form>
      )}

      {/* Entries Recorded for Selected Date */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-800">
            רישומים ליום זה ({dayEntries.length})
          </h3>
          {dayEntries.length > 0 && (
            <span className="text-sm font-extrabold text-teal-700">
              סה״כ: {formatCurrency(dayTotal)}
            </span>
          )}
        </div>

        {dayEntries.length === 0 ? (
          <div className="bg-white/70 rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
            אין עדיין רישומים לתאריך זה.
          </div>
        ) : (
          <div className="space-y-2">
            {dayEntries.map((entry) => {
              const client = clientMap.get(entry.clientId);
              const isDaycare = entry.serviceType === 'daycare';
              return (
                <div
                  key={entry.id}
                  className={`bg-white rounded-2xl border p-3.5 flex items-center justify-between gap-3 shadow-2xs ${
                    entry.isCancellation ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        entry.isCancellation
                          ? 'bg-rose-50 text-rose-600'
                          : isDaycare
                            ? 'bg-teal-50 text-teal-700'
                            : entry.serviceType === 'flute_30'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {entry.isCancellation ? (
                        <CalendarX2 className="w-5 h-5" />
                      ) : isDaycare ? (
                        <Baby className="w-5 h-5" />
                      ) : (
                        <Music className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {client ? client.childName : 'לקוח שנמחק'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            isDaycare
                              ? 'bg-teal-50 text-teal-700'
                              : entry.serviceType === 'flute_30'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {ENTRY_SERVICE_SHORT_LABELS[entry.serviceType]}
                        </span>
                        {entry.isCancellation && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 shrink-0">
                            ביטול יום (50%)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {client ? `הורה: ${client.parentName}` : 'רשומה היסטורית'}
                        {entry.notes ? ` · ${entry.notes}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-sm font-extrabold text-slate-900 ml-1">
                      {formatCurrency(entry.priceSnapshot)}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditEntry(entry)}
                      aria-label="ערוך רישום"
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-teal-50 flex items-center justify-center transition cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === entry.id}
                      onClick={() => handleDelete(entry.id)}
                      aria-label="מחק רישום"
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
