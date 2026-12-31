import { useMemo, useState } from 'react';
import {
  Baby,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  MessageCircle,
  Music,
  Receipt,
} from 'lucide-react';
import type { Client, Entry } from '../types/models';
import {
  ENTRY_SERVICE_SHORT_LABELS,
  HEBREW_MONTHS,
  formatCurrency,
  formatShortDate,
} from '../utils/formatters';
import { buildMonthlySummaryMessage, buildWhatsAppUrl } from '../utils/whatsapp';

interface MonthlySummaryScreenProps {
  clients: Client[];
  entries: Entry[];
  onCopySuccess: (message: string) => void;
}

interface ClientMonthSummary {
  clientId: string;
  client: Client | null;
  entries: Entry[];
  daycareCount: number;
  flute30Count: number;
  flute45Count: number;
  cancellationCount: number;
  total: number;
}

export function MonthlySummaryScreen({
  clients,
  entries,
  onCopySuccess,
}: MonthlySummaryScreenProps) {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1); // 1-12
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});

  const clientMap = useMemo(() => {
    const map = new Map<string, Client>();
    for (const c of clients) map.set(c.id, c);
    return map;
  }, [clients]);

  const monthPrefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

  const monthEntries = useMemo(() => {
    return entries.filter((e) => e.date.startsWith(monthPrefix));
  }, [entries, monthPrefix]);

  const stats = useMemo(() => {
    let daycareRevenue = 0;
    let daycareCount = 0;
    let fluteRevenue = 0;
    let flute30Count = 0;
    let flute45Count = 0;

    for (const e of monthEntries) {
      if (e.serviceType === 'daycare') {
        daycareRevenue += e.priceSnapshot;
        daycareCount += 1;
      } else {
        fluteRevenue += e.priceSnapshot;
        if (e.serviceType === 'flute_30') flute30Count += 1;
        else flute45Count += 1;
      }
    }

    const totalRevenue = daycareRevenue + fluteRevenue;
    const daycarePct = totalRevenue > 0 ? Math.round((daycareRevenue / totalRevenue) * 100) : 0;
    const flutePct = totalRevenue > 0 ? 100 - daycarePct : 0;

    return {
      totalRevenue,
      daycareRevenue,
      daycareCount,
      fluteRevenue,
      flute30Count,
      flute45Count,
      fluteTotalCount: flute30Count + flute45Count,
      daycarePct,
      flutePct,
    };
  }, [monthEntries]);

  const clientSummaries = useMemo<ClientMonthSummary[]>(() => {
    const grouped = new Map<string, Entry[]>();
    for (const entry of monthEntries) {
      const list = grouped.get(entry.clientId) ?? [];
      list.push(entry);
      grouped.set(entry.clientId, list);
    }

    const summaries: ClientMonthSummary[] = [];
    for (const [cId, list] of grouped.entries()) {
      const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
      const daycareCount = sorted.filter(
        (e) => e.serviceType === 'daycare' && !e.isCancellation
      ).length;
      const flute30Count = sorted.filter(
        (e) => e.serviceType === 'flute_30' && !e.isCancellation
      ).length;
      const flute45Count = sorted.filter(
        (e) => e.serviceType === 'flute_45' && !e.isCancellation
      ).length;
      const cancellationCount = sorted.filter((e) => e.isCancellation).length;
      const total = sorted.reduce((sum, e) => sum + e.priceSnapshot, 0);

      summaries.push({
        clientId: cId,
        client: clientMap.get(cId) ?? null,
        entries: sorted,
        daycareCount,
        flute30Count,
        flute45Count,
        cancellationCount,
        total,
      });
    }

    return summaries.sort((a, b) => b.total - a.total);
  }, [monthEntries, clientMap]);

  const availableYears = useMemo(() => {
    const years = new Set<number>([now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]);
    for (const e of entries) {
      const y = Number(e.date.slice(0, 4));
      if (!Number.isNaN(y) && y > 2000) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [entries, now]);

  function shiftMonth(delta: number) {
    const d = new Date(selectedYear, selectedMonth - 1 + delta, 1);
    setSelectedYear(d.getFullYear());
    setSelectedMonth(d.getMonth() + 1);
  }

  function toggleExpanded(clientId: string) {
    setExpandedClients((prev) => ({ ...prev, [clientId]: !prev[clientId] }));
  }

  async function handleCopyMessage(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      onCopySuccess('הודעת הסיכום הועתקה ללוח');
    } catch {
      onCopySuccess('לא ניתן להעתיק אוטומטית בדפדפן זה');
    }
  }

  return (
    <div className="space-y-4">
      {/* Month & Year Picker */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="חודש קודם"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center text-slate-700 transition cursor-pointer shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <select
              aria-label="בחירת חודש"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:border-teal-600 cursor-pointer"
            >
              {HEBREW_MONTHS.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>

            <select
              aria-label="בחירת שנה"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:border-teal-600 cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="חודש הבא"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center text-slate-700 transition cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Revenue Hero + Split Cards */}
      <section className="space-y-3">
        <div className="bg-gradient-to-br from-teal-700 to-teal-800 rounded-3xl p-5 text-white shadow-md shadow-teal-800/15 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-teal-100">
              סה״כ הכנסות · {HEBREW_MONTHS[selectedMonth - 1]} {selectedYear}
            </span>
            <span className="text-xs font-semibold bg-white/15 px-2.5 py-1 rounded-full">
              {monthEntries.length} רישומים
            </span>
          </div>

          <div className="text-3xl font-extrabold tracking-tight">
            {formatCurrency(stats.totalRevenue)}
          </div>

          {/* Visual Proportion Bar */}
          {stats.totalRevenue > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="h-2.5 rounded-full bg-teal-950/40 overflow-hidden flex">
                {stats.daycarePct > 0 && (
                  <div
                    style={{ width: `${stats.daycarePct}%` }}
                    className="bg-emerald-300 h-full transition-all"
                  />
                )}
                {stats.flutePct > 0 && (
                  <div
                    style={{ width: `${stats.flutePct}%` }}
                    className="bg-amber-300 h-full transition-all"
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-[11px] text-teal-100">
                <span>תינוקייה {stats.daycarePct}%</span>
                <span>חליל צד {stats.flutePct}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Service Breakdown Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2 shadow-2xs">
            <div className="flex items-center gap-2 text-teal-700">
              <div className="w-8 h-8 rounded-xl bg-teal-50 flex items-center justify-center">
                <Baby className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold">תינוקייה</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900">
              {formatCurrency(stats.daycareRevenue)}
            </div>
            <p className="text-[11px] text-slate-500">
              {stats.daycareCount === 1 ? 'יום אחד' : `${stats.daycareCount} ימים`}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2 shadow-2xs">
            <div className="flex items-center gap-2 text-amber-700">
              <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
                <Music className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold">חליל צד</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900">
              {formatCurrency(stats.fluteRevenue)}
            </div>
            <p className="text-[11px] text-slate-500">
              {stats.fluteTotalCount} שיעורים ({stats.flute30Count}×30׳ · {stats.flute45Count}×45׳)
            </p>
          </div>
        </div>
      </section>

      {/* Per-Client Payment Breakdown */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-800 px-1">
          פירוט לתשלום לפי לקוח ({clientSummaries.length})
        </h3>

        {clientSummaries.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-8 text-center space-y-2">
            <Receipt className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-600">
              אין רישומים בחודש {HEBREW_MONTHS[selectedMonth - 1]} {selectedYear}
            </p>
            <p className="text-xs text-slate-400">
              הוסיפו רישומים במסך &quot;רישום יומי&quot; והסיכום יתעדכן אוטומטית.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {clientSummaries.map((item) => {
              const isExpanded = Boolean(expandedClients[item.clientId]);
              const displayClient: Client = item.client ?? {
                id: item.clientId,
                childName: 'לקוח שנמחק',
                parentName: 'לקוח',
                phone: '',
                serviceType: 'daycare',
                rates: { daily: 0, flute30: 0, flute45: 0 },
              };

              const waMessage = buildMonthlySummaryMessage({
                client: displayClient,
                entries: item.entries,
                month: selectedMonth,
                year: selectedYear,
                total: item.total,
              });

              const waUrl = buildWhatsAppUrl(displayClient.phone, waMessage);

              return (
                <div
                  key={item.clientId}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden"
                >
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-base font-extrabold text-slate-900 truncate">
                          {displayClient.childName}
                        </h4>
                        <p className="text-xs text-slate-500 truncate">
                          הורה: {displayClient.parentName}
                        </p>
                      </div>

                      <div className="text-left shrink-0">
                        <div className="text-lg font-extrabold text-teal-700">
                          {formatCurrency(item.total)}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleExpanded(item.clientId)}
                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          <span>{isExpanded ? 'הסתר פירוט' : 'פירוט תאריכים'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Session Count Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {item.daycareCount > 0 && (
                        <span className="text-[11px] font-semibold bg-teal-50 text-teal-800 px-2.5 py-1 rounded-lg">
                          {item.daycareCount === 1
                            ? 'יום תינוקייה אחד'
                            : `${item.daycareCount} ימי תינוקייה`}
                        </span>
                      )}
                      {item.flute30Count > 0 && (
                        <span className="text-[11px] font-semibold bg-amber-50 text-amber-800 px-2.5 py-1 rounded-lg">
                          {item.flute30Count} × חליל 30 דק׳
                        </span>
                      )}
                      {item.flute45Count > 0 && (
                        <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-lg">
                          {item.flute45Count} × חליל 45 דק׳
                        </span>
                      )}
                      {item.cancellationCount > 0 && (
                        <span className="text-[11px] font-semibold bg-rose-50 text-rose-700 px-2.5 py-1 rounded-lg">
                          {item.cancellationCount === 1
                            ? 'ביטול יום אחד (50%)'
                            : `${item.cancellationCount} ביטולי יום (50%)`}
                        </span>
                      )}
                    </div>

                    {/* Action Buttons: WhatsApp + Copy */}
                    <div className="flex items-center gap-2 pt-1">
                      {waUrl ? (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-2xs"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>שלח סיכום בוואטסאפ</span>
                        </a>
                      ) : (
                        <div className="flex-1 h-11 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold flex items-center justify-center px-3 text-center">
                          הוסיפו טלפון ללקוח לשליחה בוואטסאפ
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyMessage(waMessage)}
                        title="העתק הודעת סיכום"
                        className="h-11 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
                      >
                        <Copy className="w-4 h-4" />
                        <span>העתק</span>
                      </button>
                    </div>
                  </div>

                  {/* Expandable Itemized Dates */}
                  {isExpanded && (
                    <div className="bg-slate-50 border-t border-slate-100 px-4 py-3 space-y-2">
                      {item.entries.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between text-xs text-slate-700"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono font-bold text-slate-500">
                              {formatShortDate(entry.date)}
                            </span>
                            <span className="font-medium truncate">
                              {entry.isCancellation ? 'ביטול יום – ' : ''}
                              {ENTRY_SERVICE_SHORT_LABELS[entry.serviceType]}
                              {entry.isCancellation ? ' (50%)' : ''}
                              {entry.notes ? ` (${entry.notes})` : ''}
                            </span>
                          </div>
                          <span className="font-bold text-slate-900 shrink-0">
                            {formatCurrency(entry.priceSnapshot)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
